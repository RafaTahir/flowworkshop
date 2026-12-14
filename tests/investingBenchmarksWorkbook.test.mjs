import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { boroughMarketEvidence, cellularSource } from '../src/features/entry/boroughMarketEvidence.ts';
import { benchmarkText, investingBenchmarks, ownershipBenchmark, payingCustomers } from '../src/features/entry/investingBenchmarks.ts';
import { investingMarketBriefPdf } from '../src/features/entry/investingMarketBriefPdf.ts';
import { investingBenchmarksWorkbook } from '../src/features/entry/investingBenchmarksWorkbook.ts';
import { NYC_SOURCES } from '../src/features/nyc/sources.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

test('boroughs link to local plans and dated evidence, with household shares and margins in distinct units', async () => {
  const report = investingBenchmarksWorkbook();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildSelectionWorkbook(report));
  const sheet = workbook.getWorksheet('NYC boroughs');
  assert.match(sheet.getCell('A3').value, /2025 ACS.*all households.*percentage points.*demand for a paid app/);
  assert.equal(sheet.conditionalFormattings[0].ref, 'B6:B10');
  assert.equal(sheet.conditionalFormattings[0].rules[0].cfvo[1].value, 1);
  assert.deepEqual(report.sheets[0].editableColumns, [6]);
  const links = workbook.getWorksheet('Sources').getColumn(2).values;
  for (const source of [cellularSource, NYC_SOURCES.acsPrecision, ...boroughMarketEvidence.map(item => item.source)]) {
    assert.ok(links.some(link => link?.text === source.title && link.hyperlink === source.url), source.title);
  }
  const householdFigures = {
    bronx: [20.1, 1.2], brooklyn: [14.1, 0.8], manhattan: [14.5, 1.0], queens: [18.7, 0.9], 'staten-island': [16.2, 2.0],
  };
  assert.deepEqual(boroughMarketEvidence.map(item => item.id).sort(), Object.keys(householdFigures).sort());
  for (const [index, item] of boroughMarketEvidence.entries()) {
    const row = sheet.getRow(index + 6);
    const [share, margin] = householdFigures[item.id];
    assert.equal(row.getCell(1).text, item.name);
    assert.equal(row.getCell(1).hyperlink, 'https://flowworkshop.vercel.app/nyc/investing/launch-plans/' + item.id);
    assert.equal(row.getCell(2).value, share / 100);
    assert.equal(row.getCell(2).numFmt, '0.0%');
    assert.equal(row.getCell(3).value, margin);
    assert.equal(row.getCell(3).numFmt, '"±"0.0" pp"');
    assert.equal(row.getCell(4).text, item.period);
    assert.equal(row.getCell(4).hyperlink, item.source.url);
    assert.equal(row.getCell(5).value, item.finding);
    assert.equal(row.getCell(6).value, item.check);
    assert.equal(row.getCell(7).value, null);
  }
});

test('investing benchmark tabs keep event counts and company revenue separate with sourced annual changes', async () => {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildSelectionWorkbook(investingBenchmarksWorkbook()));
  assert.deepEqual(workbook.worksheets.map(sheet => sheet.name),
    ['NYC boroughs', 'Household investing', 'Paying customers', 'Delegates', 'Companies', 'Introductions', 'Subscriptions', 'Sources']);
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
  const ownership = workbook.getWorksheet('Household investing');
  const paid = workbook.getWorksheet('Paying customers');
  assert.deepEqual(ownership.getColumn(2).values.slice(6), [.38, .36, .34]);
  assert.equal(ownership.getCell('B6').numFmt, '0%');
  assert.equal(ownership.conditionalFormattings[0].rules[0].cfvo[1].value, 1);
  assert.deepEqual(paid.getColumn(2).values.slice(6), [10400, 12000]);
  for (const ref of ['B6', 'B7']) assert.match(paid.getCell(ref).numFmt, /Over/);
  assert.equal(paid.getCell('C7').value, null, 'Reported thresholds cannot support a growth calculation');
  for (const series of [ownershipBenchmark, payingCustomers]) {
    for (const source of series.sources) {
      assert.ok(sources.getColumn(2).values.some(cell => cell?.hyperlink === source.url));
      assert.ok(benchmarkText().join('\n').includes(source.url));
    }
  }
});

test('the two-page investing brief keeps the selected borough pilot and primary source links', () => {
  const pdf = Buffer.from(investingMarketBriefPdf('/nyc/investing/pilot/queens')).toString('latin1');
  assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 2);
  assert.ok(pdf.includes('https://flowworkshop.vercel.app/nyc/investing/pilot/queens'));
  for (const series of [...investingBenchmarks, ownershipBenchmark, payingCustomers]) {
    for (const link of series.sources) assert.ok(pdf.includes(link.url), link.url);
  }
});
