// Hourly counts and camera locations adapted from Heart of the City (CC BY 4.0).
// https://www.hotcity.co.nz/node/445 · https://creativecommons.org/licenses/by/4.0/
const counters = [
  { code: 'CL19', name: '150 K Road', lat: -36.857973, lon: 174.760382 },
  { code: 'CL5', name: '210 Queen Street', lat: -36.848899, lon: 174.76541 },
  { code: 'CL14', name: '107 Quay Street', lat: -36.843015, lon: 174.766494 },
];
const endpoint = 'https://heartofthecity.co.nz/pedestrian-count/api/reveal';
const hour = 3_600_000;
const maxAge = 4 * hour;
const timeZone = 'Pacific/Auckland';
const day = new Intl.DateTimeFormat('en-US', { timeZone });
const dateLabel = new Intl.DateTimeFormat('en-GB', {
  timeZone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});
const clock = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' });

function reportDate(start) {
  // The provider groups 06:00 through the following 05:00 under one date.
  return day.format(Number(clock.format(start)) < 6 ? start - 12 * hour : start);
}

function label(start) {
  const h = Number(clock.format(start));
  return `${dateLabel.format(start)} ${h % 12 || 12}:00 ${h < 12 ? 'AM' : 'PM'}`;
}

function readHour(rows, latestEnd, now) {
  if (!Array.isArray(rows)) return;
  const series = counters.map(({ code, name }) => {
    const matches = rows.filter(row => row?.code === code);
    if (matches.length === 1 && matches[0].title === name) return matches[0].periodValues;
  });
  if (!series.every(Array.isArray)) return;

  // Match the provider's local labels against UTC hours, skipping both occurrences
  // of the repeated autumn hour. Never mix different hours or impute missing counts.
  for (let end = latestEnd; now - end <= maxAge; end -= hour) {
    const key = label(end - hour);
    if (key === label(end) || key === label(end - 2 * hour)) continue;
    const counts = series.map(periods => {
      const readings = periods.filter(period => period?.label === key);
      return readings.length === 1 ? readings[0].total : null;
    });
    if (!counts.every(n => Number.isSafeInteger(n) && n >= 0)) continue;
    const sites = counters.map(({ name, lat, lon }, i) => ({ name, count: counts[i], lat, lon }));
    return { asOf: new Date(end).toISOString(), sites };
  }
}

function send(request, response, status, body = {}, ttl = 0) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', ttl > 0 ? 'public, max-age=0, must-revalidate' : 'no-store');
  if (ttl > 0) response.setHeader('Vercel-CDN-Cache-Control', `public, s-maxage=${ttl}`);
  response.end(request.method === 'HEAD' ? undefined : JSON.stringify(body));
}

export default async function aucklandFootfall(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    return send(request, response, 405);
  }
  if (request.url?.includes('?')) return send(request, response, 400);

  try {
    // Allow a quarter hour for the first dashboard refresh after the hour closes.
    const latestEnd = Math.floor((Date.now() - hour / 4) / hour) * hour;
    const date = reportDate(latestEnd - hour);
    const result = await fetch(`${endpoint}?method=day&date=${encodeURIComponent(date)}`, {
      headers: { Accept: 'application/json', 'User-Agent': 'Flow City Guides (https://flowworkshop.vercel.app)' },
      signal: AbortSignal.timeout(5_000),
    });
    if (!result.ok) throw new Error('Counter feed unavailable');
    const rows = await result.json();
    const now = Date.now();
    const snapshot = readHour(rows, latestEnd, now);
    if (!snapshot) throw new Error('No recent common hour');
    const ttl = Math.min(600, Math.floor((Date.parse(snapshot.asOf) + maxAge - now) / 1000));
    return send(request, response, 200, snapshot, ttl);
  } catch {
    response.setHeader('Retry-After', '60');
    return send(request, response, 503);
  }
}
