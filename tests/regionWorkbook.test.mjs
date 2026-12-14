import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { releasedCities } from '../src/data/cityReleases.ts';
import { marketRegions } from '../src/data/marketRegions.ts';
import { buildShortlistWorkbook } from '../src/features/entry/shortlistWorkbook.ts';

async function open(ids, region) {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildShortlistWorkbook(ids, region));
  return book;
}

test('regional Excel reports keep each published city in order and use public headings', async () => {
  assert.deepEqual(new Set(marketRegions.map(region => region.name)), new Set(['World', ...releasedCities.map(city => city.region)]));
  for (const { name, ids } of marketRegions) {
    const book = await open(ids, name);
    const title = 'Flow  /  ' + name + ' markets';
    const subtitle = ids.length + (ids.length === 1 ? ' city' : ' cities') + ' · Local demand, spending and competitors';
    assert.equal(book.title, title);
    assert.equal(book.subject, subtitle);
    assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Tracker', 'Progress', 'Opportunities', 'Market data', 'Competitors', 'Sources']);
    for (const sheet of book.worksheets) {
      assert.equal(sheet.getCell('A1').text, title);
      assert.doesNotMatch(sheet.getCell('A2').text + sheet.getCell('A3').text, /saved|shortlist/i);
    }
    const [tracker, progress, ...research] = book.worksheets;
    const names = ids.map(id => releasedCities.find(city => city.id === id).name);
    assert.equal(tracker.getCell('A2').text, subtitle);
    assert.deepEqual(tracker.getColumn(1).values.slice(6).map(link => link.text), names);
    for (const sheet of research) assert.deepEqual([...new Set(sheet.getColumn(1).values.slice(6))], names);
    const opportunities = book.getWorksheet('Opportunities');
    assert.deepEqual(opportunities.getColumn(1).values.slice(6), names.flatMap(name => [name, name, name]));
    assert.equal(opportunities.autoFilter, 'A5:H' + (5 + 3 * ids.length));
    assert.equal(tracker.getCell('D6').dataValidation.type, 'list');
    assert.equal(progress.getCell('B6').result, ids.length);
    assert.ok(progress.getCell('B6').formula.includes('Tracker!$D$6:$D$' + (5 + ids.length)));
  }
});

test('regional labels require exact membership and order while saved guides keep their original wording', async () => {
  const { ids } = marketRegions.find(region => region.name === 'Asia');
  for (const [selection, name] of [
    [ids, 'World'], [ids, ''], [ids, 'Unknown'], [ids.slice(1), 'Asia'],
    [[...ids].reverse(), 'Asia'], [['london', ...ids.slice(1)], 'Asia'],
  ]) await assert.rejects(buildShortlistWorkbook(selection, name));
  const saved = await open(['tokyo', 'london']);
  assert.equal(saved.title, 'Flow  /  Saved cities');
  assert.equal(saved.subject, 'Tokyo · London');
  assert.equal(saved.getWorksheet('Tracker').getCell('A2').text, 'Your market follow-up');
  assert.match(saved.getWorksheet('Tracker').getCell('A3').text, /Changes stay in this file/);
});
