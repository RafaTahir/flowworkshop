import { createRequire } from 'node:module';

// SFMTA via DataSF, Open Data Commons PDDL. Parking transactions only.
// https://data.sf.gov/d/imvp-dq3v · https://opendatacommons.org/licenses/pddl/1-0/
const require = createRequire(import.meta.url);
const places = require('../src/features/cities/localMarkets/us.json')['san-francisco'].places;
const blocks = {
  Mission: 'VALENCIA ST 600', Marina: 'CHESTNUT ST 2100', 'Inner Richmond': 'CLEMENT ST 500',
  'North Beach': 'COLUMBUS AVE 500', 'Pacific Heights': 'FILLMORE ST 2200', Castro: 'CASTRO ST 400',
  'Cow Hollow': 'UNION ST 1900', 'Hayes Valley': 'HAYES ST 400', Chinatown: 'GRANT AVE 800',
};
const pins = new Map(places.filter(([area]) => blocks[area]).map(([area, lat, lon, scope]) =>
  [blocks[area], { name: scope.split(' · ')[0], lat, lon }]));
const endpoint = 'https://data.sf.gov/resource/imvp-dq3v.json';
const localDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' });
const shift = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
const empty = { day: null, sites: [] };

async function snapshot(start, end, signal) {
  // Timestamps are floating San Francisco time. Aggregate upstream so that
  // no individual transactions or meter IDs reach the browser.
  const params = new URLSearchParams({
    $select: 'date_trunc_ymd(session_start_dt) AS day, street_block, count(*) AS starts, sum(gross_paid_amt) AS amount',
    $where: `session_start_dt >= '${start}' AND session_start_dt < '${end}' AND meter_event_type = 'NS' AND gross_paid_amt > 0 AND street_block IN ('${[...pins.keys()].join("','")}')`,
    $group: 'date_trunc_ymd(session_start_dt), street_block',
    $order: 'day DESC',
  });
  const result = await fetch(`${endpoint}?${params}`, {
    headers: { Accept: 'application/json', 'User-Agent': 'Flow City Guides (https://flowworkshop.vercel.app)' },
    signal,
  });
  if (!result.ok) throw new Error('DataSF unavailable');
  const rows = await result.json();
  if (!Array.isArray(rows)) throw new Error('Invalid DataSF response');

  const days = new Map();
  for (const row of rows) {
    const block = row?.street_block;
    if (!pins.has(block) || typeof row.day !== 'string' || !/^\d{4}-\d\d-\d\dT00:00:00(?:\.000)?$/.test(row.day)) continue;
    const day = row.day.slice(0, 10);
    if (day < start || day >= end || !Number.isFinite(Date.parse(day)) ||
        shift(day, 0) !== day || new Date(day).getUTCDay() === 0) continue;
    if (!days.has(day)) days.set(day, new Map());
    const sites = days.get(day);
    const count = Number(row.starts);
    const amount = Number(row.amount);
    const valid = !sites.has(block) && typeof row.starts === 'string' && /^\d+$/.test(row.starts) &&
      Number.isSafeInteger(count) && count > 0 && typeof row.amount === 'string' &&
      /^\d+(?:\.\d{1,2})?$/.test(row.amount) && Number.isFinite(amount) && amount > 0;
    sites.set(block, valid ? { ...pins.get(block), count, amount } : null);
  }
  // Prefer the most complete day, then the most recent. Never fill a gap
  // with another date or assume an absent block had no paid sessions.
  let best;
  for (const day of [...days.keys()].sort().reverse()) {
    const sites = [...pins.keys()].map(key => days.get(day).get(key)).filter(Boolean);
    if (sites.length > (best?.sites.length ?? 0)) best = { day, sites };
  }
  return best;
}

function send(request, response, status, body, ttl = 0) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', ttl ? 'public, max-age=0, must-revalidate' : 'no-store');
  if (ttl) response.setHeader('Vercel-CDN-Cache-Control', `public, s-maxage=${ttl}`);
  response.end(request.method === 'HEAD' ? undefined : JSON.stringify(body));
}

export default async function sfMeterPayments(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    return send(request, response, 405, empty);
  }
  if (request.url?.includes('?')) return send(request, response, 400, empty);

  try {
    const today = localDate.format(Date.now());
    const recent = shift(today, -10);
    const oldest = shift(today, -45);
    const signal = AbortSignal.timeout(12000);
    // Keep the daily query small. Only scan older days if the release is delayed.
    const data = await snapshot(recent, today, signal) ?? await snapshot(oldest, recent, signal);
    if (!data) throw new Error('No recent payments');
    return send(request, response, 200, data, data.day === oldest ? 0 : 6 * 3600);
  } catch {
    response.setHeader('Retry-After', '300');
    return send(request, response, 503, empty);
  }
}
