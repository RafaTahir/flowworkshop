import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { atlasLayers, atlasPath } from '../src/features/nyc/boroughAtlasRoute.ts';
import { atlasWorkbookFile } from '../src/features/nyc/atlasDownloads.ts';
import { boroughLayerNote } from '../src/features/nyc/boroughBrief.ts';
import { baruchMusaffa } from '../src/features/nyc/baruchScreeningPractice.ts';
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
    const evidence = book.getWorksheet('Local evidence');
    const readings = layer === 'finance' ? 5 : layer === 'affiliation' ? 1 : 0;
    assert.equal(Boolean(evidence), readings > 0);
    if (evidence) {
      assert.equal(evidence.autoFilter, 'A5:F' + (5 + readings));
      assert.equal(evidence.pageSetup.orientation, 'landscape');
      assert.equal(evidence.pageSetup.fitToWidth, 1);
      assert.match(evidence.getCell('A3').text, /anonymous group findings/);
    }
    let evidenceRow = 6;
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
      for (const item of note.localEvidence) {
        const reading = evidence.getRow(evidenceRow++);
        assert.deepEqual(reading.values.slice(1, 6), [
          borough.name, { text: item.title, hyperlink: item.sources[0].url }, item.period, item.finding, item.question,
        ]);
        assert.ok(reading.height < 409);
        assert.equal(reading.getCell(4).alignment.wrapText, true);
        assert.equal(reading.getCell(6).value, null);
        assert.equal(reading.getCell(6).fill.fgColor.argb, 'FFFFF1CC');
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
    assert.equal(evidenceRow - 6, readings);
    const column = n => data.getRows(6, 5).map(row => row.getCell(n).value);
    if (layer === 'affiliation') {
      assert.deepEqual(column(3), ['Below', 'Above', 'Below', 'Above', 'Below']);
      assert.ok(urls.includes(NYC_SOURCES.prriMethod.url));
      assert.equal(data.conditionalFormattings.length, 0);
      assert.equal(evidence.getCell('A6').text, 'Queens');
      assert.match(evidence.getCell('D6').text, /survey participants/);
    }
    if (layer === 'finance') {
      assert.deepEqual(column(2), [1, 1, 2, 2, 'Awaiting evidence']);
      const programs = book.getWorksheet('Programs');
      assert.equal(programs.rowCount, atlas.financeEvents.length + 5);
      const links = programs.getColumn(2).values.map(cell => cell?.hyperlink);
      assert.ok(baruchMusaffa.sources.every(source => urls.includes(source.url) && !links.includes(source.url)));
      const baruch = evidence.getRows(6, readings).find(row => row.getCell(2).text === baruchMusaffa.title);
      assert.equal(baruch.getCell(1).text, 'Manhattan');
      assert.match(baruch.getCell(3).text, /2024 recap.*2026 invitation/);
      assert.match(baruch.getCell(4).text, /invitation cannot confirm it took place/);
    }
    if (layer === 'schools') assert.deepEqual(column(2), [6, 8, 6, 8, 2]);
    if (layer === 'population') assert.equal(column(4).reduce((sum, n) => sum + n), 8584629);
  }
});
