import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';
import { screeningBillingPlans, screeningPriceOptions } from '../src/features/nyc/screeningBilling.ts';
import { screeningBillingSheet } from '../src/features/nyc/screeningBillingSheet.ts';
import { screeningBillingWorkbook } from '../src/features/nyc/screeningBillingWorkbook.ts';

test('NYC price sheet keeps every billing channel, published price and signed gap in dollars', async () => {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook({ title: 'Flow', subtitle: 'New York', sheets: [screeningBillingSheet()] }));
  const sheet = book.getWorksheet('Screening prices');
  assert.equal(sheet.autoFilter, 'A5:H11');
  assert.equal(sheet.conditionalFormattings[0].ref, 'E6:E11');
  assert.equal(sheet.getCell('A6').value, 5);
  assert.equal(sheet.getCell('A6').fill.fgColor.argb, 'FFFFF1CC');
  assert.equal(sheet.getCell('B6').value, 'Your test');
  assert.equal(sheet.getCell('C6').result, 5);
  assert.equal(sheet.getCell('E6').result, 60);
  for (const key of ['D6', 'F6', 'G6']) assert.equal(sheet.getCell(key).value, null);
  const expected = [
    [4.99, 19.99, 59.88, -0.12, -40.01],
    [6.99, 29.99, 83.88, 23.88, -30.01],
    [7, 70, 84, 24, 10],
    [14.99, 119.99, 179.88, 119.88, 59.99],
    [20, 200, 240, 180, 140],
  ];
  assert.equal(screeningBillingPlans.length, expected.length);
  for (const [index, plan] of screeningBillingPlans.entries()) {
    const row = sheet.getRow(7 + index);
    assert.equal(row.getCell('A').hyperlink, plan.source.url);
    assert.equal(row.getCell('B').value, plan.name);
    assert.deepEqual(['C', 'D', 'E', 'F', 'G'].map(col => row.getCell(col).result ?? row.getCell(col).value), expected[index]);
    for (const col of 'ACD') assert.notEqual(row.getCell(col).fill.fgColor.argb, 'FFFFF1CC');
    for (const col of 'FG') assert.match(row.getCell(col).numFmt, /"\+\$"#,##0\.00;"-\$"/);
    assert.equal(row.getCell('H').fill.fgColor.argb, 'FFFFF1CC');
  }
});

test('the test row can move and gaps guard missing or invalid amounts independently', () => {
  const { rows } = screeningBillingSheet();
  const guards = cell => `ISNUMBER(${cell}),${cell}>=0,ROUND(${cell},2)=${cell}`;
  assert.ok(rows[0][2].formula.includes(guards('A6')));
  for (const [i, row] of rows.entries()) {
    const n = 6 + i;
    assert.ok(row[4].formula.includes(guards('C' + n)));
    assert.ok(row[4].formula.includes(`ROUND(C${n}*12,2)`));
    if (!i) continue;
    for (const [column, source] of [[5, 'E'], [6, 'D']]) {
      const formula = row[column].formula;
      const baseline = 'INDEX($E$6:$E$11,MATCH("Your test",$B$6:$B$11,0))';
      assert.ok(formula.includes('COUNTIF($B$6:$B$11,"Your test")=1'));
      assert.ok(formula.includes(guards(baseline)));
      assert.ok(formula.includes(guards(source + n)));
      assert.ok(formula.includes(`ROUND(${source}${n}-${baseline},2)`));
      assert.match(formula, /^IFERROR\(.+,"Check price"\)$/);
    }
  }
});

test('each selected monthly price opens with the correct yearly totals and both signed gaps', async () => {
  assert.deepEqual(screeningPriceOptions, [3, 5, 7, 10]);
  for (const price of screeningPriceOptions) {
    const bytes = await screeningBillingWorkbook(price);
    assert.ok(bytes instanceof Uint8Array);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(bytes);
    assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Screening prices']);
    const sheet = book.worksheets[0];
    assert.equal(sheet.getCell('H1').hyperlink, 'https://flowworkshop.vercel.app/cities/new-york#business-finance-costs');
    assert.equal(sheet.getCell('A6').value, price);
    assert.equal(sheet.getCell('C6').result, price);
    assert.equal(sheet.getCell('E6').result, price * 12);
    assert.match(sheet.getCell('C6').formula, /ISNUMBER\(A6\),A6>=0,ROUND\(A6,2\)=A6/);
    for (const [index, { monthly, annual }] of screeningBillingPlans.entries()) {
      const row = sheet.getRow(7 + index);
      assert.equal(row.getCell('E').result, Math.round(monthly * 1200) / 100);
      assert.equal(row.getCell('F').result, Math.round((monthly - price) * 1200) / 100);
      assert.equal(row.getCell('G').result, Math.round((annual - 12 * price) * 100) / 100);
    }
  }
});

test('unlisted starting prices cannot produce a workbook', async () => {
  for (const price of [0, -1, 5.5, 20, '5', null, NaN, Infinity]) {
    assert.throws(() => screeningBillingSheet(price), RangeError);
    await assert.rejects(screeningBillingWorkbook(price), RangeError);
  }
});
