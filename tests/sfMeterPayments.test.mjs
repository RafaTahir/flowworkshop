import assert from 'node:assert/strict';
import test from 'node:test';
import sfMeterPayments from '../api/sf-meter-payments.js';
import { createRequire } from 'node:module';

const us = createRequire(import.meta.url)('../src/features/cities/localMarkets/us.json');
const places = us['san-francisco'].places;
const blocks = ['VALENCIA ST 600', 'CHESTNUT ST 2100', 'CLEMENT ST 500', 'COLUMBUS AVE 500',
  'FILLMORE ST 2200', 'CASTRO ST 400', 'UNION ST 1900', 'HAYES ST 400', 'GRANT AVE 800'];
// Still Monday night in San Francisco.
const now = Date.parse('2026-12-22T06:00:00Z');
const readings = day => blocks.map((street_block, i) => ({
  day: day + 'T00:00:00.000', street_block, starts: String(i + 1), amount: i + '.75',
}));

async function request(method = 'GET', url = '/api/sf-meter-payments') {
  const res = { headers: {}, setHeader(k, value) { this.headers[k] = value; }, end(body) { this.body = body; } };
  await sfMeterPayments({ method, url }, res);
  return { status: res.statusCode, headers: res.headers, data: res.body && JSON.parse(res.body) };
}

function provide(context, rows) {
  context.mock.method(Date, 'now', () => now);
  return context.mock.method(globalThis, 'fetch', async () => Response.json(rows));
}

test('only recent paid new sessions within one completed San Francisco day are compared', async context => {
  const fetch = provide(context, [
    ...readings('2026-12-17'), ...readings('2026-12-21'), ...readings('2026-12-20'), // in progress and Sunday
    ...readings('2026-12-19').slice(0, 8), ...readings('2026-12-18').reverse(),
  ]);
  const { status, headers, data } = await request();
  assert.equal(status, 200);
  assert.equal(headers['Vercel-CDN-Cache-Control'], 'public, s-maxage=21600');
  assert.equal(data.day, '2026-12-18');
  assert.deepEqual(data.sites, places.map(([, lat, lon, scope], i) => ({
    name: scope.split(' · ')[0], lat, lon, count: i + 1, amount: i + .75,
  })));
  assert.equal(fetch.mock.callCount(), 1);
  const [url, options] = fetch.mock.calls[0].arguments;
  const source = new URL(url);
  assert.equal(source.origin + source.pathname, 'https://data.sf.gov/resource/imvp-dq3v.json');
  const where = source.searchParams.get('$where');
  assert.match(where, /session_start_dt < '2026-12-21'/);
  assert.match(where, /meter_event_type = 'NS' AND gross_paid_amt > 0/);
  for (const block of blocks) assert.ok(where.includes("'" + block + "'"));
  assert.match(source.searchParams.get('$select'), /count\(\*\).*sum\(gross_paid_amt\)/);
  assert.equal(source.searchParams.get('$group'), 'date_trunc_ymd(session_start_dt), street_block');
  assert.ok(options.signal instanceof AbortSignal);
});

test('duplicate, malformed, zero and unknown blocks are absent, with no cross-date backfill', async context => {
  const rows = readings('2026-12-18');
  provide(context, [
    ...rows.slice(0, 3), rows[2], { ...rows[3], amount: null }, { ...rows[4], starts: '3.5' },
    { ...rows[5], amount: '0' }, { ...rows[6], starts: '0' }, { ...rows[7], amount: '3.333' },
    { ...rows[8], street_block: 'OTHER ST 1' }, { ...rows[8], starts: [1] }, readings('2026-12-17')[8], null,
  ]);
  const { data, status } = await request();
  assert.equal(status, 200);
  assert.equal(data.day, '2026-12-18');
  assert.deepEqual(data.sites.map(s => s.name), ['600 block, Valencia Street', '2100 block, Chestnut Street']);
});

test('a delayed feed falls back to a bounded older window without caching the last eligible day', async context => {
  const fetch = provide(context, readings('2026-11-06'));
  const { status, data, headers } = await request();
  assert.equal(fetch.mock.callCount(), 2);
  assert.equal(status, 200);
  assert.equal(data.day, '2026-11-06');
  assert.equal(headers['Cache-Control'], 'no-store');
});

test('rejects query parameters and writes before requesting the feed and respects HEAD', async context => {
  const fetch = provide(context, readings('2026-12-18'));
  assert.equal((await request('GET', '/api/sf-meter-payments?location=123')).status, 400);
  const post = await request('POST');
  assert.equal(post.status, 405);
  assert.equal(post.headers.Allow, 'GET, HEAD');
  assert.equal(fetch.mock.callCount(), 0);
  const head = await request('HEAD');
  assert.equal(head.status, 200);
  assert.equal(head.data, undefined);
});

test('stale, empty or unavailable feeds return an uncached 503', async context => {
  const replies = [
    () => { throw new Error('Network failure'); }, () => new Response(null, { status: 429 }),
    () => Response.json({ error: true }), () => Response.json([]), () => Response.json(readings('2026-11-05')),
  ];
  context.mock.method(Date, 'now', () => now);
  let reply;
  context.mock.method(globalThis, 'fetch', async () => reply());
  for (reply of replies) {
    const { status, data, headers } = await request();
    assert.equal(status, 503);
    assert.deepEqual(data, { day: null, sites: [] });
    assert.equal(headers['Cache-Control'], 'no-store');
    assert.equal(headers['Vercel-CDN-Cache-Control'], undefined);
    assert.equal(headers['Retry-After'], '300');
  }
});
