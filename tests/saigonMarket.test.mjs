import assert from 'node:assert/strict';
import test from 'node:test';
import { jsPDF } from 'jspdf';
import { validMetric } from '../api/market-activity.js';
import { markets } from '../server/marketFeeds/cityFeed.js';
import { saigon } from '../server/marketFeeds/saigon.js';

const params = { now: Date.parse('2027-10-01T00:00:00Z'), places: markets.get('ho-chi-minh-city') };
const listing = 'https://damsenwaterpark.com.vn/tai-lieu-hop-dhdcdtn-nam-2027/';
const report = 'https://damsenwaterpark.com.vn/wp-content/uploads/2027/03/7.-Bao-cao-Ban-TGD-nam-2026-KH-2027-V-E.docx.pdf';

// A small synthetic filing exercises the same page, column and number parsing as production.
function fixture(t, heading, visits = '900.000') {
  const doc = new jsPDF();
  for (let i = 1; i < 14; i++) doc.addPage();
  doc.setFontSize(8);
  doc.text([
    'NET REVENUE FULL YEAR 2026 ' + heading,
    'WATER PARK 1 VISITOR VOLUME 1.000.000 1.050.000 ' + visits + ' 90,00 85,71',
    'a Entrance tickets 130.000.000.000 155.000.000.000 104.000.000.000 80,00 67,10',
    '3 FOOD & BEVERAGE 36.000.000.000 41.680.000.000 27.000.000.000 75,00 64,78',
    '4 RENTAL INCOME 15.000.000.000 16.000.000.000 19.000.000.000 126,67 118,75',
  ], 10, 12);
  return t.mock.method(globalThis, 'fetch', async target => {
    if (target === listing) return new Response('<a href="' + report + '">report</a>');
    if (target === report) return new Response(doc.output('arraybuffer'));
    throw Error('Unexpected publisher');
  });
}

const layout = '2025 Result 2026 Plan 2026 Result %/2025 %/Plan';
test('Saigon uses only actual visits and customer sales in the new annual filing', async t => {
  const requests = fixture(t, layout);
  const series = await saigon(params);
  assert.deepEqual(requests.mock.calls.map(call => call.arguments[0]), [listing, report]);
  assert.ok(requests.mock.calls.every(call => call.arguments[1].redirect === 'error'));
  assert.ok(series.every(item => validMetric(item, params.places)));
  const [visits, sales] = series.filter(item => item.url === report + '#page=14');
  assert.equal(visits.period, '2025–2026 · annual report');
  assert.deepEqual(visits.rows.map(row => row.value), [1000000, 900000]);
  assert.deepEqual(sales.rows.map(row => row.value), [104000, 27000]);
  assert.ok([...visits.rows, ...sales.rows].every(row => !row.area));
});

test('Saigon keeps event, in-person retail and museum evidence distinct if a filing is unavailable', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  const series = await saigon(params);
  assert.ok(series.every(item => validMetric(item, params.places)));
  const [festival, flower, retail, admissions, revenue, visits, sales] = series;
  assert.equal(festival.kind, 'footfall');
  assert.equal(festival.rows[0].value, 150000);
  assert.match(festival.unit, /approximate/);
  assert.equal(flower.rows[0].value, 1800000);
  assert.match(flower.period, /15–22 Feb 2026/);
  assert.equal(retail.rows[0].value, 17413);
  assert.match(flower.unit, /lower bound/);
  assert.deepEqual(admissions.rows.map(r => [r.area, r.value]), [['District 1', 475833], ['District 3', 1317000]]);
  assert.deepEqual(revenue.rows.map(r => r.value), [13147, 48600]);
  assert.match(visits.period, /2024–2025 · saved/);
  assert.deepEqual(visits.rows.map(row => row.value), [1016972, 801005]);
  assert.deepEqual(sales.rows.map(row => row.value), [137741, 35457]);
});

test('Saigon rejects unrelated publisher links and stale reporting years', async t => {
  const requests = t.mock.method(globalThis, 'fetch', async () => new Response([
    report.replace('damsenwaterpark.com.vn', 'example.org'), report.replace('-2026-KH-', '-2025-KH-'),
  ].map(link => '<a href="' + link + '">other</a>').join('')));
  const series = await saigon(params);
  assert.equal(requests.mock.callCount(), 1);
  assert.match(series.at(-1).period, /saved/);
});

test('Saigon refuses to publish shifted plan and result columns', async t => {
  fixture(t, '2025 Result 2026 Result 2026 Plan %/2025 %/Plan');
  assert.match((await saigon(params)).at(-1).period, /saved/);
});

test('Saigon rejects a figure inconsistent with its reported annual comparison', async t => {
  fixture(t, layout, '800.000');
  assert.match((await saigon(params)).at(-1).period, /saved/);
});
