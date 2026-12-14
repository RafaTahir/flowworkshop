import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { atlasLayers, atlasPath } from '../src/features/nyc/boroughAtlasRoute.ts';
import { atlasWorkbookFile } from '../src/features/nyc/atlasDownloads.ts';
import { boroughLayerNote } from '../src/features/nyc/boroughBrief.ts';
import { getNYCAtlasBrief, NYC_SOURCES } from '../src/features/nyc/index.ts';
import { boroughComparisonWorkbook } from '../src/features/nyc/boroughComparisonWorkbook.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

test('borough workbooks keep the selected topic, geography and sources after export', async () => {
  const atlas = getNYCAtlasBrief();
  assert.throws(() => boroughComparisonWorkbook('unknown'), /topic/);
  assert.equal(new Set(atlasLayers.map(layer => atlasWorkbookFile(layer).path)).size, 7);
  for (const layer of atlasLayers) {
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await buildSelectionWorkbook(boroughComparisonWorkbook(layer)));
    const data = book.getWorksheet('Boroughs');
    const checks = book.getWorksheet('Local checks');
    const urls = book.getWorksheet('Sources').getColumn(1).values.filter(cell => cell?.hyperlink).map(cell => cell.hyperlink);
    assert.ok(urls.length && urls.every(url => url.startsWith('https://')));
    assert.equal(urls.length, new Set(urls).size);
    assert.equal(checks.rowCount, 10);
    for (const [i, row] of atlas.activity.entries()) {
      const { borough, households } = row;
      const note = boroughLayerNote(row, layer, atlas);
      const cells = data.getRow(i + 6);
      const local = checks.getRow(i + 6);
      assert.equal(cells.getCell(1).text, borough.name);
      assert.equal(local.getCell(1).hyperlink, 'https://flowworkshop.vercel.app' + atlasPath({ borough: borough.id, layer }));
      assert.equal(local.getCell(2).value, borough.fips);
      assert.equal(local.getCell(3).text, note.question);
      assert.equal(local.getCell(4).text, note.limit);
      assert.equal(local.getCell(5).fill.fgColor.argb, 'FFFFF1CC');
      for (const source of [...note.sources, ...note.localEvidence.flatMap(item => item.sources)]) {
        assert.ok(urls.includes(source.url), source.title);
      }
      if (layer === 'households') {
        assert.equal(cells.getCell(4).value, households.broadbandPercent.estimate / 100);
        assert.equal(cells.getCell(6).value, households.cellularOnlyPercent.estimate / 100);
        assert.equal(cells.getCell(7).value, households.cellularOnlyPercent.marginOfError);
        assert.equal(cells.getCell(6).numFmt, '0.0%');
        assert.match(cells.getCell(7).numFmt, /pp/);
        assert.equal(book.getWorksheet('Household counts').getCell('F' + (i+6)).value, households.cellularOnlyHouseholds.estimate);
      }
      if (layer === 'restaurants') assert.deepEqual(cells.values.slice(2, 5), [row.restaurants, row.cateringGroup, row.grocery]);
      if (layer === 'counseling') assert.equal(cells.getCell(2).text, row.counseling.venue);
    }
    const column = n => data.getRows(6, 5).map(row => row.getCell(n).value);
    if (layer === 'affiliation') {
      assert.deepEqual(column(3), ['Below', 'Above', 'Below', 'Above', 'Below']);
      assert.ok(urls.includes(NYC_SOURCES.prriMethod.url));
      assert.equal(data.conditionalFormattings.length, 0);
    }
    if (layer === 'finance') {
      assert.deepEqual(column(2), [1, 1, 2, 2, 'Awaiting evidence']);
      assert.equal(book.getWorksheet('Programs').rowCount, atlas.financeEvents.length + 5);
    }
    if (layer === 'schools') assert.deepEqual(column(2), [6, 8, 6, 8, 2]);
    if (layer === 'population') assert.equal(column(4).reduce((sum, n) => sum + n), 8584629);
  }
});
