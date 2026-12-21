import assert from 'node:assert/strict';
import test from 'node:test';
import nycEntries from '../api/nyc-entries.js';

const ids = ['622', '119', '17', '333', '235', '120', '625', '620', '327'];
const latest = [{ transit_timestamp: '2026-12-10T23:00:00.000' }];
const rows = (day = '2026-12-10') => ids.map((station_complex_id, i) => ({
  station_complex_id, hours: '24', day: day + 'T00:00:00.000', entries: i + '.0',
}));

async function request(method = 'GET', url = '/api/nyc-entries') {
  const response = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(body) { this.body = body; },
  };
  await nycEntries({ method, url, headers: { cookie: 'private-session' } }, response);
  return { status: response.statusCode, headers: response.headers, data: response.body && JSON.parse(response.body) };
}

function provide(context, ...replies) {
  // Still the evening of December 21 in New York.
  context.mock.method(Date, 'now', () => Date.parse('2026-12-22T02:00:00Z'));
  return context.mock.method(globalThis, 'fetch', async () => {
    const reply = replies.shift();
    if (reply instanceof Error) throw reply;
    return reply instanceof Response ? reply : Response.json(reply);
  });
}

test('the fixed New York batch uses trusted metadata and distinct hours without double-counting transfers', async context => {
  const dataRows = rows();
  dataRows[1].name = 'Untrusted upstream label';
  const fetch = provide(context, latest, dataRows.reverse());
  const { status, headers, data } = await request();
  assert.equal(status, 200);
  assert.equal(headers['Cache-Control'], 'public, max-age=0, must-revalidate');
  assert.equal(headers['Vercel-CDN-Cache-Control'], 'public, s-maxage=21600');
  assert.equal(data.day, '2026-12-10');
  assert.deepEqual(data.sites.map(site => site.count), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(data.sites[1], { name: '1 Av', lat: 40.730953, lon: -73.981628, count: 1 });
  assert.equal(fetch.mock.callCount(), 2);
  const [release, totals] = fetch.mock.calls.map(call => {
    const [address, options] = call.arguments;
    const url = new URL(address);
    assert.equal(url.origin + url.pathname, 'https://data.ny.gov/resource/5wq4-mkjj.json');
    assert.equal(options.headers.cookie, undefined);
    assert.ok(options.signal instanceof AbortSignal);
    return url.searchParams;
  });
  assert.equal(release.get('$where'), "transit_timestamp < '2026-12-21'");
  assert.match(totals.get('$select'), /sum\(ridership\).*count\(distinct transit_timestamp\)/);
  assert.doesNotMatch(totals.get('$select'), /transfers/);
  assert.ok(totals.get('$where').includes(`station_complex_id in ('${ids.join("','")}')`));
  assert.match(totals.get('$where'), /transit_mode='subway'/);
});

test('a missing hour excludes the whole day, keeping all nine locations on the same date', async context => {
  const partial = rows();
  partial[3].hours = '23';
  const fetch = provide(context, latest, [...rows('2026-12-08'), ...partial, ...rows('2026-12-09')]);
  const { data } = await request();
  assert.equal(data.day, '2026-12-09');
  assert.equal(data.sites.length, 9);
  assert.equal(fetch.mock.callCount(), 2);
});

test('at most one wider request can recover prior days within 45 days, without caching the last eligible day', async context => {
  const fetch = provide(context, latest, rows().slice(1), [...rows('2026-11-06'), ...rows('2026-11-05')]);
  const { data, headers } = await request();
  assert.equal(data.day, '2026-11-06');
  assert.equal(headers['Cache-Control'], 'no-store');
  assert.equal(fetch.mock.callCount(), 3);
  const fallback = new URL(fetch.mock.calls[2].arguments[0]).searchParams.get('$where');
  assert.match(fallback, /transit_timestamp >= '2026-11-06' AND transit_timestamp < '2026-12-08'/);
});

test('invalid counts, duplicate rows, foreign dates or stations never fill gaps', async context => {
  const invalid = [null, '', [], true, -1, '-7', '3.14', '9007199254740992'].map(entries => [
    { ...rows()[0], entries }, ...rows().slice(1),
  ]);
  invalid.push([...rows(), rows()[0]], rows('2026-12-11'), rows('2026-11-05'),
    [{ ...rows()[0], station_complex_id: '999' }, ...rows().slice(1)]);
  const fetch = provide(context, ...invalid.flatMap(batch => [latest, batch, []]));
  for (const batch of invalid) {
    const { status, data } = await request();
    assert.equal(status, 503, JSON.stringify(batch[0]));
    assert.deepEqual(data, { day: null, sites: [] });
  }
  assert.equal(fetch.mock.callCount(), 3 * invalid.length);
});

test('outages, stale and malformed releases return a retryable empty snapshot', async context => {
  const replies = [
    new Error('timeout'), new Response(null, { status: 429 }), new Response('invalid JSON'), {}, [],
    ...['2026-12-21', '2026-11-05', '2026-11-31', 'unsafe'].map(day => [{ transit_timestamp: day + 'T23:00:00.000' }]),
  ];
  const fetch = provide(context, ...replies);
  for (let i = 0; i < replies.length; i++) {
    const { status, headers, data } = await request();
    assert.equal(status, 503);
    assert.equal(headers['Cache-Control'], 'no-store');
    assert.equal(headers['Retry-After'], '300');
    assert.deepEqual(data, { day: null, sites: [] });
  }
  assert.equal(fetch.mock.callCount(), replies.length);
});

test('only fixed GET and HEAD requests can reach Open NY', async context => {
  const fetch = provide(context, latest, rows());
  const post = await request('POST');
  assert.equal(post.status, 405);
  assert.equal(post.headers.Allow, 'GET, HEAD');
  assert.equal((await request('GET', '/api/nyc-entries?station=622')).status, 400);
  assert.equal(fetch.mock.callCount(), 0);
  const head = await request('HEAD');
  assert.equal(head.status, 200);
  assert.equal(head.data, undefined);
  assert.equal(head.headers['Vercel-CDN-Cache-Control'], 'public, s-maxage=21600');
});
