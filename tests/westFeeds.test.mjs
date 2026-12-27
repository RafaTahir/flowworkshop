import assert from 'node:assert/strict';
import test from 'node:test';
import { strToU8, zipSync } from 'fflate';
import { feeds } from '../server/marketFeeds/west.js';
import { markets } from '../server/marketFeeds/cityFeed.js';
import { validMetric } from '../api/market-activity.js';
import { readFileSync } from 'node:fs';

const bridges = JSON.parse(readFileSync(new URL('../public/market-data/sao-paulo-bridge-counts.json', import.meta.url), 'utf8'));

const now = Date.parse('2026-12-21T09:00:00Z');
const call = (city, time = now) => feeds[city]({ now: time, signal: AbortSignal.timeout(12000), places: markets.get(city) });

test('London uses FHRS category and whole-mile radius, exposing only the aggregate', async t => {
  let age = 0;
  const requests = t.mock.method(globalThis, 'fetch', async (url, opts) => {
    const endpoint = new URL(url);
    if (endpoint.hostname === 's3-eu-west-1.amazonaws.com') throw Error('TfL unavailable');
    const params = endpoint.searchParams;
    assert.equal(params.get('maxDistanceLimit'), '1');
    assert.equal(params.get('businessTypeId'), '1');
    assert.equal(params.get('pageSize'), '1');
    assert.equal(opts.headers['x-api-version'], '2');
    return Response.json({
      meta: { totalCount: 34, returncode: 'OK', extractDate: new Date(now - age).toISOString() },
      establishments: [{ BusinessTypeID: 1, Distance: 0.1, BusinessName: 'Private' }],
    });
  });
  const [data] = await call('london');
  assert.equal(requests.mock.calls.filter(call => new URL(call.arguments[0]).hostname === 'api.ratings.food.gov.uk').length, 6);
  assert.equal(data.rows[0].value, 34);
  assert.doesNotMatch(JSON.stringify(data), /Private/);
  age = 86400000 * 3;
  assert.deepEqual(await call('london'), []);
});

test('Paris uses six business register queries with the same activity and radius', async t => {
  let category = '56.10A';
  t.mock.method(globalThis, 'fetch', async url => {
    const p = new URL(url).searchParams;
    assert.equal(p.get('radius'), '0.4');
    assert.equal(p.get('activite_principale'), '56.10A');
    return Response.json({ total_results: 60, results: [{ activite_principale: category }] });
  });
  const [data] = await call('paris');
  assert.deepEqual(data.rows.map(r => r.area), markets.get('paris').map(p => p[0]));
  assert.equal(data.unit, 'firms');
  category = '56.10C';
  await assert.rejects(call('paris'));
});

test('DineSafe deduplicates inspection lines, excludes near addresses and rejects truncation', async t => {
  let extra = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    if (!new URL(url).searchParams.has('q')) return new Response('', { status: 503 });
    const { address } = JSON.parse(new URL(url).searchParams.get('q'));
    const current = { address: address + ' Unit-23', inspectionDate: '2026-12-08', estId: 'same' };
    const records = [current, current, { ...current, estId: 'too old', inspectionDate: '2025-12-21' },
      { ...current, estId: 'boundary', inspectionDate: '2025-12-22' },
      { ...current, estId: 'wrong', address: address + 'reet' }];
    return Response.json({ success: true, result: { records, total: records.length + extra } });
  });
  const [data] = await call('toronto');
  assert.deepEqual(data.rows.map(r => r.value), [2, 2, 2, 2, 2, 2]);
  assert.doesNotMatch(JSON.stringify(data), /Unit-23/);
  extra = 2;
  assert.deepEqual(await call('toronto'), []);
});

test('Toronto counts recent pedestrian crossings by location and date even if inspection data fail', async t => {
  const record = (area, stamp, value, metres = 0) => {
    const [name, latitude, longitude] = markets.get('toronto')[area];
    return { count_date: stamp, count_duration: '14', total_pedestrian: value,
      location_name: name + ' street', latitude: latitude + metres / 111195, longitude };
  };
  const records = [
    record(0, '2026-12-01', 101), record(0, '2026-12-02', 92, 310),
    record(0, '2026-12-02', 94, 420), record(0, '2026-12-03', 6300, 620),
    record(1, '2026-11-28', 4), record(2, '2024-11-02', 15),
    { ...record(3, '2026-11-29', 39), count_duration: '8R' },
  ];
  t.mock.method(globalThis, 'fetch', async url => new URL(url).searchParams.has('q') ?
    new Response('', { status: 503 }) : Response.json({ success: true, result: { records } }));
  const [data] = await call('toronto');
  assert.equal(data.kind, 'footfall');
  assert.deepEqual(data.rows.map(r => r.value), [92, 4]);
  assert.match(data.rows[0].detail, /310 m · 2026-12-02/);
  assert.equal(data.rows[0].name, records[1].location_name);
  assert.deepEqual(data.rows.map(r => r.point), [records[1], records[4]].map(r => [r.latitude, r.longitude]));
  assert.ok(validMetric(data, markets.get('toronto')));
});

test('ECOBICI requires a complete 9–11 pm slice, skips missing docks and excludes rider data', async t => {
  let before = true;
  let partial = true;
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    if (String(url).endsWith('datos-abiertos/')) return new Response('<a href="/wp-content/uploads/2026/12/public_data_web_2026-11.csv">November</a>');
    assert.equal(opts.headers.Range, 'bytes=-350000');
    const samples = [
      ...(before ? [['123', '20:59:59']] : []), ['123', '21:00:00'], ['124', '21:14:00'],
      ['133', '22:59:59'], ['628', '22:59:59'], ['222', '22:59:59'], ['233', '22:59:59'], ['231', '23:00:00'],
    ].map(([id, hour]) => 'rider,age,private,bike,day,start,' + id + ',30/11/2026,' + hour).join('\n');
    return new Response(('\n' + samples).padStart(350000, 'x'), {
      status: partial ? 206 : 200, headers: { 'Content-Range': 'bytes 650000-999999/1000000' },
    });
  });
  const [data] = await call('mexico-city');
  assert.deepEqual(data.rows.map(r => r.value), [3, 2]);
  assert.equal(data.period, '2026-11-30 · 9–11 pm');
  assert.doesNotMatch(JSON.stringify(data), /rider|private/);
  before = false;
  await assert.rejects(call('mexico-city'));
  partial = false;
  await assert.rejects(call('mexico-city'));
  await assert.rejects(call('mexico-city', now + 86400000 * 90));
});

test('Multiplan reads only the latest quarter of sales at four named malls and rejects changed units', async t => {
  const publisher = 'https://filemanager-cdn.mziq.com/published/08dd2899-a019-4531-a90c-f00c9f91b0ff';
  let units = '1000';
  let folder = publisher;
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === 'https://ri.multiplan.com.br/') return new Response('<a href="' + folder + '/6792a854-1d37-41c1-b1ab-82fc8d0268e7"><p>Planilha de Fundamentos</p></a>');
    assert.ok(url.startsWith(publisher));
    const cells = {
      B1: units, B5: 'Vendas Totais (100% do Shopping)', CE6: '1T26', CF6: '2T26', CG6: '3T26', CI6: '2025',
      B10: 'MorumbiShopping', B14: 'ShoppingAnáliaFranco', B19: 'ShoppingVilaOlímpia', B20: 'ParkShoppingSãoCaetano',
      CG10: '874087.48', CG14: '452116.94', CG19: '108563.10', CG20: '270671.72', CF10: '100',
    };
    const xml = '<c r="A1" s="12"/>' + Object.entries(cells).map(([ref, v]) =>
      '<c r="' + ref + '" s="3"><v>' + v + '</v></c>').join('');
    return new Response(zipSync({ 'xl/worksheets/sheet4.xml': strToU8(xml) }));
  });
  const [data, crossings] = await call('sao-paulo');
  assert.equal(data.kind, 'spending');
  assert.equal(data.period, 'Q3 ending 2026-09-30');
  assert.deepEqual(data.rows.map(r => r.value), [874087, 452117, 108563, 270672]);
  assert.deepEqual(await call('sao-paulo', Date.parse('2027-05-01')), [crossings]);
  units = '1';
  assert.deepEqual(await call('sao-paulo'), [crossings]);
  folder = 'https://example.com';
  assert.deepEqual(await call('sao-paulo'), [crossings]);
});


test('Ciclocidade bridge counts keep their observation date, shift totals and licence during sales outages', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw Error('Publisher unavailable'); });
  const [chart] = await call('sao-paulo');
  assert.ok(validMetric(chart, markets.get('sao-paulo')));
  assert.equal(chart.kind, 'footfall');
  assert.equal(chart.period, '2026-04-30');
  assert.equal(chart.unit, 'pedestrian passes');
  assert.deepEqual(chart.rows.map(row => [row.name, row.value]), [
    ['Ponte Cruzeiro do Sul', 875], ['Ponte Cidade Jardim', 806],
    ['Ponte Eusébio Matoso', 618], ['Ponte Freguesia do Ó', 428],
  ]);
  assert.deepEqual(chart.rows.map(row => row.detail), [
    '394 morning · 481 evening', '445 morning · 361 evening',
    '308 morning · 310 evening', '193 morning · 235 evening',
  ]);
  assert.deepEqual(chart.rows.map((row, i) => [bridges.sites[i].id, row.point]), [
    ['ZL1-032-C', [-23.51952, -46.62514]], ['ZO1-028-C', [-23.58676, -46.69151]],
    ['ZO1-030-C', [-23.57219, -46.70086]], ['ZO1-007-C', [-23.50917, -46.68966]],
  ]);
  assert.equal(bridges.sources.sites, 'https://drive.google.com/file/d/17ugiDKRlkCRRxkBBj-S5j_hlWJgULuiR/view');
  assert.ok(chart.rows.every(row => row.area === undefined));
  assert.match(chart.note, /7–10 am and 5–8 pm/);
  assert.match(chart.source, /Ciclocidade/);
  assert.equal(chart.licenseUrl, 'https://opendatacommons.org/licenses/odbl/1-0/');
  assert.equal(chart.url, bridges.sources.report);
  assert.match(chart.mirrorUrl, /\/market-data\/sao-paulo-bridge-counts\.json$/);
  assert.equal(bridges.observedOn, chart.period);
  assert.match(bridges.credit, /Ciclocidade.*ODbL 1\.0/);
});
