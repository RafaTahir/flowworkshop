import assert from 'node:assert/strict';
import test from 'node:test';
import { lagos, latestQuarter, readHotel } from '../server/marketFeeds/lagos.js';
import { validMetric } from '../api/market-activity.js';
import { markets } from '../server/marketFeeds/cityFeed.js';

const places = markets.get('lagos');
const now = Date.parse('2026-12-21T10:00:00Z');
const params = { now, places, signal: AbortSignal.timeout(12000) };
const issuer = 'https://ikejahotelplc.com/wp-content/uploads/2026/10/IKEJA_HOTEL_PLC-_QUARTER_3_-_FINANCIAL_STATEMENT_FOR_2026.pdf';
const hospitality = 'uploads/2026/TCN - UNAUDITED FINANCIAL STATEMENTS - QUARTER 3 2026 _.pdf';

test('Lagos uses matched company quarters, excludes gaming, overhead and other income', async t => {
  const requests = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.redirect, 'error');
    return new Response('<a href="' + (url.startsWith('https://tcn.com.ng/') ? hospitality : issuer) + '">Report</a>');
  });
  const series = await lagos(params);
  assert.ok(series.every(m => validMetric(m, places)));
  const hotel = series.find(m => m.title === 'Hotel sales');
  assert.equal(hotel.period, 'Q3 2026');
  assert.equal(hotel.rows[0].value, 5909.284);
  assert.equal(hotel.rows[1].value, 1359.679);
  assert.match(hotel.rows[1].detail, /15\.3%/);
  assert.equal(requests.mock.callCount(), 2, 'unchanged PDFs are never downloaded');
});

test('Lagos retains a dated release on outage and binds ticket gross to its own cinema', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw Error('Offline'); });
  const [visits, heritage, hotel, box] = await lagos({ ...params, places: [...places].reverse() });
  assert.equal(hotel.period, 'Saved · Q3 2026');
  assert.equal(visits.rows.length, 8);
  assert.equal(visits.rows[0].area, 'Jakande');
  assert.match(visits.rows[0].detail, /45,888/);
  assert.equal(visits.rows[0].value, 50812);
  assert.equal(box.rows.at(-1).value, Math.round(1117332000 / 216857));
  assert.equal(box.rows[0].value, Math.round(408886400 / 50812));
  assert.equal(heritage.rows.reduce((sum, row) => sum + row.value, 0), 94541);
  assert.ok(heritage.rows.every(row => !row.area));
});

test('Lagos issuer selection blocks off-site, future, stale and unpublished reports', () => {
  const wrong = [issuer.replace('.com/', '.com.invalid/'), issuer.replace('https:', 'http:'),
    issuer.replace('QUARTER_3','QUARTER_4'), issuer.replace('uploads/', 'uploads/../../'),
    issuer.replace('FOR_2026','FOR_2025'), issuer.replace('https://','https://guest@')];
  const links = wrong.map(url => '<a href="' + url + '">').join('') + '<!-- <a href="' + issuer + '"> -->';
  assert.equal(latestQuarter(links, 0, now), undefined);
  assert.equal(latestQuarter('<a href="' + issuer + '">', 1, now), undefined);
  const next = '<a href="uploads/2027/31 Mar 2027.pdf">';
  assert.equal(latestQuarter(next, 1, now), undefined);
  assert.equal(latestQuarter(next, 1, Date.parse('2027-05-20')).quarter, 1);
  assert.equal(latestQuarter(next, 1, Date.parse('2028-01-01')), undefined);
});

test('Lagos filing parser checks headers, quarter columns, thousands and sums', () => {
  const report = { year: 2026, quarter: 3 };
  const tcn = 'The Tourist Company of Nigeria Plc July - September 2026 July - September 2025 Jan - September 2026 Jan - September 2025 Notes ' +
    '₦’000 '.repeat(4) + 'Revenue Gaming 348,725 390,451 1,329,505 1,142,481 Hospitality 25 1,359,679 1,179,070 4,292,044 3,689,756 1,708,404 1,569,521 5,621,549 4,832,237 Expenditure';
  const ikeja = 'IKEJA HOTEL PLC ' + 'July-Sept. 2026 July-Sept. 2025 30-Sep-26 30-Sep-25 '.repeat(2) +
    '11 Revenue ' + "N'000 ".repeat(8) + 'Rooms 4,260,000 4,610,000 13,577,454 13,190,610 4,270,204 4,631,469 13,577,454 13,190,610 ' +
    'Food & Beverage 1,640,000 1,530,000 4,798,700 4,440,000 1,639,080 1,529,220 4,798,700 4,440,000 ' +
    'Minor Operating Departments 30,988 15,939 96,641 65,688 30,988 15,939 96,641 65,688 ' +
    'Miscellaneous Income 218,885 207,857 940,197 820,003 218,885 207,857 940,197 820,003 ' +
    'Total 6,149,873 6,363,796 19,412,992 18,516,302 6,159,156 6,384,485 19,412,992 18,516,302 July-Sept. 2026';
  assert.deepEqual(readHotel(tcn, 1, report), [1359679, 1179070]);
  assert.deepEqual(readHotel(ikeja, 0, report), [4270204, 1639080, 4631469, 1529220]);
  for (const [id, text] of [[1,tcn], [0,ikeja]]) {
    assert.throws(() => readHotel(text, id, { ...report, quarter: 2 }));
    assert.throws(() => readHotel(text.replace('000', '100'), id, report));
    assert.throws(() => readHotel(text.replace('Revenue','Budget'), id, report));
  }
  assert.throws(() => readHotel(tcn.replace('1,708,404', '1,908,404'), 1, report));
  assert.throws(() => readHotel(ikeja.replace('6,159,156', '6,150,156'), 0, report));
});
