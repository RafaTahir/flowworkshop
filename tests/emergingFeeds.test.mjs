import assert from 'node:assert/strict';
import test from 'node:test';
import https from 'node:https';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import { feeds } from '../server/marketFeeds/emerging.js';

const now = Date.parse('2026-12-21T10:00Z');
const signal = AbortSignal.timeout(30000);
const run = (city, options = {}) => feeds[city]({ now, signal, ...options });
const railDay = date => ['KG18: Bukit Bintang', 'KJ10: KLCC', 'KG21: Cochrane', 'KG20: Tun Razak Exchange']
  .map((name, i) => 'A0: All Stations,' + name + ',' + date + ',' + (i + 2));
function railReply(lines) {
  const body = ['origin,destination,date,ridership', ...lines, ''].join('\n');
  return new Response(body, { status: 206, headers: { 'content-range': 'bytes 0-' + (body.length - 1) + '/363033513' } });
}

test('Kuala Lumpur reads only a bounded range, rejects duplicates and ignores origin-specific rows', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://storage.data.gov.my/transportation/rail/rapidrail_2026_daily.csv');
    assert.equal(options.signal, signal);
    assert.ok(Number(options.headers.Range.split('-')[1]) < 1500000);
    const latest = railDay('2026-12-19 00:00:00');
    return railReply([...latest, latest[1], ...railDay('2026-12-18'), 'KG22: Maluri,KG18: Bukit Bintang,2026-12-18,876']);
  });
  const [report] = await run('kuala-lumpur');
  assert.equal(report.kind, 'transit');
  assert.equal(report.period, '18 Dec 2026');
  assert.deepEqual(report.rows.map(r => r.value), [2, 3, 4, 5]);
  assert.equal(report.rows[2].area, 'Cheras');
});

test('Kuala Lumpur rolls back across January and never downloads an entire annual file', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async url => url.includes('2027')
    ? new Response('', { status: 404 }) : railReply(railDay('2026-12-31')));
  const [report] = await run('kuala-lumpur', { now: Date.parse('2026-12-31T17:00Z') });
  assert.equal(report.period, '31 Dec 2026');
  fetch.mock.mockImplementation(async () => new Response('all rows'));
  await assert.rejects(run('kuala-lumpur'), /unavailable/);
  fetch.mock.mockImplementation(async () => railReply([...railDay('2026-12-21'), ...railDay('2026-12-03')]));
  assert.deepEqual(await run('kuala-lumpur'), []);
});

test('Cape Town counts food licence rows only, and dates the register using publisher metadata', async t => {
  const meta = { id: '6a8b3147a6964afa81df67a61f272de4', type: 'CSV', owner: 'cctgis', modified: Date.parse('2025-07-30') };
  const places = [['Waterfront'], ['Century City'], ['Brackenfell']];
  const csv = ['Business_Name,Suburb,Licence_Type', 'A,V & A Waterfront,Food', 'B,Century City,Hawker',
    'C,CENTURY CITY ,Food', '"D, D",Century City,Food', 'E,Brackenfell South,Food'].join('\r\n');
  t.mock.method(globalThis, 'fetch', async url => url.endsWith('/data') ? new Response(csv) : Response.json(meta));
  const [report] = await run('cape-town', { places });
  assert.equal(report.period, 'Register updated 30 Jul 2025');
  assert.deepEqual(report.rows.map(r => [r.area, r.value]), [['Waterfront', 1], ['Century City', 2]]);
  meta.modified = now + 1;
  assert.deepEqual(await run('cape-town', { places }), []);
  meta.modified = Date.parse('2021-10-01');
  assert.deepEqual(await run('cape-town', { places }), []);
});

test('Jakarta displays one complete reporting month with true zero visits and omits other venues', async t => {
  const data = ['DJAKARTA THEATER', 'Monas', 'Kota Tua', 'Jakarta Creative Zone', 'Blok M', 'MPU Kuta Bali']
    .map((lokasi, index) => ({ lokasi, periode_data: '202610', jumlah: String(index) }));
  data.push({ ...data[1], periode_data: '202611' });
  const snapshot = { message: 'success', data, total_file: data.length };
  t.mock.method(https, 'get', (url, options, callback) => {
    assert.equal(new URL(url).hostname, 'ws.jakarta.go.id');
    assert.deepEqual(options.ALPNProtocols, ['http/1.1']);
    assert.equal(options.signal, signal);
    const response = Readable.from([Buffer.from(JSON.stringify(snapshot))]);
    response.statusCode = 200;
    callback(response);
    return new EventEmitter();
  });
  const [report] = await run('jakarta');
  assert.equal(report.period, 'October 2026');
  assert.deepEqual(report.rows.map(r => r.value), [0, 1, 2, 3, 4]);
  snapshot.total_file += 1;
  assert.deepEqual(await run('jakarta'), []);
  data.push(data[0]);
  assert.deepEqual(await run('jakarta'), []);
});

test('Mumbai keeps district transfers and cumulative registration numbers separate from customer spending', async t => {
  const names = ['mumbai district', 'mumbai suburban district', 'thane district'];
  const hoverDataList = names.map((name, i) => ({ name, metric: [{ type: 'TOTAL', count: 7, amount: 1e7 * (i + 1) }] }));
  const hoverData = Object.fromEntries(names.map((n, i) => [n, { registeredCount: 10 + i }]));
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.endsWith('2026/3.json')) return new Response('', { status: 404 });
    assert.ok(url.endsWith('2026/2.json'));
    return Response.json({ success: true, code: 'SUCCESS', data: url.includes('/merchant/') ? { hoverData } : { hoverDataList } });
  });
  const [a, b] = await run('mumbai');
  assert.equal(a.kind, 'payments');
  assert.match(a.title, /transfers/);
  assert.equal(a.period, 'Q2 2026');
  assert.deepEqual(a.rows.map(r => r.value), [1, 2, 3]);
  assert.equal(b.kind, 'competition');
  assert.deepEqual(b.rows.map(r => r.value), [10, 11, 12]);
  assert.ok([...a.rows, ...b.rows].every(r => !r.area && r.name.endsWith(' district')));
  delete hoverData[names[0]];
  assert.equal((await run('mumbai')).length, 1);
  hoverDataList.push(hoverDataList[1]);
  assert.deepEqual(await run('mumbai'), []);
});

test('Dubai reads only fully reported purchase months, with property sales separated from daily spending', async t => {
  const header = 'community,community_slug,month,label,n,median,q1,q3,price,n_sales';
  const values = ['downtown-dubai', 'dubai-marina', 'palm-jumeirah', 'jumeirah-village-circle']
    .map(slug => ['Community', slug, '2026-11', 'Nov', 50, 100, 80, 120, 3300000, 51].join(','));
  t.mock.method(globalThis, 'fetch', async () => new Response([header, ...values].join('\r\n')));
  const [report] = await run('dubai');
  assert.equal(report.period, 'November 2026');
  assert.equal(report.unit, 'AED');
  assert.equal(report.rows[0].value, 3300000);
  assert.match(report.rows[0].detail, /51 registered/);
  values.push(values[0]);
  assert.deepEqual(await run('dubai'), []);
});

test('Manila extracts only site-level non-gaming revenue from a matched quarterly release', async t => {
  const news = 'https://bloomberry.ph/news';
  const paragraph = n => '<p>Non-gaming revenue was P' + n + ' billion.</p>';
  const venue = (name, n) => '<p><strong>Solaire Resort ' + name + '</strong></p>' + paragraph(n);
  let html = '3Q2026 HIGHLIGHTS' + paragraph(8) + venue('Entertainment City (SEC)', 2.3) +
    venue('Quezon City (SQC)', 1.3);
  t.mock.method(globalThis, 'fetch', async url => new Response(url === news
    ? '<a href="' + news + '/bloomberry-3q2026-results">' : html));
  const [report] = await run('manila');
  assert.equal(report.period, 'Q3 2026');
  assert.deepEqual(report.rows.map(r => r.value), [2.3, 1.3]);
  html = html.replace('Solaire Resort Quezon City', 'Other site');
  assert.deepEqual(await run('manila'), []);
});
