import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { comparisonResearch, comparisonTopics } from '../src/features/commerce/comparisonResearch.ts';
import { comparisonWorkbook } from '../src/features/commerce/comparisonWorkbook.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

test('comparison workbooks keep selected cities, observations, scales and sources together', async () => {
  const pair = { first: 'nairobi', second: 'london' };
  for (const { key } of comparisonTopics) {
    const research = comparisonResearch(pair, key);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await buildSelectionWorkbook(comparisonWorkbook(research)));
    const sources = book.getWorksheet('Sources');
    const expected = research.cities.flatMap(city => city.sources.map(source => [city.name, source.url]));
    assert.deepEqual(sources.getRows(6, sources.rowCount - 5).map(row =>
      [row.getCell(1).value, row.getCell(2).hyperlink]), expected, key);

    if (key === 'demographics') {
      const sheet = book.getWorksheet('Population');
      const records = research.cities.flatMap(city => city.series.points.map(point =>
        [city.name, Number(point.label), point.value]));
      assert.deepEqual(sheet.getRows(6, records.length).map(row =>
        [row.getCell(1).value, row.getCell(3).value, row.getCell(4).value]), records);
      assert.equal(sheet.conditionalFormattings[0].ref, 'D6:D' + (5 + records.length));
    } else if (key === 'regulations') {
      assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Regulations', 'Sources']);
      assert.equal(book.getWorksheet('Regulations').getCell('C7').value, research.cities[1].finding.detail);
    } else if (key === 'opportunity') {
      const sheet = book.getWorksheet('Pilot ideas');
      assert.equal(sheet.getCell('D6').value, research.cities[0].pilot.test);
      assert.equal(sheet.getCell('E6').value, null);
      assert.notEqual(sheet.getCell('E6').fill.fgColor.argb, sheet.getCell('D6').fill.fgColor.argb);
    } else {
      for (const { name, series } of research.cities) {
        const sheet = book.getWorksheet(name);
        assert.equal(sheet.getCell('B5').value, series.unit);
        assert.deepEqual(sheet.getRows(6, series.points.length).map(row => row.getCell(2).value),
          series.points.map(point => point.value));
        assert.equal(sheet.conditionalFormattings[0].rules[0].type, 'dataBar');
      }
      if (key === 'competitors') {
        assert.equal(book.getWorksheet('Offers').getCell('B6').hyperlink, research.cities[0].rivals[0].source.url);
      }
    }
  }
});
