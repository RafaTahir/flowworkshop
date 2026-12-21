// MTA Subway Hourly Ridership (weekly release) and station complex locations.
// https://data.ny.gov/d/5wq4-mkjj · https://data.ny.gov/d/5f5g-n3cz
const upstream = 'https://data.ny.gov/resource/5wq4-mkjj.json';
const stations = [
  { id: '622', name: 'Brooklyn Bridge–City Hall / Chambers St', lat: 40.713154, lon: -74.003766 },
  { id: '119', name: '1 Av', lat: 40.730953, lon: -73.981628 },
  { id: '17', name: 'Prince St', lat: 40.724329, lon: -73.997702 },
  { id: '333', name: 'Wall St (2, 3)', lat: 40.706821, lon: -74.0091 },
  { id: '235', name: 'York St', lat: 40.701397, lon: -73.986751 },
  { id: '120', name: 'Bedford Av', lat: 40.717304, lon: -73.956872 },
  { id: '625', name: 'Delancey St–Essex St', lat: 40.718463, lon: -73.9877755 },
  { id: '620', name: 'Borough Hall / Court St', lat: 40.693241, lon: -73.990642 },
  { id: '327', name: 'Chambers St (1, 2, 3)', lat: 40.715478, lon: -74.009266 },
];
const stationIds = new Set(stations.map(station => station.id));
const localDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' });
const empty = { day: null, sites: [] };
const shift = (day, days) => new Date(Date.parse(day) + days * 86_400_000).toISOString().slice(0, 10);

// MTA reports floating New York time. Never convert the observation to UTC.
function readDay(timestamp) {
  if (typeof timestamp !== 'string' || !/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):00:00(?:\.000)?$/.test(timestamp)) return null;
  const day = timestamp.slice(0, 10);
  return Number.isFinite(Date.parse(day)) && shift(day, 0) === day ? day : null;
}

async function query(params, signal) {
  const response = await fetch(`${upstream}?${new URLSearchParams(params)}`, {
    headers: { Accept: 'application/json', 'User-Agent': 'Flow City Guides (https://flowworkshop.vercel.app)' },
    signal,
  });
  if (!response.ok) throw new Error('Open NY unavailable');
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Unexpected Open NY response');
  return rows;
}

async function latestCompleteDay(start, end, signal) {
  // Ridership already includes transfers. Multiple fare products share each hour.
  const rows = await query({
    $select: 'station_complex_id,date_trunc_ymd(transit_timestamp) as day,sum(ridership) as entries,count(distinct transit_timestamp) as hours',
    $where: `transit_timestamp >= '${start}' AND transit_timestamp < '${end}' AND transit_mode='subway' AND ridership IS NOT NULL AND station_complex_id in ('${[...stationIds].join("','")}')`,
    $group: 'station_complex_id,date_trunc_ymd(transit_timestamp)',
    $order: 'day DESC,station_complex_id',
    $limit: 45 * stations.length,
  }, signal);
  const days = new Map();
  for (const row of rows) {
    const day = readDay(row?.day);
    const id = row?.station_complex_id;
    if (!day || day < start || day >= end || !stationIds.has(id)) continue;
    if (!days.has(day)) days.set(day, new Map());
    const counts = days.get(day);
    const count = typeof row.entries === 'string' && /^\d+(?:\.0+)?$/.test(row.entries)
      ? Number(row.entries) : row.entries;
    const valid = !counts.has(id) && (row.hours === '24' || row.hours === 24) &&
      Number.isSafeInteger(count) && count >= 0;
    counts.set(id, valid ? count : null);
  }
  for (const day of [...days.keys()].sort().reverse()) {
    const counts = days.get(day);
    if (stations.every(({ id }) => counts.get(id) != null)) {
      return { day, sites: stations.map(({ id, ...site }) => ({ ...site, count: counts.get(id) })) };
    }
  }
  return null;
}

function send(request, response, status, data, cacheSeconds = 0) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', cacheSeconds ? 'public, max-age=0, must-revalidate' : 'no-store');
  if (cacheSeconds) response.setHeader('Vercel-CDN-Cache-Control', `public, s-maxage=${cacheSeconds}`);
  response.end(request.method === 'HEAD' ? undefined : JSON.stringify(data));
}

export default async function nycEntries(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    return send(request, response, 405, empty);
  }
  if (request.url?.includes('?')) return send(request, response, 400, empty);

  try {
    const signal = AbortSignal.timeout(15_000);
    const today = localDate.format(Date.now());
    const oldest = shift(today, -45);
    // Locate the newest release before grouping. Scanning 45 days of fare rows on
    // every cache miss is slow. Only widen the window after incomplete days.
    const [last] = await query({
      $select: 'transit_timestamp', $where: `transit_timestamp < '${today}'`,
      $order: 'transit_timestamp DESC', $limit: 1,
    }, signal);
    const latest = readDay(last?.transit_timestamp);
    if (!latest || latest < oldest || latest >= today) throw new Error('No recent release');
    const start = shift(latest, -2) < oldest ? oldest : shift(latest, -2);
    let snapshot = await latestCompleteDay(start, shift(latest, 1), signal);
    if (!snapshot && start > oldest) snapshot = await latestCompleteDay(oldest, start, signal);
    if (!snapshot) throw new Error('No complete day');
    const cacheSeconds = snapshot.day === oldest ? 0 : 6 * 3600;
    return send(request, response, 200, snapshot, cacheSeconds);
  } catch {
    response.setHeader('Retry-After', '300');
    return send(request, response, 503, empty);
  }
}
