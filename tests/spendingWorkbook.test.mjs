import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityDataWorkbook } from '../src/features/cities/cityDataWorkbook.ts';
import { marketSignals } from '../src/features/cities/marketSignals/index.ts';
import { comparisonResearch } from '../src/features/commerce/comparisonResearch.ts';
import { comparisonWorkbook } from '../src/features/commerce/comparisonWorkbook.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

async function openWorkbook(report) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildSelectionWorkbook(report));
  return workbook;
}

const formats = {
  change: '+0.0%;-0.0%;0.0%', share: '0.0%', ratio: '0.00"×"',
  points: '+0.0" pp";-0.0" pp";0.0" pp"', difference: '+#,##0;-#,##0;0',
};

function checkMarket(sheet, { points, insight, unit, scaleMax }) {
  const { numerator, denominator, kind, label } = insight;
  const base = denominator === undefined ? points.reduce((sum, point) => sum + point.value, 0)
    : points.find(point => point.label === denominator).value;
  const last = 5 + points.length;
  const amounts = `$B$6:$B$${last}`;
  const match = name => `--(($A$6:$A$${last}&"")="${name.replaceAll('"', '""')}")`;
  const subtract = kind === 'points' || kind === 'difference';
  assert.equal(sheet.getCell('B5').value, unit);
  assert.equal(sheet.getCell('C5').value, 'Your notes');
  assert.ok(sheet.getCell('D5').text.includes(label), label);
  assert.equal(sheet.conditionalFormattings[0].ref, 'B6:B' + last);
  assert.equal(sheet.conditionalFormattings[0].rules[0].type, 'dataBar');
  assert.equal(sheet.autoFilter, 'A5:D' + last);
  assert.equal(points.filter(point => point.label === numerator).length, 1);
  for (const [index, point] of points.entries()) {
    const row = index + 6;
    assert.equal(sheet.getCell('A' + row).value, point.label);
    assert.equal(sheet.getCell('B' + row).value, point.value);
    assert.equal(sheet.getCell('C' + row).value, null);
    assert.equal(sheet.getCell('C' + row).fill.fgColor.argb, 'FFFFF1CC');
    const cell = sheet.getCell('D' + row);
    if (point.label !== numerator) {
      assert.equal(cell.value, null);
      continue;
    }
    const expected = subtract ? point.value - base : point.value / base - (kind === 'change' ? 1 : 0);
    assert.ok(Math.abs(cell.result - expected) < 1e-10, sheet.name + ' ' + label);
    assert.equal(cell.numFmt, formats[kind]);
    assert.match(cell.formula, /^IFERROR\(.*,"n\.a\."\)$/);
    assert.ok(cell.formula.includes(`(A${row}&"")="${numerator.replaceAll('"', '""')}"`));
    for (const item of points) assert.ok(cell.formula.includes(`SUMPRODUCT(${match(item.label)})=1`));
    assert.ok(cell.formula.includes(`COUNT(${amounts})=${points.length}`));
    assert.ok(cell.formula.includes(`MIN(${amounts})>=0`));
    if (kind === 'points') assert.ok(cell.formula.includes(`MAX(${amounts})<=100`));
    if (kind === 'difference') {
      assert.ok(cell.formula.includes(`MAX(${amounts})<=${scaleMax}`));
      assert.ok(cell.formula.includes(`SUMPRODUCT(--(MOD(${amounts},1)<>0))=0`));
    }
    const reference = denominator === undefined ? `SUM(${amounts})` : `SUMPRODUCT(${match(denominator)},${amounts})`;
    assert.equal(cell.formula.includes(reference + '>0'), !subtract);
    assert.ok(cell.formula.includes(`B${row}${subtract ? '-' : '/'}${reference}${kind === 'change' ? '-1' : ''},`));
  }
}

test('all demand and spending tabs keep their points, notes and bars alongside one live comparison', async () => {
  for (const { id } of releasedCities) {
    const workbook = await openWorkbook(cityDataWorkbook(id, ['demand', 'spending']));
    checkMarket(workbook.getWorksheet('Demand'), marketSignals[id].demand);
    checkMarket(workbook.getWorksheet('Spending'), marketSignals[id].spending);
  }
});

test('two-city demand and spending calculations use only their own city, even when periods and units differ', async () => {
  for (let i = 0; i < releasedCities.length; i += 2) {
    const pair = { first: releasedCities[i].id, second: releasedCities[(i + 1) % releasedCities.length].id };
    for (const topic of ['demand', 'spending']) {
      const research = comparisonResearch(pair, topic);
      const workbook = await openWorkbook(comparisonWorkbook(research));
      for (const city of research.cities) checkMarket(workbook.getWorksheet(city.name), city.series);
    }
  }
});

test('reordered rows use the numerator on its new row and match the comparison label literally', async () => {
  const research = comparisonResearch({ first: 'auckland', second: 'london' }, 'spending');
  const city = research.cities[0];
  const { insight, points } = city.series;
  const numerator = 'Latest "June" ?';
  const denominator = 'Prior "June" *';
  city.series = {
    ...city.series, insight: { ...insight, numerator, denominator },
    points: [...points].reverse().map(point => ({
      ...point, label: point.label === insight.denominator ? denominator : point.label === insight.numerator ? numerator : point.label,
    })),
  };
  const report = comparisonWorkbook(research);
  assert.deepEqual(report.sheets[1].editableColumns, [2]);
  const book = await openWorkbook(report);
  checkMarket(book.getWorksheet(city.name), city.series);
});

test('competition and population sheets retain their existing columns', () => {
  const pair = { first: 'london', second: 'tokyo' };
  const city = cityDataWorkbook(pair.first, ['competition']);
  const rivals = comparisonWorkbook(comparisonResearch(pair, 'competitors'));
  for (const sheet of [city.sheets[0], ...rivals.sheets.slice(1, 3)]) {
    assert.equal(sheet.columns.length, 3);
    assert.deepEqual(sheet.editableColumns, [2]);
    assert.ok(sheet.rows.every(row => row.length === 3));
  }
  const [population] = comparisonWorkbook(comparisonResearch(pair, 'demographics')).sheets;
  assert.deepEqual(population.columns, ['City', 'Coverage', 'Year', 'Residents', 'Your notes']);
  assert.deepEqual(population.editableColumns, [4]);
});
