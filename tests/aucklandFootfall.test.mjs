import assert from 'node:assert/strict';
import test from 'node:test';
import handler from '../api/auckland-footfall.js';

const local = 'Monday, 21 December 2026';
const latest = `${local} 8:00 PM`;
const rows = (label = latest) => [
  { code: 'CL5', title: '210 Queen Street', periodValues: [{ label, total: 664 }] },
  { code: 'CL14', title: '107 Quay Street', periodValues: [{ label, total: 550 }] },
  { code: 'CL19', title: '150 K Road', periodValues: [{ label, total: 0 }] },
];

function mock(context, data, at = '2026-12-21T08:17:00Z') {
  context.mock.method(Date, 'now', () => Date.parse(at));
  return context.mock.method(globalThis, 'fetch', async () => Response.json(data));
}

async function request(method = 'GET', url = '/api/auckland-footfall') {
  const response = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(body) { this.data = body && JSON.parse(body); },
  };
  await handler({ method, url }, response);
  return response;
}

test('reports one common completed hour, preserving zero counts and excluding unrelated cameras', async context => {
  const data = rows();
  data.push({ code: 'other', title: 'Other', periodValues: [{ label: latest, total: 42 }] });
  data.forEach(row => row.periodValues.unshift({ label: `${local} 9:00 PM`, total: 12 }));
  const upstream = mock(context, data);
  const reply = await request();
  assert.equal(reply.statusCode, 200);
  assert.deepEqual(reply.data, {
    asOf: '2026-12-21T08:00:00.000Z',
    sites: [
      { name: '150 K Road', count: 0, lat: -36.857973, lon: 174.760382 },
      { name: '210 Queen Street', count: 664, lat: -36.848899, lon: 174.76541 },
      { name: '107 Quay Street', count: 550, lat: -36.843015, lon: 174.766494 },
    ],
  });
  assert.equal(reply.headers['Vercel-CDN-Cache-Control'], 'public, s-maxage=600');
  assert.equal(upstream.mock.callCount(), 1);
  const [url, options] = upstream.mock.calls[0].arguments;
  assert.equal(url, 'https://heartofthecity.co.nz/pedestrian-count/api/reveal?method=day&date=12%2F21%2F2026');
  assert.ok(options.signal instanceof AbortSignal);
});

test('uses the previous reporting date overnight and honours the winter offset', async context => {
  const upstream = mock(context, rows('Wednesday, 1 July 2026 5:00 AM'), '2026-06-30T18:50:00Z');
  const reply = await request();
  assert.equal(reply.data.asOf, '2026-06-30T18:00:00.000Z');
  assert.equal(new URL(upstream.mock.calls[0].arguments[0]).searchParams.get('date'), '6/30/2026');
});

test('excludes the provisional hour during the reporting delay', async context => {
  const data = rows();
  data.forEach(row => row.periodValues.push({ label: `${local} 7:00 PM`, total: 10 }));
  mock(context, data, '2026-12-21T08:10:00Z');
  const reply = await request();
  assert.equal(reply.data.asOf, '2026-12-21T07:00:00.000Z');
  assert.deepEqual(reply.data.sites.map(site => site.count), [10, 10, 10]);
});

test('allows only a common hour and never caches readings past four hours', async context => {
  const data = rows(`${local} 5:00 PM`);
  data[0].periodValues.push({ label: latest, total: 123 });
  mock(context, data, '2026-12-21T08:59:00Z');
  const reply = await request();
  assert.equal(reply.data.asOf, '2026-12-21T05:00:00.000Z');
  assert.equal(reply.headers['Vercel-CDN-Cache-Control'], 'public, s-maxage=60');
});

test('rejects ambiguous timestamps when the clocks turn back', async context => {
  mock(context, rows('Sunday, 5 April 2026 2:00 AM'), '2026-04-04T15:25:00Z');
  assert.equal((await request()).statusCode, 503);
});

test('malformed, stale, conflicting, missing and unavailable counts fail closed', async context => {
  const valid = rows();
  const invalid = [
    {}, [], rows(`${local} 4:00 PM`), rows(`${local} 9:00 PM`), valid.slice(1),
    [...valid, valid[0]], [{ ...valid[0], title: 'Different street' }, ...valid.slice(1)],
    ...[null, '1', -1, 0.5].map(total =>
      [{ ...valid[0], periodValues: [{ label: latest, total }] }, ...valid.slice(1)]),
    [{ ...valid[0], periodValues: [...valid[0].periodValues, ...valid[0].periodValues] }, ...valid.slice(1)],
    [rows(`${local} 7:00 PM`)[0], ...valid.slice(1)],
  ];
  context.mock.method(Date, 'now', () => Date.parse('2026-12-21T08:17:00Z'));
  for (const source of [
    ...invalid.map(data => () => Response.json(data)),
    () => new Response(null, { status: 429 }), () => new Response('bad data'),
    () => { throw new Error('offline'); },
  ]) {
    const upstream = context.mock.method(globalThis, 'fetch', source);
    const reply = await request();
    assert.equal(reply.statusCode, 503);
    assert.equal(reply.headers['Cache-Control'], 'no-store');
    assert.equal(reply.headers['Vercel-CDN-Cache-Control'], undefined);
    assert.deepEqual(reply.data, {});
    upstream.mock.restore();
  }
});

test('only GET and HEAD without user parameters can reach the counter service', async context => {
  const upstream = mock(context, rows());
  const denied = await request('POST');
  assert.equal(denied.statusCode, 405);
  assert.equal(denied.headers.Allow, 'GET, HEAD');
  assert.equal((await request('GET', '/api/auckland-footfall?date=other')).statusCode, 400);
  assert.equal(upstream.mock.callCount(), 0);
  const head = await request('HEAD');
  assert.equal(head.statusCode, 200);
  assert.equal(head.data, undefined);
});

test('additional verified channels reuse one response, without shifting missing hours or publishing provisional numbers', async context => {
  const data = rows();
  const extra = (code, title, observations) => data.push({ code, title, periodValues: observations });
  const sample = (hour, total) => ({ label: local + ' ' + hour + ':00 PM', total });
  extra('CL3', '45 Queen Street', [sample(3, 91), sample(4, 0), sample(6, 50), sample(7, 27),
    sample(7, 28), sample(8, 130), sample(9, 9999)]);
  extra('L1NS', '171 Queen St (NS)', [sample(8, 468)]);
  extra('CL23', 'Changed location', [sample(8, 650)]);
  extra('CL6', '183 K Road', [sample(8, 80)]);
  extra('CL6', '183 K Road', [sample(8, 80)]);
  extra('CL20', '19 Shortland Street', [sample(8, -1), sample(7, '80')]);
  extra('L7', 'Commercial Bay H&M', [sample(8, 300)]);
  extra('L3S', '61 Albert St (S)', [sample(8, 120)]);
  extra('not-verified', 'Other', [sample(8, 10)]);
  const upstream = mock(context, data);
  const reply = await request();
  assert.equal(upstream.mock.callCount(), 1);
  assert.equal(reply.statusCode, 200);
  const { channels, starts } = reply.data.network;
  assert.equal(channels.length, 30);
  assert.equal(new Set(channels.map(c => c.code)).size, 30);
  assert.equal(starts.length, 6);
  assert.equal(starts.at(-1), '2026-12-21T07:00:00.000Z');
  const byCode = code => channels.find(c => c.code === code);
  assert.deepEqual(byCode('CL3').counts, [91, 0, null, 50, null, 130]);
  assert.deepEqual(byCode('CL3').point, [-36.845001, 174.766266]);
  assert.equal(byCode('L1NS').point, undefined);
  assert.equal(byCode('L1NS').counts.at(-1), 468);
  for (const code of ['CL23', 'CL6', 'CL20']) assert.ok(byCode(code).counts.every(n => n === null));
  for (const code of ['L7','L3S','not-verified']) assert.equal(byCode(code), undefined);
  for (const site of reply.data.sites) assert.equal(channels.find(c => c.name === site.name).counts.at(-1), site.count);
});

test('the window starts at the reporting boundary and skips readings on the wrong calendar day', async context => {
  const data = rows('Monday, 21 December 2026 6:00 AM');
  data.push({code: 'CL3', title: '45 Queen Street', periodValues: [
    { label: 'Monday, 21 December 2026 5:00 AM', total: 77 },
    { label: 'Monday, 21 December 2026 6:00 AM', total: 80 },
  ]});
  mock(context, data, '2026-12-20T18:28:00Z');
  const { data: { network } } = await request();
  assert.deepEqual(network.starts, ['2026-12-20T17:00:00.000Z']);
  assert.deepEqual(network.channels.find(c => c.code === 'CL3').counts, [80]);
});

test('overnight hours use their actual date even if a source row has the previous date', async context => {
  const data = rows('Tuesday, 22 December 2026 1:00 AM');
  data.push({code:'CL3',title:'45 Queen Street', periodValues: [
    { label: 'Monday, 21 December 2026 11:00 PM', total: 5 },
    { label: 'Monday, 21 December 2026 1:00 AM', total: 700 },
  ]});
  mock(context, data, '2026-12-21T13:20:00Z');
  const { data: { network } } = await request();
  assert.deepEqual(network.channels.find(c => c.code === 'CL3').counts, [null, null, null, 5, null, null]);
});

test('the comparison window stops before the repeated autumn hour', async context => {
  const data = rows('Sunday, 5 April 2026 3:00 AM');
  data.push({ code: 'CL3', title: '45 Queen Street', periodValues: [
    { label: 'Sunday, 5 April 2026 2:00 AM', total: 300 },
    { label: 'Sunday, 5 April 2026 3:00 AM', total: 41 },
  ] });
  mock(context, data, '2026-04-04T16:27:00Z');
  const { data: { network } } = await request();
  assert.deepEqual(network.starts, ['2026-04-04T15:00:00.000Z']);
  assert.deepEqual(network.channels.find(c => c.code === 'CL3').counts, [41]);
});
