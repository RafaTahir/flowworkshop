import assert from 'node:assert/strict';
import { test } from 'node:test';
import ExcelJS from 'exceljs';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { screeningWorkbook } from '../src/features/pilot/pilotWorkbooks.ts';
import { countAnswer, freshTally, screeningLimit } from '../src/features/pilot/screeningTally.ts';

test('each screening kit starts with an anonymous, empty preference tally for its collection location', () => {
  for (const { id, name } of [{ id: undefined, name: 'Borough unspecified' }, ...boroughGeography]) {
    const report = screeningWorkbook(freshTally(), id);
    assert.ok(report.subtitle.includes(name));
    assert.match(report.subtitle, /Use a copy per location.*group totals.*up to 10 answers/);
    assert.match(report.subtitle, /\$5 plan is a proposal.*stated preferences.*No payments were collected/);
    const [sheet] = report.sheets;
    assert.deepEqual(sheet.editableColumns, [1]);
    assert.deepEqual(sheet.rows.map(row => row[0]), ['Free stock status', '$5 monthly plan', 'Neither option', 'Total answers']);
    assert.deepEqual(sheet.rows.slice(0, 3).map(row => [row[1], row[2].result]), [[0, ''], [0, ''], [0, '']]);
    assert.equal(sheet.rows[3][1].result, 0);
  }
});

test('Excel highlights count inputs and keeps the total outside the sortable rows and percentage bars', async () => {
  let tally = freshTally();
  for (let i = 0; i < screeningLimit; i++) tally = countAnswer(tally, i < 3 ? 'free' : 'monthly', 'bn');
  const report = screeningWorkbook(tally, 'queens');
  assert.deepEqual(report, screeningWorkbook({ counts: tally.counts, last: null }, 'queens'));
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook(report));
  const sheet = book.getWorksheet('Volunteer tally');
  assert.equal(sheet.autoFilter, 'A5:C8');
  const [bars] = sheet.conditionalFormattings;
  assert.equal(bars.ref, 'C6:C8');
  assert.deepEqual(bars.rules[0].cfvo.map(stop => stop.value), [0, 1]);
  for (const [index, count] of [3, 7, 0].entries()) {
    const row = 6 + index;
    const input = sheet.getCell('B' + row);
    assert.equal(input.value, count);
    assert.equal(input.fill.fgColor.argb, 'FFFFF1CC');
    assert.equal(input.dataValidation.type, 'whole');
    assert.equal(input.dataValidation.operator, 'greaterThanOrEqual');
    assert.deepEqual(input.dataValidation.formulae, [0]);
    const share = sheet.getCell('C' + row);
    assert.equal(share.numFmt, '0.0%');
    assert.equal(share.result, count / screeningLimit);
    assert.ok(share.formula.includes('B' + row + '/SUM($B$6:$B$8)'));
    assert.ok(share.formula.includes('IF(SUM($B$6:$B$8)=0,""'));
  }
  const total = sheet.getCell('B10');
  assert.equal(total.result, screeningLimit);
  assert.equal(total.dataValidation, undefined);
  assert.notEqual(total.fill.fgColor.argb, sheet.getCell('B6').fill.fgColor.argb);
  for (const check of ['COUNT($B$6:$B$8)<>3', 'MIN($B$6:$B$8)<0', 'MOD($B$6:$B$8,1)<>0', 'SUM($B$6:$B$8)>10']) {
    assert.ok(total.formula.includes(check), check);
  }
});

test('invalid prefilled counts cannot supply misleading cached totals or shares', () => {
  for (const free of [-1, 1.5, NaN, screeningLimit]) {
    assert.throws(() => screeningWorkbook({ counts: { free, monthly: 1, neither: 0 }, last: null }), RangeError);
  }
});
