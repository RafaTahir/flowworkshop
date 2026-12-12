import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import cityObservations from '../api/city-observations.js';
import { releasedCities } from '../src/data/cityReleases.ts';

const stations = JSON.parse(await readFile(new URL('../src/features/cities/cityStations.json', import.meta.url), 'utf8'));
const now = Date.parse('2026-12-12T05:00:00Z');
const seconds = now / 1_000;
const metar = (icaoId, temp, ago = 600) => ({ icaoId, obsTime: seconds - ago, temp });

async function request(method = 'GET', url = '/api/city-observations') {
  const response = { headers: {}, setHeader(name, value) { this.headers[name] = value; }, end(body) { this.body = body; } };
  await cityObservations({ method, url }, response);
  return { status: response.statusCode, headers: response.headers, data: response.body && JSON.parse(response.body) };
}

function provide(context, rows) {
  context.mock.method(Date, 'now', () => now);
  return context.mock.method(globalThis, 'fetch', async () => Response.json(rows));
}

test('the fixed batch covers all 24 published cities and returns only trusted station metadata', async context => {
  assert.deepEqual(Object.keys(stations).sort(), releasedCities.map(city => city.id).sort());
  const ids = Object.values(stations).map(station => station.stationId);
  assert.equal(new Set(ids).size, 24);
  ids.forEach(id => assert.match(id, /^[A-Z]{4}$/));
  const fetch = provide(context, [
    ...ids.map(id => metar(id, 17)),
    { ...metar('KLGA', 0, 150), name: 'Ignore an upstream display name', stationUrl: 'https://example.invalid/' },
    metar('KLGA', 12, 500),
    metar('VABB', -2.5, 120),
    metar('ZZZZ', 20),
  ]);
  const { status, headers, data } = await request();
  assert.equal(status, 200);
  assert.equal(headers['Cache-Control'], 'public, max-age=0, must-revalidate');
  assert.equal(headers['Vercel-CDN-Cache-Control'], 'public, s-maxage=900');
  assert.equal(fetch.mock.callCount(), 1);
  const [address, options] = fetch.mock.calls[0].arguments;
  const url = new URL(address);
  assert.equal(url.origin + url.pathname, 'https://aviationweather.gov/api/data/metar');
  assert.deepEqual(url.searchParams.get('ids').split(','), ids);
  assert.equal(url.searchParams.get('format'), 'json');
  assert.match(options.headers['User-Agent'], /Flow City Guides/);
  assert.ok(options.signal instanceof AbortSignal);
  assert.equal(Object.keys(data.observations).length, 24);
  assert.deepEqual(data.observations['new-york'], {
    stationId: 'KLGA', stationName: 'LaGuardia Airport',
    stationUrl: 'https://aviationweather.gov/data/metar/?ids=KLGA',
    observedAt: '2026-12-12T04:57:30.000Z', temperatureC: 0,
  });
  assert.equal(data.observations.mumbai.temperatureC, -2.5);
});

test('missing, invalid, future and stale readings are omitted; the edge cache cannot carry a reading beyond four hours', async context => {
  provide(context, [
    metar('KLGA', 5, 4 * 3600 + 1),
    metar('VABB', null),
    metar('YSSY', 100),
    metar('EGLL', 4, -1),
    metar('NZAA', '8'),
    { icaoId: 'ZSSS', reportTime: '2026-12-12T04:55:00.000Z', temp: 8 },
    metar('RKSS', 9, 4 * 3600 - 60),
  ]);
  const { status, headers, data } = await request();
  assert.equal(status, 200);
  assert.deepEqual(Object.keys(data.observations), ['seoul']);
  assert.equal(headers['Vercel-CDN-Cache-Control'], 'public, s-maxage=60');
});

test('an empty NOAA reply remains a successful empty snapshot', async context => {
  const fetch = context.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  const { status, headers, data } = await request();
  assert.equal(status, 200);
  assert.deepEqual(data, { observations: {} });
  assert.equal(headers['Vercel-CDN-Cache-Control'], 'public, s-maxage=900');
  assert.equal(fetch.mock.callCount(), 1);
});

test('a provider outage or malformed reply returns an empty uncached response', async context => {
  const sources = [
    () => { throw new Error('fetch failed'); },
    () => new Response(null, { status: 429 }),
    () => new Response('stalled', { status: 200 }),
    () => Response.json({ upstreamError: true }),
  ];
  const fetch = context.mock.method(globalThis, 'fetch', async () => sources.shift()());
  for (let index = 0; index < 4; index++) {
    const { status, headers, data } = await request();
    assert.equal(status, 503);
    assert.equal(headers['Cache-Control'], 'no-store');
    assert.equal(headers['Vercel-CDN-Cache-Control'], undefined);
    assert.equal(headers['Retry-After'], '60');
    assert.deepEqual(data, { observations: {} });
  }
  assert.equal(fetch.mock.callCount(), 4);
});

test('unsupported methods and station queries never reach NOAA', async context => {
  const fetch = provide(context, []);
  const method = await request('POST');
  assert.equal(method.status, 405);
  assert.equal(method.headers.Allow, 'GET, HEAD');
  const query = await request('GET', '/api/city-observations?ids=KRDU');
  assert.equal(query.status, 400);
  assert.equal(fetch.mock.callCount(), 0);
  const head = await request('HEAD');
  assert.equal(head.status, 200);
  assert.equal(head.data, undefined);
  assert.equal(head.headers['Vercel-CDN-Cache-Control'], 'public, s-maxage=900');
});
