import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';
import { createPlannerState } from '../src/services/entryPlanner.ts';
import { createMarketPlans, updateMarketNextStep } from '../src/services/marketPlans.ts';
import { entryPlannerWorkbook, marketPlanWorkbook, marketShortlistWorkbook, queryResultsWorkbook } from '../src/services/seaWorkbooks.ts';

async function open(report) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildSelectionWorkbook(report));
  return workbook;
}

test('market workbooks retain selection, numerical observations, source links and local notes', async () => {
  const shortlist = await open(marketShortlistWorkbook(['thailand']));
  assert.equal(shortlist.getWorksheet('Market comparison').getCell('C6').value, 71702435);
  assert.equal(shortlist.getWorksheet('Market comparison').getCell('D6').value, 514944993833.5776);
  assert.equal(shortlist.getWorksheet('Market comparison').rowCount, 6);
  assert.match(shortlist.getWorksheet('Sources').getCell('B6').value.hyperlink, /gdp/);
  let plans = updateMarketNextStep(createMarketPlans(), 'thailand', 'Compare supplier quotes', '2026-12-01T00:00:00.000Z');
  plans = updateMarketNextStep(plans, 'singapore', 'Private unselected note');
  const plan = await open(marketPlanWorkbook(plans, ['thailand']));
  assert.equal(plan.getWorksheet('Next steps').rowCount, 6);
  assert.equal(plan.getWorksheet('Next steps').getCell('C6').value, 'Compare supplier quotes');
  assert.equal(plan.getWorksheet('Next steps').getCell('D6').value, '2026-12-01T00:00:00.000Z');
  assert.match(plan.getWorksheet('Source directory').getCell('B6').value.hyperlink, /boi.go.th/);
});

test('notebook and query exports preserve missing, zero and nested data as separate cell values', async () => {
  const state = createPlannerState();
  state.profile.runwayMonths = 0;
  const planner = await open(entryPlannerWorkbook(state, '2026-12-01'));
  assert.equal(planner.getWorksheet('Profile').getCell('B10').value, 0);
  assert.equal(planner.getWorksheet('Assessment summary').getCell('C6').value, null);
  assert.equal(planner.getWorksheet('Evidence').rowCount, 15);
  const result = await open(queryResultsWorkbook(['n', 'unknown', 'flag', 'json', 'text'], [{ n: 0, unknown: null, flag: false, json: { a: [1] }, text: '=1+2' }]));
  const row = result.getWorksheet('Results').getRow(6);
  assert.deepEqual([1, 2, 3, 4, 5].map(i => row.getCell(i).value), [0, null, 'false', '{"a":[1]}', '=1+2']);
});
