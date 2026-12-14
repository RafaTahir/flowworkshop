import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { strFromU8, unzipSync } from 'fflate';
import { releasedCities } from '../src/data/cityReleases.ts';
import { addEvidence, buildWorkbookSample } from '../src/features/commerce/workbookEvidence.ts';

test('the printed sample fits one page wide and repeats the heading on additional pages', async () => {
  const bytes = await buildWorkbookSample();
  const xml = strFromU8(unzipSync(bytes)['xl/worksheets/sheet1.xml']);
  assert.match(xml, /<pageSetup [^>]*fitToWidth="1"[^>]*fitToHeight="0"/);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  const page = book.getWorksheet('Sample evidence');
  assert.equal(page.pageSetup.orientation, 'landscape');
  assert.equal(page.pageSetup.paperSize, 9);
  assert.equal(page.pageSetup.printTitlesRow, '1:4');
  assert.equal(page.pageSetup.printArea, 'A1:G' + page.rowCount);
  assert.ok(page.pageSetup.margins.left + page.pageSetup.margins.right <= .7);
  assert.match(page.headerFooter.oddFooter, /New York City.*London.*&P.*&N/);
  assert.ok(page.columns.reduce((sum, column) => sum + column.width, 0) <= 155);
  assert.ok(page.getCell('D5').font.size >= 11);
  assert.ok(page.getCell('G5').hyperlink.startsWith('https://'));
});

test('all cities have room for wrapped findings without hitting the row height limit', t => {
  const book = new ExcelJS.Workbook();
  addEvidence(book, releasedCities.map(city => city.id), true);
  const page = book.worksheets[0];
  const longest = [];
  for (let i = 5; i <= page.rowCount; i++) {
    const row = page.getRow(i);
    assert.ok(row.height < 400, row.getCell(3).text);
    row.eachCell((cell, column) => {
      assert.ok(cell.alignment.wrapText);
      assert.ok(row.height >= Math.ceil(cell.text.length / page.getColumn(column).width) * 15, cell.address);
    });
    longest.push({ height: row.height, city: row.getCell(1).text, title: row.getCell(3).text });
  }
  for (const { height, city, title } of longest.sort((a, b) => b.height - a.height).slice(0, 3)) {
    t.diagnostic(`${height} pt · ${city} · ${title}`);
  }
});
