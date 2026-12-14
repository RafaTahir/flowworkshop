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

function checkSpending(sheet, { points, insight, unit }) {
  const { numerator, denominator, kind, label } = insight;
  const base = denominator === undefined ? points.reduce((sum, point) => sum + point.value, 0)
    : points.find(point => point.label === denominator).value;
  const last = 5 + points.length;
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
    const cell = sheet.getCell('D' + row);
    if (point.label !== numerator) {
      assert.equal(cell.value, null);
      continue;
    }
    const expected = point.value / base - (kind === 'change' ? 1 : 0);
    assert.ok(Math.abs(cell.result - expected) < 1e-10, sheet.name + ' ' + label);
    assert.equal(cell.numFmt, { change: '+0.0%;-0.0%;0.0%', share: '0.0%', ratio: '0.00"×"' }[kind]);
    assert.match(cell.formula, /^IFERROR\(.*,"n\.a\."\)$/);
    assert.ok(cell.formula.includes(`COUNT(B${row})=1`));
    assert.ok(cell.formula.includes(`B${row}/`));
    assert.ok(cell.formula.includes(`$B$6:$B$${last}`));
    if (denominator === undefined) {
      assert.equal(kind, 'share');
      assert.ok(cell.formula.includes(`COUNT($B$6:$B$${last})=${points.length}`));
      assert.ok(cell.formula.includes(`/SUM($B$6:$B$${last})`));
    } else {
      assert.ok(cell.formula.includes(`$A$6:$A$${last}`));
      assert.ok(cell.formula.includes('"' + denominator.replaceAll('"', '""') + '"'));
      assert.equal(cell.formula.includes('-1,'), kind === 'change');
    }
  }
}

test('each spending tab keeps the original points, notes and bars alongside one live comparison', async () => {
  for (const { id } of releasedCities) {
    const workbook = await openWorkbook(cityDataWorkbook(id, ['spending']));
    checkSpending(workbook.getWorksheet('Spending'), marketSignals[id].spending);
  }
});

test('two-city spending calculations use only their own city, even when periods and units differ', async () => {
  for (let i = 0; i < releasedCities.length; i += 2) {
    const pair = { first: releasedCities[i].id, second: releasedCities[(i + 1) % releasedCities.length].id };
    const research = comparisonResearch(pair, 'spending');
    const workbook = await openWorkbook(comparisonWorkbook(research));
    for (const city of research.cities) checkSpending(workbook.getWorksheet(city.name), city.series);
  }
});

test('reordered rows use the numerator on its new row and match the comparison label literally', async () => {
  const research = comparisonResearch({ first: 'auckland', second: 'london' }, 'spending');
  const city = research.cities[0];
  const { insight, points } = city.series;
  const denominator = 'Prior "June" *';
  city.series = {
    ...city.series, insight: { ...insight, denominator },
    points: [...points].reverse().map(point => point.label === insight.denominator ? { ...point, label: denominator } : point),
  };
  const report = comparisonWorkbook(research);
  assert.deepEqual(report.sheets[1].editableColumns, [2]);
  const book = await openWorkbook(report);
  checkSpending(book.getWorksheet(city.name), city.series);
});

test('demand and competition remain three-column observations in both exports', () => {
  const pair = { first: 'london', second: 'tokyo' };
  const city = cityDataWorkbook(pair.first, ['demand', 'competition']);
  const sheets = city.sheets.slice(0, 2);
  for (const topic of ['demand', 'competitors']) {
    sheets.push(...comparisonWorkbook(comparisonResearch(pair, topic)).sheets.slice(1, 3));
  }
  for (const sheet of sheets) {
    assert.equal(sheet.columns.length, 3);
    assert.deepEqual(sheet.editableColumns, [2]);
    assert.ok(sheet.rows.every(row => row.length === 3));
  }
});
