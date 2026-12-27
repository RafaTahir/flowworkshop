import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import activity, { validMetric, feeds } from '../api/market-activity.js';
import businesses, { aggregate, competition, tileKeys } from '../api/market-competition.js';
import receipts from '../api/market-receipts.js';
import { markets, withArchive } from '../server/marketFeeds/cityFeed.js';

const release = 'https://tiles.openfreemap.org/planet/20261214_190122_pt/{z}/{x}/{y}.pbf';
const now = Date.parse('2026-12-21T10:00:00Z');
const area = ['One', 0, 0];
const restaurant = { category: 'restaurant', lat: 0, lon: 0, id: 1, name: 'First' };
async function request(route, url, method = 'GET') {
  const response = { headers: {}, setHeader(k,v) { this.headers[k] = v; }, end(body) { this.data = body && JSON.parse(body); } };
  await route({ url, method }, response);
  return response;
}

test('known city IDs only, no user coordinates or data-bearing requests', async t => {
  const mock = t.mock.method(globalThis, 'fetch', () => assert.fail());
  for (const run of [activity, businesses, receipts]) {
    for (const query of ['city=paris&lat=2','city=paris&city=paris','city=__proto__','city=bogus','', 'city=tokyo?other']) {
      assert.equal((await request(run, '/api/map?' + query)).statusCode, 400);
    }
    assert.equal((await request(run, '/api/map?city=tokyo', 'POST')).statusCode, 405);
  }
  assert.equal(mock.mock.callCount(), 0);
  assert.equal(markets.size, 24);
  assert.ok([...feeds.keys()].every(key => markets.has(key)));
});

test('all neighbourhoods use bounded tile sets and include both sides of edges', () => {
  assert.equal(tileKeys(0, 0).length, 4);
  for (const places of markets.values()) for (const [,lat,lon] of places) {
    assert.ok([1,2,4].includes(tileKeys(lat,lon).length));
  }
});

test('count each feature once, filter by distance, show nearest names and preserve coverage gaps', () => {
  const points = [
    { ...restaurant, name: 'Out', id: 5, lon: .0032 },
    { ...restaurant, name: 'Near edge', id: 4, lat: -.0031 },
    restaurant, restaurant,
    { ...restaurant, id: 3, name: 'Shop', category: 'shop' },
    { ...restaurant, id: 2, name: 'Middle', lon: .001 },
  ];
  const { values } = aggregate(area, points);
  assert.deepEqual(values.map(v => v.count), [3, 1, 0, 0]);
  assert.deepEqual(values[0].names, ['First', 'Middle', 'Near edge']);
  assert.equal(aggregate(area, []).values, null);
  assert.equal(aggregate(area, [points[0]]).values, null);
});

test('tile failures suppress partial counts and invalid editions never select a different host', async t => {
  const params = { places: [area, ['Two', .01, .01]], now, signal: AbortSignal.timeout(2000) };
  let template = release;
  t.mock.method(globalThis, 'fetch', async () => Response.json({ tiles: [template] }));
  const report = await competition(params, async (_, [x]) => {
    if (x === 8191) throw Error('missing');
    return [restaurant, { ...restaurant, id: 2, lat: .01, lon: .01 }];
  });
  assert.ok(report.partial);
  assert.equal(report.areas[0].values, null);
  assert.equal(report.areas[1].values[0].count, 1);
  for (const path of [release.replace('org','org.example'), release.replace('2026','2024'), release.replace('1214','1231')]) {
    template = path;
    await assert.rejects(competition(params, async () => []));
  }
});

test('unsupported readings are not disguised as zero or attached to a different pin', async () => {
  const row = { name: 'Station', area: 'One', value: 0 };
  const metric = { kind: 'transit', title: 'Entries', period: 'Last month', unit: 'entries', note: 'Station only',
    source: 'Source', url: 'https://example.org/source', rows: [row] };
  assert.ok(validMetric(metric, [area]));
  assert.ok(validMetric({ ...metric, rows: [{ ...row, point: [51.509669, -0.22453] }] }, [area]));
  for (const point of [null, '51,0', [0], [0, 0, 1], ['1', 2], [NaN, 1], [1, Infinity], [-91, 0], [0, 181]]) {
    assert.ok(!validMetric({ ...metric, rows: [{ ...row, point }] }, [area]));
  }
  for (const entry of [{ area: 'Two' }, { value: -1 }, { value: null }, { value: '123' }, { value: Infinity }]) {
    assert.ok(!validMetric({ ...metric, rows: [{ ...row, ...entry }] }, [area]));
  }
  assert.ok(!validMetric({ ...metric, url: 'file:///wrong' }, [area]));
  assert.ok(!validMetric({ ...metric, mirrorLabel: 'Other publisher' }, [area]));
  assert.deepEqual((await request(activity, '/api/market-activity?city=new-york')).data.series, []);
});

test('Open Prices receipt medians suppress sparse samples, duplicates and unrelated purchases', async t => {
  const [,osm_lat,osm_lon] = markets.get('paris')[0];
  const shop = { id: 101, osm_lat, osm_lon, type: 'OSM', proof_count: 8 };
  const base = { date: '2026-12-08', location_id: 101, type: 'RECEIPT', currency: 'EUR', owner: 'sensitive' };
  let data = [3, 5, 1, 90].map((receipt_price_total, id) => ({ ...base, id, receipt_price_total }));
  data.push(data[3], ...[{ location_id: 105 }, { date: '2023-12-07' }, { draft: true },
    { currency: 'USD' }, { type: 'PRICE_TAG' }, { receipt_price_total: null }].map((props, i) => ({ ...data[3], id: 20 + i, ...props })));
  t.mock.method(Date, 'now', () => now);
  t.mock.method(globalThis, 'fetch', async url => Response.json({ items: url.includes('nearby') ? [shop] : data }));
  const url = '/api/market-receipts?city=paris';
  const result = await request(receipts, url);
  assert.equal(result.data.series[0].rows[0].value, 4);
  assert.match(result.data.series[0].rows[0].detail, /^4 receipts/);
  assert.ok(!JSON.stringify(result.data).includes('sensitive'));
  data = data.slice(0, 2);
  assert.deepEqual((await request(receipts, url)).data.series, []);
});

test('venue samples stay small, attributed and separate from receipt checks', () => {
  for (const city of ['bangkok','lagos','nairobi','ho-chi-minh-city']) {
    const data = readFileSync(new URL('../src/features/cities/localMarkets/venueSamples/' + city + '.json', import.meta.url));
    assert.ok(data.length < 10000);
    const saved = JSON.parse(data);
    assert.equal(saved.city, city);
    assert.ok(Number.isFinite(Date.parse(saved.checked)));
    assert.ok(saved.series.every(m => validMetric(m, markets.get(city)) && !m.url.includes('openfoodfacts')));
    assert.ok(saved.series.some(m => m.kind === 'footfall'));
    assert.ok(saved.series.some(m => m.kind === 'spending'));
  }
});

test('all four new receipt feeds require local currency and distinct purchases within 2 km', async t => {
  let unit, lat, lon;
  t.mock.method(Date, 'now', () => now);
  t.mock.method(globalThis, 'fetch', async href => {
    if (href.includes('nearby')) return Response.json({ items: [
      { type: 'OSM', id: 7, osm_lat: lat, osm_lon: lon, proof_count: 4 },
      { type: 'OSM', id: 8, osm_lat: lat + 3, osm_lon: lon, proof_count: 3 },
    ] });
    const params = new URL(href).searchParams;
    assert.equal(params.get('currency'), unit);
    assert.equal(params.get('location_id__in'), '7');
    return Response.json({ items: [240, 280, 160, 10000].map((receipt_price_total, id) => ({
      type: 'RECEIPT', location_id: 7, currency: unit, receipt_price_total, date: '2026-09-20', id,
      image_md5_hash: 'proof-' + (id === 3 ? 1 : id),
    })) });
  });
  for (const [city, currency] of [['bangkok','THB'],['lagos','NGN'],['nairobi','KES'],['ho-chi-minh-city','VND']]) {
    unit = currency;
    const [name, y, x] = markets.get(city)[0];
    lat = y;
    lon = x;
    const { data } = await request(receipts, '/api/market-receipts?city=' + city);
    assert.equal(data.series[0].unit, unit);
    assert.equal(data.series[0].rows[0].area, name);
    assert.equal(data.series[0].rows[0].value, 240);
    assert.equal(JSON.stringify(data).includes('proof-'), false);
  }
});

test('Open Prices fallback verifies a complete fresh release and counts each proof once', async t => {
  const [name, lat, lon] = markets.get('bangkok')[0];
  const url = '/api/market-receipts?city=bangkok';
  const sha = '1'.repeat(40);
  const info = { sha, cardData: { license: 'odbl' }, lastModified: '2026-12-20T08:00:00Z' };
  const row = { proof_type: 'RECEIPT', proof_currency: 'THB', proof_date: '2026-11-10', location_id: 81,
    location_osm_lat: lat, location_osm_lon: lon, location_type: 'OSM', proof_owner: 'private', price: 19 };
  const rows = [150, 150, 160, 220, 17, 31].map((proof_receipt_price_total, i) => ({
    row: { ...row, proof_id: i === 0 ? 1 : i, proof_receipt_price_total },
  }));
  rows[4].row.location_osm_lat += 1;
  rows[5].row.proof_currency = 'USD';
  const features = Object.keys(rows[0].row).map(name => ({ name }));
  const data = { rows, features, num_rows_total: rows.length, partial: false };
  let online = false;
  t.mock.method(Date, 'now', () => now);
  const fetches = t.mock.method(globalThis, 'fetch', async href => {
    const u = new URL(href);
    if (u.hostname === 'prices.openfoodfacts.org') {
      if (online) return Response.json({ items: [] });
      throw Error('Timeout');
    }
    if (u.hostname === 'datasets-server.huggingface.co') {
      assert.equal(u.searchParams.get('dataset'), 'openfoodfacts/open-prices');
      assert.ok(u.searchParams.get('where').includes('THB'));
      return Response.json(data, { headers: { 'x-revision': sha } });
    }
    assert.equal(href, 'https://huggingface.co/api/datasets/openfoodfacts/open-prices/revision/' + sha);
    return Response.json(info);
  });
  const sample = (await request(receipts, url)).data;
  assert.equal(sample.series[0].rows[0].area, name);
  assert.equal(sample.series[0].rows[0].value, 160);
  assert.match(sample.series[0].rows[0].detail, /^3 receipts/);
  assert.match(sample.series[0].period, /2026-12-20/);
  assert.ok(!JSON.stringify(sample).includes('private'));
  for (const mutate of [
    () => { data.partial = true; },
    () => { data.partial = false; data.num_rows_total++; },
    () => { data.num_rows_total--; info.lastModified = '2026-11-01'; },
    () => { info.lastModified = '2026-12-20'; info.sha = 'changed'; },
    () => { info.sha = sha; info.cardData.license = 'unknown'; },
  ]) {
    mutate();
    assert.equal((await request(receipts, url)).statusCode, 503);
  }
  online = true;
  const before = fetches.mock.callCount();
  assert.deepEqual((await request(receipts, url)).data.series, []);
  assert.equal(fetches.mock.callCount() - before, 1, 'successful empty result stays empty');
});

test('only verified public samples can cover an outage, and they expire', async () => {
  const after = now + 86400000;
  const down = async () => { throw Error('down'); };
  for (const [city, source, size] of [['jakarta','activity',5], ['paris','receipts',4], ['singapore','receipts',1]]) {
    const params = { city, now: after, signal: AbortSignal.timeout(500) };
    const report = await withArchive(source, down)(params);
    assert.equal(report.archived, true);
    assert.equal(report.series[0].rows.length, size);
    assert.match(report.series[0].period, /^Saved 2026-12-21/);
    assert.ok(validMetric(report.series[0], markets.get(city)));
    assert.deepEqual(await withArchive(source, async () => ({ series: [] }))(params), { series: [] });
    await assert.rejects(withArchive(source, down)({ ...params, now: after + 90 * 86400000 }));
    await assert.rejects(withArchive(source === 'activity' ? 'receipts' : 'activity', down)(params));
  }
});

test('provider outages outside the archive window are retryable and never cached as valid results', async t => {
  t.mock.method(Date, 'now', () => Date.parse('2028-01-01'));
  t.mock.method(globalThis, 'fetch', async () => { throw Error('Unavailable'); });
  for (const handler of [businesses, receipts]) {
    const result = await request(handler, '/api/map?city=paris');
    assert.equal(result.statusCode, 503);
    assert.equal(result.headers['Cache-Control'], 'no-store');
    assert.ok(result.headers['Retry-After']);
  }
});
