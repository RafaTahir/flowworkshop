// Hourly counts and camera locations adapted from Heart of the City (CC BY 4.0).
// https://www.hotcity.co.nz/node/445 · https://creativecommons.org/licenses/by/4.0/
import { counters } from '../server/marketFeeds/aucklandCounters.js';

const anchors = ['CL19', 'CL5', 'CL14'].map(code => counters.findIndex(counter => counter.code === code));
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

function reading(periods, key) {
  if (!Array.isArray(periods)) return null;
  const matches = periods.filter(item => item?.label === key);
  const count = matches[0]?.total;
  return matches.length === 1 && Number.isSafeInteger(count) && count >= 0 ? count : null;
}

// Missing or repeated hours do not shift neighbouring readings. During the
// autumn clock change neither occurrence of the ambiguous local hour is usable.
function hourKey(end) {
  const key = label(end - hour);
  return key === label(end) || key === label(end - 2 * hour) ? null : key;
}

function readHour(rows, latestEnd, now) {
  if (!Array.isArray(rows)) return;
  const series = counters.map(({ name, code }) => {
    const matches = rows.filter(row => row?.code === code);
    if (matches.length === 1 && matches[0].title === name) return matches[0].periodValues;
  });
  const dayKey = reportDate(latestEnd - hour);
  for (let end = latestEnd; now - end <= maxAge && dayKey === reportDate(end - hour); end -= hour) {
    const key = hourKey(end);
    if (!key) continue;
    const counts = anchors.map(i => reading(series[i], key));
    if (counts.includes(null)) continue;

    const sites = anchors.map((i, index) => {
      const { name, lat, lon } = counters[i];
      return { name, lat, lon, count: counts[index] };
    });
    const snapshot = { asOf: new Date(end).toISOString(), sites };
    // Reuse the single upstream response. Do not pad a new 06:00 reporting
    // day with another day's counts, or include the unfinished current hour.
    const periods = [];
    for (let t = end; periods.length < 6 && dayKey === reportDate(t - hour); t -= hour) {
      const earlier = hourKey(t);
      if (!earlier) break;
      periods.unshift({ start: new Date(t - hour).toISOString(), key: earlier });
    }
    const channels = counters.map(({ code, name, lat, lon }, i) => ({
      code, name, ...(lat == null ? {} : { point: [lat, lon] }),
      counts: periods.map(p => reading(series[i], p.key)),
    }));
    if (channels.some((row, i) => !anchors.includes(i) && row.counts.some(n => n !== null))) {
      snapshot.network = { starts: periods.map(p => p.start), channels };
    }
    return snapshot;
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
