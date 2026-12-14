import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { strFromU8, unzipSync } from 'fflate';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';
import { CITIES, FACTORS, METHODOLOGY, createPlannerState, getProfileContext } from '../src/services/entryPlanner.ts';
import { entryGeography } from '../src/services/entryResearchScope.ts';
import { entryPlannerWorkbook } from '../src/services/seaWorkbooks.ts';

const today = '2026-12-15';
const state = createPlannerState();
state.profile.businessDescription = 'Kedai kopi · مقهى · 咖啡店';
state.profile.runwayMonths = 0;
for (const city of CITIES) {
  for (const factor of FACTORS) {
    state.evidence[city.id][factor.id] = {
      rating: city.id === 'jakarta' ? 4 : 1,
      note: (city.id === 'jakarta' ? 'Riset pribadi' : 'Pribadong tala') + '\n本地需求 · ملاحظات · ' + factor.label,
      sourceUrl: city.sources.at(-1).url, observedOn: today, profileContext: getProfileContext(state.profile),
    };
  }
}

test('one-city notebooks preserve the shared profile, scores, notes and only the selected city’s geography and links', async () => {
  for (const city of CITIES) {
    const other = CITIES.find(item => item !== city);
    const bytes = await buildSelectionWorkbook(entryPlannerWorkbook(state, today, city.id));
    const xml = Object.entries(unzipSync(bytes)).filter(([path]) => /\.(xml|rels)$/.test(path))
      .map(([, data]) => strFromU8(data)).join('\n');
    assert.doesNotMatch(xml, new RegExp(other.name, 'i'));
    assert.ok(!xml.includes(state.evidence[other.id].demand.note.split('\n')[0]));
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(bytes);
    assert.equal(book.title, city.name + ' research notebook');
    assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Profile', 'Assessment summary', 'Evidence']);
    const [profile, summary, evidence] = book.worksheets;
    assert.equal(profile.getCell('B9').value, state.profile.businessDescription);
    assert.equal(profile.getCell('B10').value, 0);
    assert.ok(summary.getCell('A3').text.includes(entryGeography[city.id]));
    assert.ok(summary.getCell('A3').text.includes(METHODOLOGY));
    assert.equal(summary.autoFilter, 'A5:D6');
    assert.deepEqual(summary.getRow(6).values.slice(1), [city.name, 5, city.id === 'jakarta' ? 75 : 0, today]);
    assert.equal(evidence.autoFilter, 'A5:H10');
    for (const [i, { id, label, weight }] of FACTORS.entries()) {
      const item = state.evidence[city.id][id];
      const row = evidence.getRow(6 + i);
      assert.deepEqual(row.values.slice(1, 6), [city.name, label, weight, item.rating, item.note]);
      assert.equal(row.getCell(6).hyperlink, item.sourceUrl);
      assert.equal(row.getCell(7).text, item.observedOn);
      assert.match(row.getCell(8).text, /Complete, recent/);
      for (const column of [4, 5, 6, 7]) assert.equal(row.getCell(column).fill.fgColor.argb, 'FFFFF1CC');
    }
  }
});

test('omitted scope keeps the original two-city notebook and unknown scopes cannot export it', () => {
  const report = entryPlannerWorkbook(state, today);
  assert.deepEqual(report, entryPlannerWorkbook(state, today, 'both'));
  assert.equal(report.title, 'City research notebook');
  assert.deepEqual(report.sheets[1].rows, [['Jakarta', 5, 75, today], ['Manila', 5, 0, today]]);
  assert.equal(report.sheets[2].rows.length, 10);
  for (const scope of ['', 'unknown', null]) assert.throws(() => entryPlannerWorkbook(state, today, scope), RangeError);
});
