import assert from 'node:assert/strict';
import test from 'node:test';
import handler from '../api/berlin-footfall.js';
import { comparison, dayView, sites, areas, dateLabel, dayLabel } from '../src/features/cities/localMarkets/berlinTraffic.ts';
import { reviewIds } from '../scripts/build-berlin-counters.mjs';

const ids = [9000009135, 9000008993, 9000001833];
const header = 'segment_id,date_local,uptime,ped_lft,ped_rgt,ped_total,bike_lft';
const day = '2026-12-20';
const line = (id, date = day, value = 14, uptime = 0.99) => `${id},${date} 12:00,${uptime},6,8,${value},11`;
const csv = (...lines) => new Response([header, ...lines].join('\r\n'));
function mock(context, source, now = '2026-12-21T07:15:00Z') {
  context.mock.method(Date, 'now', () => Date.parse(now));
  return context.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(options.signal instanceof AbortSignal);
    if (!url.includes('/segments/')) return new Response(null, { status: 503 });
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
  assert.deepEqual(result.data.sites.map(s => s.name), ['Lützowstraße · Tiergarten', 'Karl-Kunger-Straße · Alt-Treptow', 'Adlershof · Segment 1833']);
  assert.equal(upstream.mock.callCount(), 4);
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

function archives(context, source, now = '2026-12-21T07:15:00Z') {
  context.mock.method(Date, 'now', () => Date.parse(now));
  return context.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(options.signal instanceof AbortSignal);
    const month = url.match(/^https:\/\/berlin-zaehlt\.de\/csv\/bzm_telraam_(\d{4}_\d\d)\.csv\.gz$/)?.[1];
    assert.ok(month);
    return source(month);
  });
}

test('limits the Berlin catalogue to reviewed neighbourhoods and segment starts', () => {
  assert.equal(sites.length, 34);
  assert.equal(new Set(sites.map(s => s.id)).size, 34);
  assert.equal(new Set(sites.map(s => s.district)).size, 9);
  assert.equal(new Set(sites.map(s => s.area)).size, 21);
  assert.equal(areas.length, 97);
  assert.ok(sites.every(s => areas.some(a => a.code === s.area && a.path.startsWith('M'))));
  assert.ok(sites.every(s => s.point[0] > 52.3 && s.point[0] < 52.7 && s.point[1] > 13 && s.point[1] < 13.8 &&
    s.xy[0] >= 35 && s.xy[0] <= 215 && s.xy[1] >= 30 && s.xy[1] <= 230));
  const adlershof = sites.find(s => s.id === ids[2]);
  assert.equal(adlershof.name, 'Adlershof');
  assert.match(adlershof.description, /uncertain/);
  assert.deepEqual([...reviewIds([header, line(1), line(1, '2026-12-28'), line(2, '2026-12-20', 3, .89),
    line(3, '2026-12-29'), line(4, '2026-12-01', 0, .9)].join('\n'))], [1, 4]);
  assert.throws(() => reviewIds([header, line(1), line(1)].join('\n')));
});

test('a single monthly archive supplies seven days and 34 segments, including genuine zeros, gaps and separate reference dates', async context => {
  const previous = '2026-12-19';
  const upstream = archives(context, () => csv(
    ...ids.map(id => line(id, previous, 4)), ...sites.map((s, i) => line(s.id, day, i, i === 0 ? .9 : 1)),
    line(ids[1]), line(sites[2].id, previous, '3.1'), line(sites[3].id, previous, '2', '.899'),
    line(sites[4].id, previous, ''), line(sites[5].id, previous, 1, '1.1'),
    line(12345, day, 12345), ...ids.map(id => line(id, '2026-12-21', 999)),
  ));
  const result = await request();
  assert.equal(upstream.mock.callCount(), 1);
  assert.equal(result.statusCode, 200);
  const { asOf, network, sites: summary } = result.data;
  assert.equal(asOf, '2026-12-19T12:00:00.000Z');
  assert.deepEqual(summary.map(s => s.count), [4, 4, 4]);
  assert.equal(network.asOf, '2026-12-20T12:00:00.000Z');
  assert.equal(network.starts.length, 7);
  assert.equal(network.channels.length, 34);
  assert.deepEqual(network.channels[0].counts, [null, null, null, null, null, null, 0]);
  assert.ok(network.channels.slice(2, 6).every(c => c.counts[5] === null));
  assert.equal(network.channels.find(c => c.id === ids[1]).counts[6], null);
  assert.ok(!JSON.stringify(network).includes('12345'));
  const model = comparison(result.data);
  assert.equal(model.limited, false);
  const current = dayView(model, ids.slice(0, 2), null);
  assert.equal(current.available, 33);
  assert.equal(current.pair[1].counts[6], null);
  assert.equal(current.groups.length, 9);
  assert.deepEqual(current.pair.map(s => s.id), ids.slice(0, 2));
  assert.equal(current.latest, true);
  const earlier = dayView(model, ids.slice(0, 2), network.starts[5]);
  assert.equal(earlier.index, 5);
  assert.equal(earlier.latest, false);
  assert.deepEqual(earlier.pair.map(s => s.counts[5]), [4, 4]);
  const selected = dayView(model, [], null);
  assert.equal(new Set(selected.pair).size, 2);
  assert.ok(selected.pair.every(s => s.counts[6] !== null));
});

test('unavailable reference counters do not hide other active sites or substitute unrelated streets', async context => {
  const upstream = archives(context, () => csv(line(sites[0].id, day, 0), line(sites.at(-1).id)));
  const result = await request();
  assert.equal(result.statusCode, 200);
  assert.equal(upstream.mock.callCount(), 1);
  assert.deepEqual(result.data.sites, []);
  const model = comparison(result.data);
  assert.deepEqual(dayView(model, [], null).pair.map(s => s.counts[6]), [0, 14]);
  const bad = structuredClone(result.data);
  bad.network.channels[0].counts[6] = null;
  assert.equal(comparison(bad), null);
  bad.network = { starts: ['oops'] };
  assert.equal(comparison(bad), null);
});

test('joins only the matching month at year rollover and preserves missing days', async context => {
  const upstream = archives(context, month => month === '2026_12' ?
    csv(...ids.map(id => line(id, '2026-12-31', 123)), line(ids[0], '2027-01-01', 912)) :
    csv(...ids.map(id => line(id, '2027-01-01', 27)), line(ids[0], '2026-12-31', 9)), '2027-01-01T12:15:00Z');
  const result = await request();
  assert.equal(upstream.mock.callCount(), 2);
  const model = comparison(result.data);
  assert.deepEqual(model.channels.find(s => s.id === ids[0]).counts, [null, null, null, null, null, 123, 27]);
  assert.equal(dateLabel(model.starts[5]), '31 Dec 2026');
  assert.equal(dateLabel(model.starts[6]), '1 Jan 2027');
  assert.equal(dayLabel(model.starts[6]).weekday, 'Fri');
});

test('preserves seven local noons through both DST changes', async context => {
  for (const [day, now, gap] of [['2026-03-29', '2026-03-29T11:01:00Z', 23],
    ['2026-10-25', '2026-10-25T12:01:00Z', 25]]) {
    const upstream = archives(context, () => csv(...ids.map(id => line(id, day))), now);
    const model = comparison((await request()).data);
    assert.equal(model.starts.length, 7);
    assert.equal((Date.parse(model.starts[6]) - Date.parse(model.starts[5])) / 3600000, gap);
    upstream.mock.restore();
  }
});

test('keeps reference data on a network schema failure and rejects unverifiable reference coordinates', async context => {
  archives(context, () => csv(...ids.map(id => line(id))));
  const { data } = await request();
  assert.equal(comparison(data).limited, false);
  for (const breakIt of [
    n => n.channels.pop(), n => { n.channels[1].id = n.channels[0].id; },
    n => { n.channels[1].id = 4; }, n => { n.channels[1].counts[0] = -1; },
    n => { n.channels[1].counts[0] = '6'; }, n => { n.channels[1].counts = [0]; },
    n => { n.starts[3] = n.starts[4]; }, n => { n.starts[3] = '2026-12-17T10:00:00.000Z'; },
    n => { n.starts[0] = null; }, n => { n.asOf = '2027-01-20T12:00:00.000Z'; },
    n => { n.channels.find(s => s.id === ids[0]).counts[6] = 57; },
  ]) {
    const broken = structuredClone(data);
    breakIt(broken.network);
    const limited = comparison(broken);
    assert.equal(limited.limited, true);
    assert.equal(limited.channels.length, 3);
    assert.deepEqual(limited.starts, ['2026-12-20T11:00:00.000Z']);
  }
  data.sites[0].lat = 0;
  assert.equal(comparison(data), null);
});
