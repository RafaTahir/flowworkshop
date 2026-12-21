import https from 'node:https';
import tls from 'node:tls';
import { strFromU8, unzipSync } from 'fflate';

const survey = 'https://www.knbs.or.ke/reports/';
const workbook = 'https://www.knbs.or.ke/wp-content/uploads/2026/10/Chapter-12-Tourism-Sector.xlsx';
const league = 'https://kenyafootballdata.com/';
const gateReport = league + 'tournament_gate_collections.php?t=';
const yearOf = now => new Date(now + 3 * 3600_000).getUTCFullYear();

// KNBS needs the system certificate chain on some Node hosts. Keep normal TLS
// verification and refuse redirects, oversized responses and partial downloads.
function report(url, signal, limit = 150_000) {
  const options = { signal, headers: { 'User-Agent': 'Flow City Guides (https://flowworkshop.vercel.app)' } };
  if (url.startsWith('https://www.knbs.or.ke/') && tls.getCACertificates) {
    options.ca = [...tls.rootCertificates, ...tls.getCACertificates('system')];
  }
  return new Promise((resolve, reject) => {
    https.get(url, options, response => {
      const chunks = [];
      let size = 0;
      response.on('error', reject);
      if (response.statusCode !== 200 || Number(response.headers['content-length']) > limit) {
        response.destroy(new Error('Report unavailable'));
        return;
      }
      response.on('data', chunk => {
        if ((size += chunk.length) > limit) response.destroy(new Error('Report too large'));
        else chunks.push(chunk);
      });
      response.on('end', () => {
        if (response.complete) resolve(Buffer.concat(chunks));
        else reject(new Error('Incomplete report'));
      });
    }).on('error', reject);
  });
}

// Annual visits in thousands, KNBS Economic Survey 2026, tables 12.11 and
// 12.13. Keep the exact venue names for matching and a dated offline edition.
const sites = [
  ['Nairobi', 'Lang’ata · Nairobi National Park', 459.9],
  ['Nairobi Safari Walk', 'Lang’ata · Safari Walk', 286.1],
  ['Nairobi Mini Orphanage', 'Lang’ata · Animal Orphanage', 438.9],
  ['Nairobi National & Nairobi Snake Park', 'Museum Hill · National Museum & Snake Park', 416.1],
  ['Nairobi Gallery', 'City centre · Nairobi Gallery', 6.3],
  ['Karen Blixen', 'Karen · Karen Blixen Museum', 65.7],
];

function visitRows(data, year) {
  // Read only the three small XML parts. Ignore formatting, formulas, links
  // and all other sheets. A change in units or table structure fails closed.
  let remaining = 700_000;
  const files = unzipSync(data, { filter: file =>
    /^xl\/(?:sharedStrings|worksheets\/sheet(?:11|14))\.xml$/.test(file.name)
      && (remaining -= file.originalSize) >= 0 });
  const xml = file => strFromU8(files['xl/' + file + '.xml']);
  const strings = Array.from(xml('sharedStrings').matchAll(/<si>(.*?)<\/si>/gs),
    m => m[1].replace(/<[^>]*>/g, '').replaceAll('&amp;', '&').trim());

  return [11, 14].flatMap((sheet, i) => {
    const rows = Array.from(xml('worksheets/sheet' + sheet).matchAll(/<row\b[^>]*>(.*?)<\/row>/gs), row => {
      const cells = new Map();
      for (const [, col, attrs, content] of row[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?<!\/)>(.*?)<\/c>/gs)) {
        const raw = content.match(/^<v>([^<]+)<\/v>$/)?.[1];
        if (raw) cells.set(col, attrs.includes('t="s"') ? strings[raw] : raw);
      }
      return cells;
    });
    const title = rows[0].get('A');
    const [column] = [...rows[2]].find(([, cell]) => cell === String(year) || cell === year + '*') ?? [];
    if (!title?.startsWith('Table 12.' + (i ? '13' : '11') + ': Number of Visitors to ')
        || !column || !/^[‘’']000$/.test(rows[1].get(column))) throw new Error('Unexpected KNBS table');
    return sites.slice(i * 3, i * 3 + 3).map(([label, name]) => {
      const matches = rows.filter(row => row.get('A')?.replace(/[.\s…]+$/g, '') === label);
      const count = Number(matches[0]?.get(column));
      if (matches.length !== 1 || !(count > 0 && count <= 10000)) throw new Error('Missing KNBS value');
      return { name, value: Math.round(count * 1000) };
    });
  });
}

async function visits(now, signal) {
  const edition = yearOf(now);
  if (edition < 2026 || now < Date.UTC(2026, 9, 1)) return;
  let url = workbook;
  let rows;
  let year = edition - 1;
  let saved = false;
  try {
    if (edition > 2026) {
      const index = await report(survey + edition + '-economic-survey/', signal, 800_000);
      const match = index.toString().match(/href="(https:\/\/www\.knbs\.or\.ke\/wp-content\/uploads\/(\d{4})\/\d\d\/Chapter-12-Tourism-Sector\.xlsx)"/);
      if (Number(match?.[2]) !== edition) throw new Error('No new edition');
      url = match[1];
    }
    rows = visitRows(await report(url, signal, 500_000), year);
  } catch {
    saved = true;
    url = workbook;
    year = 2025;
    rows = sites.map(([, name, count]) => ({ name, value: Math.round(count * 1000) }));
  }
  return {
    kind: 'footfall', title: 'Park and museum visits', period: (saved ? 'Saved release · ' : '') + year + ' · annual',
    unit: 'visits', source: 'Kenya National Bureau of Statistics · Economic Survey ' + (year + 1),
    url: survey + (year + 1) + '-economic-survey/', mirrorUrl: url, mirrorLabel: 'Tourism tables (XLSX)',
    note: 'Tables 12.11 and 12.13 report provisional visits in thousands. People can visit more than once. These counts cover attractions, including park visitors in vehicles, and cannot measure pedestrian flow on nearby streets.',
    rows: rows.sort((a, b) => b.value - a.value),
  };
}

const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
// These venues were verified individually at score.php?s=<id>. For the
// Mombasa United match (10404), the club also confirmed Nyayo on 27 Nov 2026.
const verifiedVenues = new Map([['10404', 'Nyayo'], ['10076', 'Kasarani'], ['9991', 'Kasarani']]);
const strip = html => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

async function homeGround(id, signal) {
  if (verifiedVenues.has(id)) return verifiedVenues.get(id);
  const match = await report(league + 'score.php?s=' + id, signal);
  const ground = match.toString().match(/glyphicon-map-marker['"]><\/span>\s*([^<]+)/)?.[1].trim();
  if (/^Nyayo (?:National )?Stadium$/i.test(ground)) return 'Nyayo';
  if (/^Kasarani (?:International )?Stadium$/i.test(ground)) return 'Kasarani';
}

async function gates(now, signal) {
  // Verify each fixture rather than assuming all home games were in Nairobi.
  // The site's estimated attendance is based on the cheapest ticket price.
  // Read only reported cash receipts, never the modelled attendance column.
  let season = 'uftn0122';
  if (now >= Date.UTC(2027, 6)) {
    const page = await report(league + 'directory.php?cat=Today', signal, 500_000);
    const tournament = page.toString().match(/href=['"]tournament\.php\?t=(uftn\d{4})['"]><b>Kenya Premier League (\d{4})\/(\d{4})<\/b>/);
    if (!tournament || Number(tournament[3]) !== Number(tournament[2]) + 1
        || !tournament.slice(2).includes(String(yearOf(now)))) return;
    season = tournament[1];
  }
  const url = gateReport + season;
  const html = (await report(url, signal)).toString();
  const headers = Array.from(html.matchAll(/<th>(.*?)<\/th>/gs), m => strip(m[1]));
  if (headers.join('|') !== '|Date|Fixture|Gate Collections|Ordinary Ticket|Estimated Attendance') return;
  const matches = new Map();
  for (const [, line] of html.matchAll(/<tr>(.*?)<\/tr>/gs)) {
    const cells = Array.from(line.matchAll(/<td>(.*?)<\/td>/gs), m => m[1]);
    if (cells.length !== 6) continue;
    const id = cells[2].match(/href=['"]score\.php\?s=(\d{1,8})['"]/)?.[1];
    const fixture = strip(cells[2]).match(/^Gor Mahia FC \(\d+ - \d+\) (.{1,50})$/);
    const date = strip(cells[1]).match(/^[A-Z][a-z]{2}, (\d\d?)(?:st|nd|rd|th) ([A-Za-z]{3}) (\d\d)$/);
    const cash = strip(cells[3]);
    if (!id || !fixture || !date || !/^[1-9]\d{0,2}(,\d{3}){1,2}$/.test(cash)) continue;
    const [, day, month, yy] = date;
    const stamp = Date.UTC(2000 + Number(yy), months.indexOf(month), Number(day));
    if (!months.includes(month) || new Date(stamp).getUTCDate() !== Number(day) ||
        stamp > now || stamp < now - 120 * 86400000) continue;
    matches.set(id, { id, stamp, date: day + ' ' + month + ' 20' + yy, opponent: fixture[1], value: Number(cash.replaceAll(',', '')) });
  }
  const selected = [...matches.values()].sort((a, b) => b.stamp - a.stamp).slice(0, 4);
  const data = await Promise.allSettled(selected.map(async match => {
    const ground = await homeGround(match.id, signal);
    if (ground) return { ...match, ground };
  }));
  const games = data.flatMap(r => r.status === 'fulfilled' && r.value ? [r.value] : []);
  if (!games.length) return;
  return {
    kind: 'spending', title: 'Football ticket sales', unit: 'KES',
    period: games.length === 1 ? games[0].date : games.at(-1).date + ' – ' + games[0].date,
    source: 'Kenya Football Data · Premier League gate collections', url,
    ...(games.some(match => match.id === '10404') && {
      mirrorLabel: '26 Nov · venue and receipts',
      mirrorUrl: 'https://www.mozzartsport.co.ke/football/news/gor-mahia-records-ksh400000-drop-in-gate-collections-at-secondnight-match/70976',
    }),
    note: 'Gross gate receipts per Gor Mahia home match at confirmed Nairobi venues. The league report covers selected fixtures and can lag. Ticket prices and opponents affect totals. These are event sales only.',
    rows: games.map(({ ground, date, opponent, value }) => ({
      name: ground + ' · ' + date, detail: 'Gor Mahia vs ' + opponent, value,
    })),
  };
}

const derby = {
  kind: 'spending', title: 'Mashemeji Derby ticket sales', unit: 'KES', period: '6 Dec 2026 · single event',
  source: 'Gor Mahia via Business Today Kenya',
  url: 'https://businesstoday.co.ke/gor-mahia-nets-record-ksh12-38-million-at-100th-mashemeji-derby/',
  note: 'Gross receipts from one sold-out derby against AFC Leopards. This unusually large event has no published headcount and cannot represent everyday shopping.',
  rows: [{ name: 'Nyayo National Stadium', value: 12382700 }],
};

// Approximate venue centres from https://big-map.net/place/map/199492,
// https://mapcarta.com/W9931524 and https://mapcarta.com/29301218/Map.
// Leave area unset. Even a short distance does not make the admission or
// ticket sale an observation at a residence.
const venueCentres = {
  'Museum Hill': [-1.274, 36.8145],
  Nyayo: [-1.3041, 36.8247],
  Kasarani: [-1.229, 36.8909],
};

function nearbyPin(row, places) {
  const centre = venueCentres[row.name.split(' · ')[0].replace(' National Stadium', '')];
  if (!centre) return row;
  const [lat, lon] = centre;
  let nearest;
  let km = 2;
  for (const [name, y, x] of places) {
    const distance = 111.2 * Math.hypot(y - lat, (x - lon) * Math.cos(lat * Math.PI / 180));
    if (distance < km) {
      nearest = name;
      km = distance;
    }
  }
  if (!nearest) return row;
  const label = '≈' + km.toFixed(1) + ' km straight line from the ' + nearest + ' pin';
  return { ...row, detail: [row.detail, label].filter(Boolean).join(' · ') };
}

export async function nairobi({ now, signal, places = [] }) {
  const [visitors, tickets] = await Promise.all([visits(now, signal), gates(now, signal).catch(() => undefined)]);
  const showDerby = now >= Date.UTC(2026, 11, 7) && now < Date.UTC(2027, 3)
    && !tickets?.rows.some(row => /^Nyayo · 0?6 Dec 2026$/.test(row.name));
  return [visitors, tickets, showDerby && derby].filter(Boolean)
    .map(metric => ({ ...metric, rows: metric.rows.map(row => nearbyPin(row, places)) }));
}
