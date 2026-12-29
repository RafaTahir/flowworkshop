// Selected street data adapted from Berlin zählt Mobilität (Telraam), CC BY 4.0.
// https://daten.berlin.de/datensaetze/berlin-zaehlt-mobilitaet
// https://creativecommons.org/licenses/by/4.0/ · https://berlin-zaehlt.de/csv/READ_ME
// Coordinates mark the start of each published street segment.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const segments = require('../src/features/cities/localMarkets/berlinCounterSites.json');
const catalogue = new Map(segments.map(s => [String(s.id), s]));
const reference = [9000009135, 9000008993, 9000001833];
const hour = 3_600_000;
const maxAge = 72 * hour;
const origin = 'https://berlin-zaehlt.de/csv/';
const berlin = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
});

// Use completed local noon slots. During the spring clock change four of
// them can still fit inside 72 hours. Reserve six preceding local days.
function periods(now) {
  const slots = new Map();
  const day = 24 * hour;
  for (let i = 0; i <= 10 && slots.size < 10; i++) {
    const middayUTC = (Math.floor(now / day) - i) * day + 12 * hour;
    // At noon UTC Berlin is one or two hours ahead, including DST Sundays.
    const fields = Object.fromEntries(berlin.formatToParts(middayUTC).map(p => [p.type, p.value]));
    const end = middayUTC + (13 - Number(fields.hour)) * hour;
    if (end <= now) slots.set(`${fields.year}-${fields.month}-${fields.day} 12:00`, end);
  }
  return slots;
}

// The upstream serves gzip (decoded by fetch). Keep only selected noon rows,
// validating the header, month, numeric types, uptime and duplicate intervals.
async function readArchive(key, slots, signal, single = false) {
  const path = single ? 'segments/bzm_telraam_' + key : 'bzm_telraam_' + key.replace('-', '_');
  const response = await fetch(origin + path + '.csv.gz', {
    headers: { 'User-Agent': 'Flow City Guides (https://flowworkshop.vercel.app)' },
    signal, redirect: 'error',
  });
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    throw new Error('Sensor archive unavailable');
  }
  let pending = '', bytes = 0, header = true;
  const decoder = new TextDecoder(), readings = new Map();
  const cap = single ? 4_000_000 : 18_000_000;
  function read(line) {
    if (header) {
      if (!line.startsWith('segment_id,date_local,uptime,ped_lft,ped_rgt,ped_total,')) throw new Error('Schema changed');
      header = false;
      return;
    }
    if (!line.includes(' 12:00,')) return;
    const [id, date, uptime, , , total] = line.split(',', 7);
    if (!catalogue.has(id) || !slots.has(date) ||
        (single ? id !== String(key) : !date.startsWith(key + '-'))) return;
    const n = Number(total);
    const token = date + '/' + id;
    const valid = !readings.has(token) && /^(?:0?\.\d+|1(?:\.0+)?)$/.test(uptime) &&
      Number(uptime) >= .9 && Number(uptime) <= 1 && /^\d+$/.test(total) && Number.isSafeInteger(n);
    readings.set(token, valid ? n : null);
  }
  for await (const chunk of response.body) {
    if ((bytes += chunk.byteLength) > cap) throw new Error('Oversized response');
    const lines = (pending + decoder.decode(chunk, { stream: true })).split(/\r?\n/);
    pending = lines.pop();
    if (pending.length > 1024) throw new Error('Malformed row');
    lines.forEach(read);
  }
  if (pending) read(pending + decoder.decode());
  if (header) throw new Error('Missing CSV header');
  return readings;
}

function snapshot(slots, records, now, extended) {
  const current = [...slots.keys()].filter(date => slots.get(date) > now - maxAge);
  const get = (date, id) => records.get(date + '/' + id) ?? null;
  const complete = current.find(date => reference.every(id => get(date, id) !== null));
  // If one of the three reference sensors goes offline, never silently swap
  // in a different street in the recorder. The wider network can still work.
  const latest = extended ? current.find(date =>
    segments.filter(site => get(date, site.id) !== null).length >= 2) : complete;
  if (!latest) return;
  // Keep the old summary on its last common date. The flexible comparison
  // may already have newer results, especially when one reference is down.
  const chosen = complete ?? latest;
  const end = slots.get(chosen);
  const remaining = Math.floor((end + maxAge - now) / 1000);
  if (remaining <= 0) return;
  const sites = complete ? reference.map(id => {
    const { name, area, point: [lat, lon] } = catalogue.get(String(id));
    // The selected Adlershof segment has conflicting street-name metadata.
    return { name: id === 9000001833 ? 'Adlershof · Segment 1833' : name + ' · ' + area,
      lat, lon, count: get(chosen, id) };
  }) : [];
  const data = { asOf: new Date(end).toISOString(), sites };
  if (extended) {
    const dates = [...slots.keys()].filter(date => slots.get(date) <= slots.get(latest)).slice(0, 7).reverse();
    data.network = {
      asOf: new Date(slots.get(latest)).toISOString(),
      starts: dates.map(date => new Date(slots.get(date) - hour).toISOString()),
      channels: segments.map(({ id }) => ({ id, counts: dates.map(date => get(date, id)) })),
    };
  }
  return { remaining, data };
}

async function network(slots, signal) {
  const months = new Set([...slots.keys()].map(date => date.slice(0, 7)));
  const parts = await Promise.allSettled([...months].map(month => readArchive(month, slots, signal)));
  const records = new Map();
  for (const part of parts) {
    if (part.status === 'fulfilled') for (const [k, v] of part.value) records.set(k, v);
  }
  return snapshot(slots, records, Date.now(), true);
}

async function originalSites(slots, signal) {
  const files = await Promise.all(reference.map(id => readArchive(id, slots, signal, true)));
  const records = new Map(files.flatMap(rows => [...rows]));
  return snapshot(slots, records, Date.now(), false);
}

function send(request, response, status, data = {}, remaining = 0) {
  // Refresh at the edge, but never serve a cached hour beyond the age window.
  const ttl = Math.min(3_600, remaining);
  const grace = Math.min(21_600, remaining - ttl);
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', ttl > 0 ? 'public, max-age=0, must-revalidate' : 'no-store');
  if (ttl > 0) response.setHeader('Vercel-CDN-Cache-Control',
    `public, s-maxage=${ttl}` + (grace ? `, stale-while-revalidate=${grace}` : ''));
  response.end(request.method === 'HEAD' ? undefined : JSON.stringify(data));
}

export default async function berlinFootfall(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    return send(request, response, 405);
  }
  if (request.url?.includes('?')) return send(request, response, 400);
  const slots = periods(Date.now());
  const signal = AbortSignal.timeout(15_000);
  try {
    const report = await network(slots, AbortSignal.any([signal, AbortSignal.timeout(9_000)]))
      ?? await originalSites(slots, signal);
    if (report) return send(request, response, 200, report.data, report.remaining);
  } catch {
    // A failed download must never look like a street with no foot traffic.
  }
  response.setHeader('Retry-After', '300');
  return send(request, response, 503);
}
