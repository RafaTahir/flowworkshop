import { pdfPage } from './pdfPage.js';

// Pair each cinema with its own previous admissions and unrounded 2025 gross.
// Key by neighbourhood. A change in the order of guide pins must be harmless.
const cinemas = new Map([
  ['Ikeja', [216857, 206440, 1117332000]],
  ['Victoria Island', [136571, 138644, 1086316500]],
  ['Lekki', [136159, 133226, 1084707650]],
  ['Surulere', [102718, 77990, 662534550]],
  ['Festac', [64060, 64849, 452873000]],
  ['Maryland', [61738, 64498, 420076300]],
  ['Ikota', [55463, 49805, 429540000]],
  ['Jakande', [50812, 45888, 408886400]],
]);
const fmt = v => v.toLocaleString('en-GB');
const change = (v, prior) => (v > prior ? '+' : '') + (100 * (v / prior - 1)).toFixed(1) + '%';
const admissions = 'https://online.fliphtml5.com/ogfbg/abpz/#p=25';
function cinemaReports(places) {
  const visits = [], sales = [];
  for (const [area,,, name] of places) {
    if (!cinemas.has(area)) continue;
    const [count, prior, gross] = cinemas.get(area);
    visits.push({ area, name, value: count, detail: change(count, prior) + ' from ' + fmt(prior) + ' in 2024' });
    sales.push({ area, name, value: Math.round(gross / count), detail: '₦' + fmt(gross) + ' gross · ' + fmt(count) + ' admissions' });
  }
  return [{
    kind: 'footfall', period: '2025 vs 2024', title: 'Cinema admissions', unit: 'admissions', rows: visits,
    note: 'One venue in each area. Admissions include repeat visits and exclude anyone passing the cinema without a ticket.',
    source: 'FilmOne / Comscore · 2025', url: admissions,
    mirrorLabel: '2024', mirrorUrl: 'https://online.fliphtml5.com/ogfbg/sxhk/#p=27',
  }, {
    kind: 'spending', period: '2025', title: 'Box office per admission', unit: 'NGN per admission', rows: sales,
    note: 'Ticket sales divided by admissions at the same cinema, rounded to the nearest naira. Excludes food and drink. Individual ticket prices vary.',
    source: 'FilmOne / Comscore · sales', url: 'https://online.fliphtml5.com/ogfbg/abpz/#p=24',
    mirrorLabel: 'Admissions', mirrorUrl: admissions,
  }];
}

const heritage = {
  kind: 'footfall', title: 'Heritage site visits', period: '2025', unit: 'visits',
  source: 'Lagos State tourism ministry via NewsDirect',
  url: 'https://nigeriannewsdirect.com/lagos-heritage-sites-record-over-94000-visitors-in-one-year/',
  note: 'Visits to these attractions only. The ministry reported annual totals in May 2026. Badagry lies outside the central city.',
  rows: [
    { name: 'Onikan · J. Randle Centre', value: 56040 },
    { name: 'Lagos Island · Freedom Park', value: 27593 },
    { name: 'Badagry · Heritage Museum', value: 10908 },
  ],
};

// Verified readings (NGN thousands) from two unaudited quarterly reports.
// Check issuer indexes first. Avoid downloading and parsing unchanged PDFs.
const issuers = [
  { index: 'https://ikejahotelplc.com/investor-relations/quarterly-report/', prefix: '/wp-content/uploads/', page: 22,
    url: 'https://ikejahotelplc.com/wp-content/uploads/2026/10/IKEJA_HOTEL_PLC-_QUARTER_3_-_FINANCIAL_STATEMENT_FOR_2026.pdf',
    values: [4270204, 1639080, 4631469, 1529220] },
  { index: 'https://tcn.com.ng/', prefix: '/uploads/', page: 15,
    url: 'https://tcn.com.ng/uploads/2026/TCN%20-%20UNAUDITED%20FINANCIAL%20STATEMENTS%20-%20QUARTER%203%202026%20_.pdf',
    values: [1359679, 1179070] },
];

async function download(url, limit, signal) {
  const res = await fetch(url, { signal, redirect: 'error' });
  if (!res.ok || Number(res.headers.get('content-length')) > limit) {
    await res.body?.cancel();
    throw Error('Report unavailable');
  }
  let length = 0;
  const parts = [];
  for await (const chunk of res.body) {
    length += chunk.length;
    if (length > limit) throw Error('Report exceeds limit');
    parts.push(chunk);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.length; }
  return bytes;
}

export function latestQuarter(html, issuer, now) {
  const { index, prefix } = issuers[issuer];
  const filings = [];
  for (const [, href] of html.replace(/<!--.*?-->/gs, '').matchAll(/href=["']([^"']{1,300}\.pdf)["']/gi)) {
    if (!URL.canParse(href, index)) continue;
    const url = new URL(href, index);
    if (url.origin !== new URL(index).origin || !url.pathname.startsWith(prefix) || url.username || url.password ||
        url.search || url.hash || !/^[a-z0-9_./%-]+$/i.test(url.pathname)) continue;
    const file = url.pathname.split('/').at(-1).replace(/%20|[-_]/g, ' ');
    const year = Number(file.match(/\b(20\d\d)\b/)?.[1]);
    const quarter = Number(file.match(/\bq(?:uarter)?\s*([1234])\b/i)?.[1]) ||
      ['Mar','Jun','Sep','Dec'].findIndex(month => file.includes(month)) + 1;
    const end = Date.UTC(year, quarter * 3, 1);
    if (quarter && end <= now && end >= Date.UTC(2026, 9, 1) && now - end < 210 * 86400000)
      filings.push({ year, quarter, end, url: url.href });
  }
  return filings.sort((a, b) => b.end - a.end)[0];
}

function numbers(str, size) {
  const parts = str.trim().split(' ');
  if (parts.length !== size || parts.some(v => !/^[1-9]\d{0,2}(,\d{3}){1,3}$/.test(v))) throw Error('Unexpected columns');
  return parts.map(v => Number(v.replaceAll(',', '')));
}

// Accept only a recognised quarter layout and reconcile before using it.
// Never use year-to-date figures, group totals, gaming or miscellaneous income.
export function readHotel(text, issuer, { year, quarter }) {
  const [start, end] = [['Jan','Mar'], ['Apr','Jun'], ['Jul','Sep'], ['Oct','Dec']][quarter - 1];
  const months = start + '[a-z. ]*- *' + end;
  const header = new RegExp(months + '[a-z. ]*' + year + ' ' + months + '[a-z. ]*' + (year - 1), 'ig');
  const headings = [...text.matchAll(header)];
  const currency = text.match(/[₦N]['’]000/g);
  if (issuer === 0 && /^IKEJA HOTEL PLC/i.test(text) && headings.length >= 2 && currency?.length >= 8) {
    const section = text.slice(headings[1].index).split('Cost of Sales')[0];
    const match = section.match(/Revenue (?:N['’]000 ){8}Rooms ([\d, ]+) Food & Beverage ([\d, ]+) Minor Operating Departments ([\d, ]+) Miscellaneous Income ([\d, ]+) Total ([\d, ]+?) [A-Za-z]/);
    if (!match) throw Error('Missing company data');
    const [rooms, food, minor, misc, total] = match.slice(1).map(v => numbers(v, 8));
    for (const i of [4, 5]) {
      if (Math.abs(rooms[i] + food[i] + minor[i] + misc[i] - total[i]) > 2) throw Error('Revenue mismatch');
    }
    return [rooms[4], food[4], rooms[5], food[5]];
  }
  if (issuer === 1 && /^The Tourist Company of Nigeria Plc/i.test(text) && headings.length === 1 && currency?.length >= 4) {
    const match = text.slice(headings[0].index).match(/Notes (?:₦['’]000 ){4}Revenue Gaming ([\d, ]+) Hospitality \d{1,2} ([\d, ]+) Expenditure/);
    if (!match) throw Error('Missing hospitality data');
    const gaming = numbers(match[1], 4), amounts = numbers(match[2], 8);
    if (gaming.some((v, i) => Math.abs(v + amounts[i] - amounts[i+4]) > 1)) throw Error('Hospitality mismatch');
    return amounts.slice(0, 2);
  }
  throw Error('Unexpected statement');
}

async function checkIssuer(issuer, id, now, signal) {
  const html = new TextDecoder().decode(await download(issuer.index, 400000, signal));
  const report = latestQuarter(html, id, now);
  if (!report) throw Error('No quarterly report');
  if (report.url === issuer.url) return { ...report, values: issuer.values };
  const bytes = await download(report.url, 4000000, signal);
  if (String.fromCharCode(...bytes.subarray(0, 5)) !== '%PDF-') throw Error('Unexpected document');
  const values = readHotel(await pdfPage(bytes, issuer.page), id, report);
  return { ...report, values };
}

async function hotels(now, signal) {
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(7500)]);
  const checked = await Promise.allSettled(issuers.map((issuer, i) => checkIssuer(issuer, i, now, deadline)));
  const both = checked.every(r => r.status === 'fulfilled') && checked[0].value.end === checked[1].value.end;
  const [a, b] = both ? checked.map(r => r.value) : issuers;
  const [rooms, food, lastRooms, lastFood] = a.values;
  const [hospitality, lastHospitality] = b.values;
  return {
    kind: 'spending', title: 'Hotel sales', period: both ? 'Q' + a.quarter + ' ' + a.year : 'Saved · Q3 2026',
    unit: 'NGN million', source: 'Ikeja Hotel · p. 22', url: a.url + '#page=22',
    mirrorLabel: 'Tourist Company · p. 15', mirrorUrl: b.url + '#page=15',
    note: (both ? '' : 'A newer matched pair could not be verified. ') +
      'Quarterly sales at two hotels. Sheraton covers rooms and dining. Federal Palace covers hospitality, excluding gaming. Service mix differs. These are venue revenues, before any adjustment for inflation.',
    rows: [
      { area: 'Ikeja', name: 'Sheraton Lagos', value: (rooms + food) / 1000,
        detail: '₦' + fmt(rooms / 1000) + 'm rooms · ₦' + fmt(food / 1000) + 'm food & drink · ' + change(rooms + food, lastRooms + lastFood) + ' year on year' },
      { area: 'Victoria Island', name: 'Federal Palace', value: hospitality / 1000,
        detail: 'Hospitality · ' + change(hospitality, lastHospitality) + ' year on year' },
    ],
  };
}

export async function lagos({ places, now, signal }) {
  const [visits, sales] = cinemaReports(places);
  return [visits, heritage, await hotels(now, signal), sales];
}
