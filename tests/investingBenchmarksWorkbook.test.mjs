import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { investingBenchmarks } from '../src/features/entry/investingBenchmarks.ts';
import { investingBenchmarksWorkbook } from '../src/features/entry/investingBenchmarksWorkbook.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

test('investing benchmark tabs keep event counts and company revenue separate with sourced annual changes', async () => {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildSelectionWorkbook(investingBenchmarksWorkbook()));
  assert.deepEqual(workbook.worksheets.map(sheet => sheet.name),
    ['Delegates', 'Companies', 'Introductions', 'Subscriptions', 'Sources']);
  const sources = workbook.getWorksheet('Sources');
  for (const series of investingBenchmarks) {
    const sheet = workbook.getWorksheet(series.name);
    assert.ok(sheet.getCell('A3').value.includes(series.scope));
    assert.ok(sheet.getCell('A3').value.includes(series.period));
    assert.equal(sheet.getCell('B5').value, series.unit);
    assert.equal(sheet.conditionalFormattings[0].ref, 'B6:B7');
    const [prior, current] = series.points;
    assert.equal(sheet.getCell('A6').value, Number(prior.label));
    assert.equal(sheet.getCell('B6').value, prior.value);
    assert.equal(sheet.getCell('B7').value, current.value);
    assert.equal(sheet.getCell('C6').value, null);
    assert.equal(sheet.getCell('C7').result, current.value / prior.value - 1);
    assert.match(sheet.getCell('C7').formula, /B7\/SUMIF\(\$A\$6:\$A\$7,A7-1,\$B\$6:\$B\$7\)/);
    assert.equal(sheet.getCell('D7').value, null);
    const links = sources.getRows(6, sources.rowCount - 5)
      .filter(row => row.getCell(1).value === series.title).map(row => row.getCell(2).hyperlink);
    assert.deepEqual(links, series.sources.map(source => source.url));
  }
  assert.equal(workbook.getWorksheet('Subscriptions').getCell('B6').numFmt, '"$"#,##0');
  assert.ok(workbook.getWorksheet('Introductions').getCell('C7').result < 0);
});
