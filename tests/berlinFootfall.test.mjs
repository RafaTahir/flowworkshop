import assert from 'node:assert/strict';
import test from 'node:test';
import handler from '../api/berlin-footfall.js';

const ids = [9000009135, 9000008993, 9000001833];
const header = 'segment_id,date_local,uptime,ped_lft,ped_rgt,ped_total,bike_lft';
const day = '2026-12-20';
const line = (id, date = day, value = 14, uptime = 0.99) => `${id},${date} 12:00,${uptime},6,8,${value},11`;
const csv = (...lines) => new Response([header, ...lines].join('\r\n'));
function mock(context, source, now = '2026-12-21T07:15:00Z') {
  context.mock.method(Date, 'now', () => Date.parse(now));
  return context.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(options.signal instanceof AbortSignal);
    const id = Number(url.match(/_(\d+)\.csv\.gz$/)?.[1]);
    assert.ok(ids.includes(id));
    return source(id);
  });
}

async function request(method = 'GET', url = '/api/berlin-footfall') {
  const response = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(body) { this.data = body && JSON.parse(body); },
  };
  await handler({ method, url }, response);
  return response;
}

test('reports the latest common midday interval, preserving zeros and ignoring an unrelated site', async context => {
  const upstream = mock(context, id => csv(
    line(300), line(id, day, ids.indexOf(id)), line(id, '2026-12-21'), line(id, '2026-12-19'),
  ));
  const result = await request();
  assert.equal(result.statusCode, 200);
  assert.equal(result.data.asOf, '2026-12-20T12:00:00.000Z');
  assert.deepEqual(result.data.sites.map(s => s.count), [0, 1, 2]);
  assert.deepEqual(result.data.sites.map(s => s.name), ['Lützowstraße · Tiergarten', 'Karl-Kunger-Straße · Alt-Treptow', 'Nipkowstraße · Adlershof']);
  assert.equal(upstream.mock.callCount(), 3);
  assert.equal(result.headers['Vercel-CDN-Cache-Control'], 'public, s-maxage=3600, stale-while-revalidate=21600');
});

test('uses local noon across DST and never combines readings from different days', async context => {
  mock(context, id => csv(line(id, '2026-10-24', 13), line(id, '2026-10-25', 4, id === ids[0] ? 0.5 : 1)),
    '2026-10-25T13:00:00Z');
  const result = await request();
  assert.equal(result.data.asOf, '2026-10-24T11:00:00.000Z');
  assert.deepEqual(result.data.sites.map(s => s.count), [13, 13, 13]);
});

test('limits the cache to the remaining freshness window', async context => {
  mock(context, id => csv(line(id)), '2026-12-23T11:59:00Z');
  assert.equal((await request()).headers['Vercel-CDN-Cache-Control'], 'public, s-maxage=60');
});

test('rejects expired data, schema changes, ambiguous or incomplete readings and network errors', async context => {
  for (const source of [
    id => csv(line(id, '2026-12-17')), id => csv(line(id), line(id)),
    id => csv(line(id).replace('12:00', '04:00')),
    id => csv(line(id, day, 3, 0.89)), id => csv(line(id, day, -1)),
    id => csv(line(id, day, '')), id => csv(line(id, day, '4.2')),
    id => new Response('new format\n' + line(id)), () => new Response(null, { status: 429 }),
    () => { throw new Error('offline'); },
  ]) {
    const fetch = mock(context, source);
    const result = await request();
    assert.equal(result.statusCode, 503);
    assert.equal(result.headers['Cache-Control'], 'no-store');
    assert.deepEqual(result.data, {});
    fetch.mock.restore();
  }
});

test('only GET or HEAD with no custom parameters can request the fixed archives', async context => {
  const upstream = mock(context, id => csv(line(id)));
  assert.equal((await request('POST')).statusCode, 405);
  assert.equal((await request('GET', '/api/berlin-footfall?date=other')).statusCode, 400);
  assert.equal(upstream.mock.callCount(), 0);
  const head = await request('HEAD');
  assert.equal(head.statusCode, 200);
  assert.equal(head.data, undefined);
});
