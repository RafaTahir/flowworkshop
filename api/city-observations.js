import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const stations = require('../src/features/cities/cityStations.json');
const noaa = 'https://aviationweather.gov';
const stationEntries = Object.entries(stations);
const stationIds = new Set(stationEntries.map(([, station]) => station.stationId));
const upstream = `${noaa}/api/data/metar?ids=${[...stationIds].join(',')}&format=json`;
const maxAgeSeconds = 4 * 60 * 60;
const empty = { observations: {} };

function readObservations(rows, now) {
  const latest = new Map();
  for (const row of rows) {
    if (!row || !stationIds.has(row.icaoId) || !Number.isSafeInteger(row.obsTime)) continue;
    const age = now / 1000 - row.obsTime;
    if (age < 0 || age > maxAgeSeconds || !Number.isFinite(row.temp) || row.temp < -100 || row.temp > 65) continue;
    if (!latest.has(row.icaoId) || latest.get(row.icaoId).obsTime < row.obsTime) latest.set(row.icaoId, row);
  }
  let cacheSeconds = 15 * 60;
  const observations = {};
  for (const [city, station] of stationEntries) {
    const row = latest.get(station.stationId);
    if (!row) continue;
    // Cap the snapshot's cache lifetime so a reading cannot age past four hours at the edge.
    cacheSeconds = Math.min(cacheSeconds, Math.floor(row.obsTime + maxAgeSeconds - now / 1000));
    observations[city] = {
      ...station,
      observedAt: new Date(row.obsTime * 1000).toISOString(),
      temperatureC: row.temp,
      stationUrl: `${noaa}/data/metar/?ids=${station.stationId}`,
    };
  }
  return { observations, cacheSeconds };
}

function send(request, response, status, data, cacheSeconds = 0) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', cacheSeconds > 0 ? 'public, max-age=0, must-revalidate' : 'no-store');
  if (cacheSeconds > 0) response.setHeader('Vercel-CDN-Cache-Control', `public, s-maxage=${cacheSeconds}`);
  response.end(request.method === 'HEAD' ? undefined : JSON.stringify(data));
}

export default async function cityObservations(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    return send(request, response, 405, empty);
  }
  if (request.url?.includes('?')) return send(request, response, 400, empty);

  try {
    const result = await fetch(upstream, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Flow City Guides (https://flowworkshop.vercel.app)',
      },
      signal: AbortSignal.timeout(5_000),
    });
    if (!result.ok) throw new Error('NOAA request failed');
    const rows = result.status === 204 ? [] : await result.json();
    if (!Array.isArray(rows)) throw new Error('NOAA response is not a list');
    const { observations, cacheSeconds } = readObservations(rows, Date.now());
    return send(request, response, 200, { observations }, cacheSeconds);
  } catch {
    response.setHeader('Retry-After', '60');
    return send(request, response, 503, empty);
  }
}
