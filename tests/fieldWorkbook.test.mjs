import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { fieldWorkbook } from '../src/features/cities/localMarkets/fieldWorkbook.ts';
import { markets } from '../src/features/cities/localMarkets/data.ts';

const pair = { city: 'new-york', first: 4, second: 0 };
const startedAt = Date.parse('2026-12-05T00:00:00Z');
const session = {
  place: 4, startedAt, endedAt: startedAt + 60000, visitors: 10, buyers: 2, revenueMinor: 1234,
};
async function open(selection, rows) {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await fieldWorkbook(selection, rows));
  assert.deepEqual(book.worksheets.map(s => s.name), ['Results', 'Sessions', 'Per hour']);
  return book.worksheets;
}

test('private results pool foot traffic and buyers while partial sales remain blank', async () => {
  const rows = [
    { ...session, startedAt: startedAt + 60000, endedAt: startedAt + 180000, visitors: 90, buyers: 3, revenueMinor: null },
    { ...session, place: 1, visitors: 999 },
    { ...session, id: 'private session identifier' },
    { ...session, place: 0, visitors: 0, buyers: 0, revenueMinor: 0 },
  ];
  const [results, log, hourly] = await open(pair, rows);
  assert.equal(log.rowCount, 8);
  assert.equal(results.getCell('A6').value, 'DUMBO');
  assert.equal(results.getCell('A7').value, 'Chinatown');
  assert.equal(results.getCell('B6').value, 2);
  assert.equal(results.getCell('C6').value, 3);
  assert.equal(results.getCell('D6').result, 100);
  assert.equal(results.getCell('E6').result, 5);
  assert.equal(results.getCell('F6').result, .05);
  assert.match(results.getCell('F6').formula, /E6\/D6/);
  assert.equal(results.getCell('F6').numFmt, '0.0%');
  assert.equal(results.getCell('G6').result, 1);
  assert.match(results.getCell('H6').formula, /G6=B6/);
  assert.equal(results.getCell('H6').text, '');
  assert.equal(results.getCell('F7').text, '');
  assert.equal(results.getCell('H7').result, 0);
  assert.match(log.getCell('A2').value, /America\/New_York/);
  assert.match(log.getCell('B6').value, /19:00:00/);
  assert.equal(log.getCell('E6').dataValidation.type, 'whole');
  assert.match(log.getCell('G6').formula, /F6<=E6/);
  assert.equal(log.getCell('H6').value, 12.34);
  assert.equal(log.getCell('H7').value, 0);
  assert.equal(log.getCell('H8').value, null);
  assert.equal(log.getCell('I8').result, 'Missing');
  assert.equal(hourly.getCell('C6').result, 3);
  assert.equal(hourly.getCell('D6').result, 2000);
  assert.equal(hourly.getCell('E6').result, 100);
  assert.match(hourly.getCell('D6').formula, /60\*Results!D6\/Results!C6/);
  assert.equal(hourly.getCell('F6').text, '');
  assert.equal(hourly.getCell('F7').result, 0);
  for (const sheet of [results, log, hourly]) {
    sheet.eachRow(row => row.eachCell(cell => {
      assert.equal(cell.hyperlink, undefined);
      assert.doesNotMatch(cell.text, /private session identifier|East Village|999/);
    }));
  }
});

test('sales keep local currency precision and distinguish unsampled locations in all cities', async () => {
  for (const [city, { places }] of Object.entries(markets)) {
    const place = places.length - 1;
    const [results, log] = await open({ city, first: 0, second: place }, [
      { ...session, place, revenueMinor: 1001 }, { ...session, place, revenueMinor: 2002 },
    ]);
    assert.equal(results.getCell('B6').value, 0);
    assert.equal(results.getCell('D6').value, null);
    assert.equal(results.getCell('H6').value, null);
    assert.equal(results.getCell('A7').value, places[place][0]);
    assert.equal(results.getCell('G7').result, 2);
    const header = log.getCell('H5').value;
    assert.match(header, /^Sales \([A-Z]{3}\)$/);
    assert.equal(results.getCell('H5').value, header);
    if (city === 'tokyo') {
      assert.equal(header, 'Sales (JPY)');
      assert.equal(results.getCell('H7').result, 3003);
      assert.equal(log.getCell('H6').numFmt, '#,##0');
    } else if (city === 'new-york') {
      assert.equal(header, 'Sales (USD)');
      assert.equal(results.getCell('H7').result, 30.03);
      assert.equal(log.getCell('H6').numFmt, '#,##0.00');
    }
  }
});

test('results, sessions and rates all use minutes spent counting', async () => {
  const [results, log, hourly] = await open(pair, [{
    ...session, endedAt: startedAt + 10 * 60000,
    pause: { totalMs: 4 * 60000, since: null },
  }]);
  assert.equal(log.getCell('D5').value, 'Counted minutes');
  assert.equal(log.getCell('D6').value, 6);
  assert.equal(log.getCell('J6').value, 4);
  assert.equal(results.getCell('C6').value, 6);
  assert.equal(hourly.getCell('C6').result, 6);
  assert.equal(hourly.getCell('D6').result, 100);
});

test('elapsed time stays accurate across a repeated hour at the end of daylight saving', async () => {
  const start = Date.parse('2026-11-01T05:30:00Z');
  const [results, log] = await open(pair, [{ ...session, startedAt: start, endedAt: start + 3600000 }]);
  assert.equal(results.getCell('C6').value, 60);
  assert.equal(log.getCell('D6').value, 60);
  assert.match(log.getCell('B6').value, /01:30:00/);
  assert.match(log.getCell('C6').value, /01:30:00/);
  assert.notEqual(log.getCell('B6').value, log.getCell('C6').value);
});

test('a location with a zero-length session has totals and no hourly rate', async () => {
  const [results, , hourly] = await open(pair, [session, { ...session, endedAt: startedAt }]);
  assert.equal(results.getCell('D6').result, 20);
  for (const key of ['D6', 'E6', 'F6']) {
    assert.equal(hourly.getCell(key).text, '');
    assert.match(hourly.getCell(key).formula, /COUNTIFS\(Sessions!.+,"<=0"\)/);
  }
  assert.equal(hourly.getCell('D7').value, null);
});

test('rejects empty pairs and malformed observations before writing any file', async () => {
  await assert.rejects(fieldWorkbook({ ...pair, second: pair.first }, [session]), RangeError);
  await assert.rejects(fieldWorkbook({ ...pair, second: -1 }, [session]), RangeError);
  await assert.rejects(fieldWorkbook(pair, [{ ...session, place: 2 }]), RangeError);
  for (const invalid of [{ buyers: 11 }, { buyers: 0 }, { visitors: 2.5 }, { revenueMinor: -1 },
    { startedAt: undefined }, { endedAt: startedAt - 1 }, { pause: { totalMs: 60001, since: null } },
    { pause: { totalMs: 0, since: startedAt } }]) {
    await assert.rejects(fieldWorkbook(pair, [{ ...session, ...invalid }]), RangeError);
  }
});
