import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { GLOBE_CITIES } from '../src/data/globeCities.ts';
import { buildActionPlan } from '../src/features/entry/actionPlan.ts';
import { actionPlanWorkbook } from '../src/features/entry/actionPlanWorkbook.ts';
import { buildBoroughInvestingPlan } from '../src/features/entry/boroughInvestingPlan.ts';
import { boroughInvestingPlanPath } from '../src/features/entry/boroughInvestingRoute.ts';
import { actionStepIds } from '../src/features/entry/planMetadata.ts';
import { atlasPath, boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { NYC_SECTORS } from '../src/features/nyc/sectors.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

const base = 'https://flowworkshop.vercel.app';
const nyc = GLOBE_CITIES.find(city => city.id === 'new-york');
const cities = GLOBE_CITIES.map(city => [buildActionPlan(city, 'all', 'All industries'), base + '/#/entry/' + city.id]);
const sectors = NYC_SECTORS.map(({ code, title }) => [buildActionPlan(nyc, code, title), base + '/#/entry/new-york?industry=' + code]);
const boroughs = boroughGeography.map(({ id }) => [buildBoroughInvestingPlan(id), base + boroughInvestingPlanPath(id)]);
const partial = ['alternatives', 'requirements', 'pilot'];
// Ignore worksheet quoting and fixed columns, but preserve absolute row anchors.
const clean = cell => cell.formula.replace(/['\s]/g, '').replace(/\$([ACD])(?=\d)/g, '$1');

test('each city, NYC industry and borough exports its own tasks, progress, evidence and links', () => {
  for (const [plan, url] of [...cities, ...sectors, ...boroughs]) {
    const report = actionPlanWorkbook(plan, partial, url);
    assert.deepEqual(report.sheets.map(s => s.name), ['Milestones', 'Tasks', 'Evidence', 'Sources'], url);
    const [milestones, tasks, evidence, sources] = report.sheets;
    const expected = plan.phases.flatMap(p => p.steps.map(step =>
      [p.day, step.title, step.detail, null, null, partial.includes(step.id) ? 'Done' : 'Not started', null]));
    assert.deepEqual(tasks.rows, expected, url);
    assert.deepEqual(milestones.rows.slice(0, 3).map(([day, title, done, total, share, outcome]) =>
      [day, title, done.result, total.result, share.result, outcome]),
    plan.phases.map((p, i) => [p.day, p.title, [1, 2, 0][i], 2, [.5, 1, 0][i], p.deliverable]), url);
    const links = new Set(sources.rows.flat().map(cell => cell?.hyperlink ?? cell));
    assert.ok(links.has(url), url);
    if (plan.tools) {
      const borough = url.split('/').pop();
      assert.ok(links.has(base + atlasPath({ borough, layer: 'finance' })), borough);
      assert.ok(links.has(base + '/nyc/investing/paid-pilots/' + borough));
      assert.equal([...links].filter(link => typeof link === 'string' && link.endsWith('.pdf') && link.includes(borough)).length, 3);
    }
    for (const item of plan.findings) {
      assert.ok(evidence.rows.some(row => row.includes(item.reading) && row.includes(item.period)), item.title);
      for (const source of [item, ...(item.relatedSources ?? [])]) assert.ok(links.has(source.url), source.url);
    }
  }
});

test('Excel downloads use editable statuses and day-based formulas that support sorting either sheet', async () => {
  const london = cities.find(([, url]) => url.endsWith('/london'));
  const finance = sectors.find(([, url]) => url.endsWith('industry=52'));
  for (const [[plan, url], completed] of [[london, []], [finance, partial], [boroughs[0], actionStepIds]]) {
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await buildSelectionWorkbook(actionPlanWorkbook(plan, completed, url)));
    const tasks = book.getWorksheet('Tasks');
    const milestones = book.getWorksheet('Milestones');
    assert.equal(tasks.autoFilter, 'A5:G11');
    assert.equal(milestones.autoFilter, 'A5:F8');
    const bars = milestones.conditionalFormattings[0];
    assert.equal(bars.ref, 'E6:E8');
    assert.equal(bars.rules[0].type, 'dataBar');
    assert.deepEqual(bars.rules[0].cfvo.map(stop => stop.value), [0, 1]);
    const steps = plan.phases.flatMap(p => p.steps);
    for (const [i, step] of steps.entries()) {
      const row = tasks.getRow(6 + i);
      const status = row.getCell(6);
      assert.equal(status.value, completed.includes(step.id) ? 'Done' : 'Not started');
      assert.equal(status.dataValidation.type, 'list');
      assert.deepEqual(status.dataValidation.formulae, ['"Not started,In progress,Blocked,Done"']);
      for (const col of [4, 5, 6, 7]) assert.equal(row.getCell(col).fill.fgColor.argb, 'FFFFF1CC');
    }
    for (const [i, phase] of plan.phases.entries()) {
      const n = i + 6;
      const done = phase.steps.filter(s => completed.includes(s.id)).length;
      const [count, total, share] = ['C', 'D', 'E'].map(col => milestones.getCell(col + n));
      assert.deepEqual([count.result, total.result, share.result], [done, 2, done / 2]);
      const day = 'Tasks!$A$6:$A$11,A' + n;
      assert.ok(clean(count).includes('COUNTIFS(') && clean(count).includes(day));
      assert.ok(clean(count).includes('Tasks!$F$6:$F$11,"Done"'));
      assert.ok(clean(total).includes('COUNTIF(' + day + ')'));
      assert.ok(clean(share).includes('C' + n + '/D' + n));
      assert.match(share.numFmt, /%$/);
    }
  }
});
