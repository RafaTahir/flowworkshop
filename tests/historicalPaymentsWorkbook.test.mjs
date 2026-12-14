import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { dividendPurification } from '../src/features/entry/dividendPurification.ts';
import { historicalPaymentsWorkbook } from '../src/features/entry/historicalPaymentsWorkbook.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

test('each historical share preset opens with the correct payment inputs and cent totals', async () => {
  assert.deepEqual(historicalPaymentsWorkbook(), historicalPaymentsWorkbook(100));
  assert.throws(() => historicalPaymentsWorkbook(42), /sample share count/);
  for (const [shares, hlal, spus] of [
    [10, [.96, .05], [.78, .01]],
    [100, [9.60, .48], [7.80, .13]],
    [500, [48, 2.40], [39, .65]],
  ]) {
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await buildSelectionWorkbook(historicalPaymentsWorkbook(shares)));
    assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Examples', 'Sources']);
    const sheet = book.getWorksheet('Examples');
    assert.equal(sheet.autoFilter, 'A5:I7');
    assert.match(sheet.getCell('A3').text, /HLAL.*per share.*SPUS.*three dividends before rounding.*different quarters.*same shares were eligible/);
    assert.deepEqual(sheet.getRow(6).values.slice(1, 8), [
      'HLAL', 'Q3 2026 · Paid September 25, 2026', shares, 1, .096, .0048, '—',
    ]);
    assert.deepEqual(sheet.getRow(7).values.slice(1, 8), [
      'SPUS', 'Q2 2026 · Paid April 27, May 28 and June 26, 2026', shares, 3, .026, '—', .0166,
    ]);
    for (const address of ['E6', 'E7', 'F6']) assert.equal(sheet.getCell(address).numFmt, '"$"0.0000');
    assert.equal(sheet.getCell('G7').numFmt, '0.00%');
    for (const [n, expected] of [[6, hlal], [7, spus]]) {
      assert.deepEqual(['H', 'I'].map(column => sheet.getCell(column + n).result), expected);
      const input = sheet.getCell('C' + n);
      assert.equal(input.fill.fgColor.argb, 'FFFFF1CC');
      assert.equal(input.dataValidation.type, 'whole');
      assert.equal(input.dataValidation.operator, 'greaterThanOrEqual');
      assert.deepEqual(input.dataValidation.formulae, [0]);
      for (const column of ['H', 'I']) {
        const cell = sheet.getCell(column + n);
        assert.equal(cell.numFmt, '"$"#,##0.00');
        assert.equal(cell.formula.match(/ROUND\(/g).length, 1);
        assert.match(cell.formula, /^IFERROR\(.*"Check inputs"\),"Check inputs"\)$/);
        for (const guard of [`COUNT(C${n}:E${n})=3`, `C${n}>=0`, `INT(C${n})=C${n}`, n === 6 ? 'D6=1,E6=0.096' : 'D7=3,E7=0.026']) {
          assert.ok(cell.formula.includes(guard));
        }
        assert.doesNotMatch(cell.formula, n === 6 ? /\$|\b[A-I]7\b/ : /\$|\b[A-I]6\b/);
      }
      assert.ok(sheet.getCell('H' + n).formula.includes(`ROUND(C${n}*D${n}*E${n},2)`));
    }
    assert.match(sheet.getCell('I6').formula, /ISNUMBER\(F6\),F6=0\.0048.*ROUND\(C6\*F6,2\)/);
    assert.match(sheet.getCell('I7').formula, /ISNUMBER\(G7\),G7=0\.0166.*ROUND\(C7\*D7\*E7\*G7,2\)/);
    const sources = book.getWorksheet('Sources');
    assert.equal(sources.autoFilter, 'A5:D11');
    let row = 6;
    for (const example of dividendPurification.examples) {
      for (const source of example.sources) {
        assert.deepEqual(sources.getRow(row++).values.slice(1), [
          example.title, example.period, example.responsibility, { text: source.title, hyperlink: source.url },
        ]);
      }
    }
    assert.equal(row, 12);
  }
});
