import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { comparisonWorkbook } from '../src/features/cities/localMarkets/comparisonWorkbook.ts';
import { localSources, markets, nearbySeries, observations } from '../src/features/cities/localMarkets/data.ts';
import { pairPath } from '../src/features/cities/localMarkets/pairSelection.ts';
import { summaryFirstDataRow } from '../src/lib/selectionWorkbook.ts';

test('every city workbook keeps the pair, units, provenance and blank field test', async () => {
  for (const [city, data] of Object.entries(markets)) {
    const first = data.places.length - 1;
    const url = 'https://flowworkshop.vercel.app' + pairPath({ city, first, second: 0 });
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await comparisonWorkbook(city, first, 0, url));
    assert.deepEqual(book.worksheets.map(s => s.name), ['Comparison', 'Field test', 'Sources']);
    const [summary, field, links] = book.worksheets;
    const research = [...observations(data), ...nearbySeries(city)];
    assert.equal(summary.getCell('B5').value, data.places[first][0]);
    assert.equal(summary.getCell('C5').value, data.places[0][0]);
    for (const [i, series] of research.entries()) {
      const row = summary.getRow(i + 6);
      assert.equal(row.getCell(1).value, series.label);
      assert.equal(row.getCell(2).value, series.values[first] ?? 'Unavailable');
      assert.equal(row.getCell(3).value, series.values[0] ?? 'Unavailable');
      assert.equal(row.getCell(5).value, series.period);
      if (series.qualifiers?.[first]) assert.equal(row.getCell(6).value, series.qualifiers[first]);
    }
    const sources = new Set(links.getRows(6, links.rowCount - 5).map(row => row.getCell(3).hyperlink));
    for (const source of localSources(city)) assert.ok(sources.has(source.url), source.url);
    for (let n = 6; n <= 13; n++) {
      for (const c of ['C', 'D', 'E', 'F']) {
        const input = field.getCell(c + n);
        assert.equal(input.value, null);
        assert.equal(input.dataValidation.type, 'whole');
      }
      const status = field.getCell('G' + n).formula;
      assert.ok(status.includes('D' + n + '>C' + n) && status.includes('F' + n + '>E' + n));
      assert.ok(status.includes('Enter all counts') && status.includes('Matched'));
    }
    const row = summaryFirstDataRow(research.length);
    for (const i of [row, row + 1]) {
      assert.equal(summary.getCell('D' + i).formula, 'IF(E' + i + '=0,"",C' + i + '/B' + i + ')');
      assert.equal(summary.getCell('D' + i).numFmt, '0.0%');
      assert.ok(summary.getCell('B' + i).formula.includes('SUMIF('));
      assert.match(summary.getCell('E' + i).formula, /COUNTIF\(.+Matched/);
    }
  }
});

test('a pair must have two distinct valid locations', async () => {
  for (const pair of [[0, 0], [1, 400], [-1, 0], [1, 1.25]]) {
    await assert.rejects(comparisonWorkbook('new-york', ...pair, ''), RangeError);
  }
});
