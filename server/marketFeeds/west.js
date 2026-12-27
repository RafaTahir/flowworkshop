import { readBytes } from './sourceBytes.js';
import { stationEntries } from './londonStations.js';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const bridges = require('../../public/market-data/sao-paulo-bridge-counts.json');

// Each register uses its own geography. Count businesses at the source where
// possible. Never return an establishment name, individual ID or contact record.
const agent = 'Flow City Guides (https://flowworkshop.vercel.app)';
const day = 86_400_000;

async function json(url, signal, headers = {}) {
  const response = await fetch(url, {
    signal, headers: { 'User-Agent': agent, Accept: 'application/json', ...headers },
  });
  if (!response.ok) throw new Error('Register unavailable');
  return response.json();
}

function date(now, timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(now);
}

function result(area, value, detail) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid count');
  return { area, name: area, value, ...(detail && { detail }) };
}

async function londonDining({ signal, places, now }) {
  // FHRS maxDistanceLimit is integer miles. A fraction silently widens to the default.
  const rows = await Promise.all(places.map(async ([area, latitude, longitude]) => {
    const query = new URLSearchParams({
      latitude, longitude, businessTypeId: '1', maxDistanceLimit: '1', pageSize: '1', sortOptionKey: 'distance',
    });
    const { meta, establishments } = await json('https://api.ratings.food.gov.uk/Establishments?' + query, signal, { 'x-api-version': '2' });
    const age = now - Date.parse(meta?.extractDate);
    const first = establishments?.[0];
    if (meta?.returncode !== 'OK' || !(age < 2 * day && age > -300_000) ||
        !Array.isArray(establishments) || establishments.length !== Math.min(meta.totalCount, 1) ||
        (first && (first.BusinessTypeID !== 1 || !Number.isFinite(first.Distance) || first.Distance > 1))) {
      throw new Error('Unverified FHRS response');
    }
    return result(area, meta.totalCount);
  }));
  return [{
    kind: 'competition', title: 'Dining businesses within 1 mile', period: 'Checked ' + date(now, 'Europe/London'),
    unit: 'sites', rows,
    note: 'Food hygiene register entries for restaurants, cafés and canteens around each pin. Checked on request. Inspections can lag openings and closures.',
    source: 'Food Standards Agency · FHRS', url: 'https://ratings.food.gov.uk/open-data',
    license: 'Open Government Licence v3.0', licenseUrl: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
  }];
}

async function paris({ signal, places, now }) {
  // Six fixed queries, below the seven per second limit. One result per SIREN.
  const rows = await Promise.all(places.map(async ([area, lat, long]) => {
    const query = new URLSearchParams({ lat, long, radius: '0.4', activite_principale: '56.10A', minimal: 'true', per_page: '1' });
    const data = await json('https://recherche-entreprises.api.gouv.fr/near_point?' + query, signal);
    if (!Array.isArray(data?.results) || data.results.length !== Math.min(1, data.total_results) ||
        (data.total_results && data.results[0]?.activite_principale !== '56.10A')) {
      throw new Error('Unverified register response');
    }
    return result(area, data.total_results);
  }));
  return [{
    kind: 'competition', title: 'Restaurant firms within 400 m', period: 'Checked ' + date(now, 'Europe/Paris'),
    unit: 'firms', rows,
    note: 'Firms with a nearby establishment and a primary activity of traditional dining (56.10A). Checked on request. A firm can run several sites. Areas may overlap and the register excludes private listings.',
    source: 'Annuaire des Entreprises · France', url: 'https://recherche-entreprises.api.gouv.fr/docs/',
  }];
}

async function london(context) {
  const signal = AbortSignal.any([context.signal, AbortSignal.timeout(6000)]);
  const pieces = await Promise.allSettled([stationEntries({ ...context, signal }), londonDining(context)]);
  return pieces.flatMap(item => item.status === 'fulfilled' ? item.value : []);
}

const addresses = {
  'Eaton Centre': '220 Yonge St', Yorkdale: '3401 Dufferin St', Scarborough: '300 Borough Dr',
  Sherway: '25 The West Mall', Fairview: '1800 Sheppard Ave E', 'Don Mills': '1090 Don Mills Rd',
};

async function dineSafe({ signal, places, now }) {
  const today = date(now, 'America/Toronto');
  const start = new Date(Date.parse(today) - 364 * day).toISOString().slice(0, 10);
  const rows = await Promise.all(places.map(async ([area]) => {
    const address = addresses[area];
    if (!address) throw new Error('Unknown DineSafe address');
    const query = new URLSearchParams({
      resource_id: '75dbb3ff-8281-4f03-9de2-bd1214761302', q: JSON.stringify({ address }),
      fields: 'estId,address,inspectionDate', limit: '1500',
    });
    const { success, result: data } = await json('https://ckan0.cf.opendata.inter.prod-toronto.ca/api/3/action/datastore_search?' + query, signal);
    if (!success || !Array.isArray(data?.records) || data.records.length !== data.total || !data.total) {
      throw new Error('Incomplete DineSafe response');
    }
    const ids = new Set();
    for (const record of data.records) {
      if (!record?.estId || typeof record.address !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(record.inspectionDate)) {
        throw new Error('Invalid inspection');
      }
      // CKAN token search can include near matches. Require the exact civic address.
      if (record.inspectionDate >= start && record.inspectionDate <= today &&
          (record.address + ' ').toLowerCase().startsWith(address.toLowerCase() + ' ')) ids.add(record.estId);
    }
    if (!ids.size) throw new Error('No recent inspection coverage');
    return result(area, ids.size, address);
  }));
  return [{
    kind: 'competition', title: 'Inspected food premises', period: start + ' – ' + today,
    unit: 'sites', rows,
    note: 'Distinct DineSafe IDs inspected at each main address in 365 days. Updated daily. Other entrances may have separate addresses and inspected sites may have closed.',
    source: 'City of Toronto · DineSafe', url: 'https://open.toronto.ca/dataset/dinesafe/',
    license: 'Contains information licensed under the Open Government Licence – Toronto.',
    licenseUrl: 'https://open.toronto.ca/open-data-licence/',
  }];
}

async function crossings({ signal, places, now }) {
  const query = new URLSearchParams({
    resource_id: '1364bffa-29a3-4c39-af8a-925d8ca7bf1f', limit: '1600', sort: 'count_date desc, count_id desc',
    fields: 'count_date,count_duration,location_name,latitude,longitude,total_pedestrian',
  });
  const { success, result: data } = await json('https://ckan0.cf.opendata.inter.prod-toronto.ca/api/3/action/datastore_search?' + query, signal);
  if (!success || !Array.isArray(data?.records)) throw new Error('No traffic records');
  const today = Date.parse(date(now, 'America/Toronto'));
  const rows = [];
  for (const [area, lat, lon] of places) {
    let best;
    for (const record of data.records) {
      const stamp = Date.parse(record?.count_date);
      if (!(stamp < today && stamp >= today - 365 * day) || record.count_duration !== '14' ||
          !Number.isSafeInteger(record.total_pedestrian) || record.total_pedestrian < 0 ||
          !Number.isFinite(record.latitude) || !Number.isFinite(record.longitude) ||
          typeof record.location_name !== 'string' || !record.location_name) continue;
      const dist = 111195 * Math.hypot(lat - record.latitude, (lon - record.longitude) * Math.cos(lat * Math.PI / 180));
      if (dist <= 600 && (!best || stamp > best.stamp || (stamp === best.stamp && dist < best.dist))) {
        best = { stamp, dist, record };
      }
    }
    if (best) {
      const { record, dist } = best;
      rows.push({ area, name: record.location_name, value: record.total_pedestrian,
        point: [record.latitude, record.longitude], detail: '~' + Math.round(dist / 10) * 10 + ' m · ' + record.count_date });
    }
  }
  if (rows.length < 2) return [];
  return [{
    kind: 'footfall', title: 'Pedestrian crossings', period: '6 am–8 pm · dates below',
    unit: 'crossings', rows,
    note: 'Latest 14-hour count within 600 m of each guide pin in the past year. Maps show the survey sites. Dates differ. Crossing two arms of a junction counts twice. A street crossing does not imply a mall visit.',
    source: 'City of Toronto · Turning Movement Counts', url: 'https://open.toronto.ca/dataset/traffic-volumes-at-intersections-for-all-modes/',
    license: 'Contains information licensed under the Open Government Licence – Toronto.',
    licenseUrl: 'https://open.toronto.ca/open-data-licence/',
  }];
}

async function toronto(context) {
  const pieces = await Promise.allSettled([crossings(context), dineSafe(context)]);
  return pieces.flatMap(item => item.status === 'fulfilled' ? item.value : []);
}

// ECOBICI archives are ordered by return time and run to ~90 MB. Read only
// the final 350 KB. Confirm the entire 21:00–23:00 window is present before
// counting. Ignore rider columns, and never return individual journey records.
const ecobici = 'https://ecobici.cdmx.gob.mx/datos-abiertos/';
const periodBytes = 350_000;
// Three fixed GBFS station short codes per sample, all within 350 m of the pin.
// https://gbfs.mex.lyftbikes.com/gbfs/en/station_information.json
const docks = {
  'Cuauhtémoc': ['123', '124', '133'],
  'Miguel Hidalgo': ['222', '233', '231'],
  'Benito Juárez': ['628', '627', '341'],
  'Coyoacán': ['699', '698', '702'],
};

async function html(url, signal) {
  const response = await fetch(url, { signal, headers: { 'User-Agent': agent } });
  return new TextDecoder().decode(await readBytes(response, 420000));
}

async function mexico({ signal, now }) {
  const page = await html(ecobici, signal);
  const files = [...page.matchAll(/href="(\/wp-content\/uploads\/20\d\d\/\d\d\/(?:public_data_web_)?(20\d\d)-(0[1-9]|1[0-2])\.csv)"/g)];
  const [file] = files.map(([, path, year, month]) => ({ path, end: Date.UTC(Number(year), Number(month), 0) }))
    .filter(f => f.end < now - day && f.end >= now - 75 * day).sort((a, b) => b.end - a.end);
  if (!file) throw new Error('No recent ECOBICI release');
  const response = await fetch(new URL(file.path, ecobici), {
    signal, headers: { 'User-Agent': agent, Range: 'bytes=-' + periodBytes },
  });
  const bounds = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(response.headers.get('content-range'));
  if (response.status !== 206 || !bounds || Number(bounds[2]) + 1 !== Number(bounds[3]) ||
      Number(bounds[3]) - Number(bounds[1]) !== periodBytes) {
    await response.body?.cancel();
    throw new Error('Incomplete ECOBICI archive');
  }
  const bytes = await readBytes(response, periodBytes);
  if (bytes.length !== periodBytes) throw new Error('Truncated archive');
  const period = new Date(file.end).toISOString().slice(0, 10);
  const localDate = period.split('-').reverse().join('/');
  const seen = new Set();
  const counts = new Map();
  let previous = '';
  let before = false;
  for (const line of new TextDecoder().decode(bytes).trimEnd().split(/\r?\n/).slice(1)) {
    const fields = line.split(',');
    if (fields[7] !== localDate) continue;
    const [, , , , , , station, , hour] = fields;
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(hour) || hour < previous || !station) throw new Error('Invalid trip date');
    previous = hour;
    seen.add(station);
    if (hour < '21:00:00') before = true;
    else if (hour < '23:00:00') counts.set(station, (counts.get(station) ?? 0) + 1);
  }
  if (!before || previous < '23:00:00') throw new Error('Incomplete trip window');
  const rows = Object.entries(docks).filter(([, ids]) => ids.every(id => seen.has(id)))
    .map(([area, ids]) => result(area, ids.reduce((n, id) => n + (counts.get(id) ?? 0), 0), 'Docks ' + ids.join(', ')));
  if (rows.length < 2) return [];
  return [{
    kind: 'transit', title: 'Evening bike returns', period: period + ' · 9–11 pm',
    unit: 'returns', rows,
    note: 'Three ECOBICI docks per location within 350 m of each pin. Final evening of the monthly release, local time. These are bike returns only. They cannot measure walkers or customers.',
    source: 'ECOBICI · Ciudad de México', url: ecobici,
  }];
}

const investorPage = 'https://ri.multiplan.com.br/';
const malls = [
  [10, 'MorumbiShopping', 'Morumbi'], [14, 'ShoppingAnáliaFranco', 'Anália Franco'],
  [19, 'ShoppingVilaOlímpia', 'Vila Olímpia'], [20, 'ParkShoppingSãoCaetano', 'São Caetano'],
];

async function saoPauloSales({ signal, now }) {
  const page = await html(investorPage, signal);
  const label = page.indexOf('>Planilha de Fundamentos<');
  // Only the exact public Multiplan publisher and workbook link are allowed.
  const start = page.lastIndexOf('<a ', label);
  const link = /href="(https:\/\/filemanager-cdn\.mziq\.com\/published\/08dd2899-a019-4531-a90c-f00c9f91b0ff\/[a-f0-9-]{36})"/.exec(page.slice(start, start + 230));
  if (!link || label <= start || page.slice(start, label).includes('</a>')) throw new Error('No public fundamentals sheet');
  const response = await fetch(link[1], { signal, headers: { 'User-Agent': agent } });
  const bytes = await readBytes(response, 2_000_000);
  const { unzipSync, strFromU8 } = await import('fflate');
  const sheet = 'xl/worksheets/sheet4.xml';
  const files = unzipSync(bytes, { filter: f => f.name === sheet && f.originalSize < 2400000 });
  if (!files[sheet]) throw new Error('Revenue sheet missing');
  // Read the publisher's saved values only. Never evaluate workbook formulas.
  const cells = new Map();
  for (const [, key, body] of strFromU8(files[sheet]).matchAll(/<c r="([A-Z]+\d+)"[^>]*?(?:\/>|>([^]*?)<\/c>)/g)) {
    if (!body) continue;
    const value = /<v>([^<]+)<\/v>/.exec(body)?.[1];
    if (value != null) cells.set(key, value);
  }
  if (cells.get('B1') !== '1000' || cells.get('B5') !== 'Vendas Totais (100% do Shopping)') throw new Error('Sales definition changed');
  let latest;
  for (const [key, text] of cells) {
    const quarter = /^([1-4])T(\d{2})$/.exec(text);
    if (!quarter || !/^[A-Z]+6$/.test(key)) continue;
    const end = Date.UTC(2000 + Number(quarter[2]), Number(quarter[1]) * 3, 0);
    if (!latest || end > latest.end) latest = { end, col: key.slice(0, -1), quarter: quarter[1] };
  }
  if (!latest || latest.end >= now || now - latest.end > day * 190) throw new Error('No recent quarter');
  const rows = malls.map(([line, label, area]) => {
    const amount = Number(cells.get(latest.col + line));
    if (cells.get('B' + line) !== label || !(amount > 0 && amount < 10000000)) throw new Error('Missing tenant sales');
    return result(area, Math.round(amount));
  });
  return [{
    kind: 'spending', title: 'Shopping centre tenant sales', period: 'Q' + latest.quarter + ' ending ' + new Date(latest.end).toISOString().slice(0, 10),
    unit: 'BRL thousands', rows,
    note: 'Quarterly sales across all tenants at each centre, rounded to the nearest thousand reais. These totals cover the whole centre, including visitors from outside the area. São Caetano lies outside city limits.',
    source: 'Multiplan RI · Planilha de Fundamentos', url: investorPage,
  }];
}

async function saoPaulo(context) {
  // Keep the dated field sample available while the sales publisher refreshes.
  const sales = await saoPauloSales(context).catch(() => []);
  const rows = bridges.sites.map(({ name, point, morning, evening }) => ({
    name, point, value: morning + evening, detail: morning + ' morning · ' + evening + ' evening',
  }));
  return [...sales, {
    kind: 'footfall', title: bridges.title, unit: 'pedestrian passes', period: bridges.observedOn, rows,
    note: 'Manual counts in both directions, 7–10 am and 5–8 pm local time on one day. A person can pass more than once. Maps show the bridge count sites. The guide covers mall visits separately.',
    source: 'Ciclocidade · 2026 pedestrian counts', url: bridges.sources.report,
    license: bridges.license, licenseUrl: bridges.licenseUrl,
    mirrorUrl: 'https://flowworkshop.vercel.app/market-data/sao-paulo-bridge-counts.json',
    mirrorLabel: 'Count data and credits',
  }];
}

export const feeds = { london, paris, toronto, 'mexico-city': mexico, 'sao-paulo': saoPaulo };
