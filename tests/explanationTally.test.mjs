import assert from 'node:assert/strict';
import { test } from 'node:test';
import ExcelJS from 'exceljs';
import { explanationTallyFile } from '../src/features/entry/investingBenchmarks.ts';
import { explanationTallyWorkbook } from '../src/features/entry/explanationTallyWorkbook.ts';
import { comparisonCardFile, volunteerComparison } from '../src/features/entry/screeningExample.ts';
import { atlasPath, boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

test('citywide and borough explanation tallies keep the two display orders and choice counts separate', async () => {
  const scopes = [{ id: undefined, name: 'New York City' }, ...boroughGeography];
  const origin = 'https://flowworkshop.vercel.app';
  for (const { id, name } of scopes) {
    const file = explanationTallyFile(id);
    assert.equal(file.download, 'flow-nyc-explanations-' + (id ?? 'citywide') + '.xlsx');
    assert.equal(file.url, '/nyc/investing/examples/' + file.download);
    const report = explanationTallyWorkbook(id);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await buildSelectionWorkbook(report));
    assert.equal(book.title, 'Flow · ' + name + ' · Investing research');
    assert.deepEqual(book.worksheets.map(s => s.name), ['Tally', 'Field guide']);
    const [sheet, guide] = book.worksheets;
    assert.equal(sheet.autoFilter, undefined);
    assert.deepEqual(sheet.conditionalFormattings.map(format => format.ref), ['B10:C10', 'B11:C11', 'B12:C12']);
    for (const [column, reversed] of [['B', false], ['C', true]]) {
      const at = row => sheet.getCell(column + row);
      const card = reversed ? 'Card 02' : 'Card 01';
      const [first, second] = reversed ? ['Calculation', 'Summary'] : ['Summary', 'Calculation'];
      assert.equal(at(5).text.replace(/\s+/g, ' '), card + ' A · ' + first + ' / B · ' + second);
      for (const i of [6, 7, 8]) {
        assert.equal(at(i).value, null);
        assert.equal(at(i).fill.fgColor.argb, 'FFFFF1CC');
        assert.equal(at(i).dataValidation.type, 'whole');
        assert.equal(at(i).dataValidation.operator, 'greaterThanOrEqual');
        assert.deepEqual(at(i).dataValidation.formulae, [0]);
      }
      assert.match(at(9).formula, /IFERROR.*COUNTA.*ISNUMBER.*INT.*Check counts/);
      assert.equal(at(10).formula.includes(column + (reversed ? 7 : 6) + '/' + column + '$9'), true);
      assert.equal(at(11).formula.includes(column + (reversed ? 6 : 7) + '/' + column + '$9'), true);
      assert.ok(at(12).formula.includes(column + '8/' + column + '$9'));
      for (const i of [10, 11, 12]) {
        assert.equal(at(i).numFmt, '0.0%');
        assert.ok(at(i).formula.includes(column + '$9>0'));
      }
      assert.equal(at(13).hyperlink, origin + comparisonCardFile(reversed).url);
      assert.equal(at(13).text, card + ' · ' + first + ' first (PDF)');
      assert.deepEqual(guide.getCell(reversed ? 'C7' : 'C6').value, at(13).value);
    }
    assert.match(guide.getCell('A3').text, /separate copy for each location/);
    assert.match(guide.getCell('A3').text, /different group for the price exercise.*different fictional figures.*separate tally/);
    assert.match(guide.getCell('B6').text, /Card 01.*Card 02/);
    assert.equal(guide.getCell('B7').value, volunteerComparison.prompt);
    assert.equal(guide.getCell('C9').hyperlink, origin + (id ? atlasPath({ borough: id, layer: 'finance' }) : '/nyc/muslim-markets'));
    assert.match(guide.getCell('B8').value, /Leave out names/);
    assert.match(guide.getCell('B9').value, /willingness to pay/);
  }
});
