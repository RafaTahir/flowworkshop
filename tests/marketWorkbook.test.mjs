import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import { buildMarketWorkbook, buildWorkbookSample } from '../server/market-workbook.ts';
import { cityMarketEvidence } from '../src/features/cities/evidence/index.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';

test('a purchased pair receives a usable scorecard, evidence, budget and local pilot', async () => {
  const book = XLSX.read(await buildMarketWorkbook('nairobi', 'tokyo'), {type:'buffer', sheetStubs:true});
  assert.deepEqual(book.SheetNames, ['Decision scorecard', 'Market evidence', 'Pilot budget', '90-day pilot']);
  const score = book.Sheets[book.SheetNames[0]];
  assert.equal(score.C4.v, 'Nairobi');
  assert.equal(score.D4.v, 'Tokyo');
  assert.ok(!score.C5 || score.C5.t === 'z');
  assert.equal(score.B10.v, 1);
  assert.match(score.C10.f, /SUMPRODUCT/);
  const budget = book.Sheets['Pilot budget'];
  assert.match(budget.B11.f, /ROUNDUP/);
  const evidence = book.Sheets['Market evidence'];
  const links = Object.values(evidence).map(cell => cell.l?.Target).filter(Boolean);
  for (const id of ['nairobi','tokyo']) for (const finding of Object.values(cityMarketEvidence[id]).flat()) {
    for (const source of finding.sources) assert.ok(links.includes(source.url), source.title);
  }
  const pilot = XLSX.utils.sheet_to_csv(book.Sheets['90-day pilot']);
  for (const id of ['nairobi','tokyo']) for (const phase of cityHubContent[id].phases) assert.ok(pilot.includes(phase.title));
  await assert.rejects(buildMarketWorkbook('tokyo','tokyo'));
  await assert.rejects(buildMarketWorkbook('invalid','tokyo'));
});

test('the public sample contains the two advertised cities and actual evidence only', async () => {
  const current = XLSX.read(await buildWorkbookSample(), {type:'buffer'});
  const released = XLSX.read(await readFile(new URL('../public/pricing/flow-workbook-sample.xlsx', import.meta.url)), {type:'buffer'});
  for (const book of [current,released]) assert.deepEqual(book.SheetNames,['Sample evidence']);
  const sheet = released.Sheets['Sample evidence'];
  assert.deepEqual(XLSX.utils.sheet_to_json(sheet,{header:1}),XLSX.utils.sheet_to_json(current.Sheets['Sample evidence'],{header:1}));
  assert.equal(sheet.A5.v, 'New York City');
  assert.ok(XLSX.utils.sheet_to_csv(sheet).includes('London'));
  assert.match(sheet.G5.l.Target,/^https:\/\//);
});

test('scorecard and budget result cues are native Excel rules tied to live outputs', async () => {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildMarketWorkbook('new-york', 'london'));
  const score = workbook.getWorksheet('Decision scorecard');
  const budget = workbook.getWorksheet('Pilot budget');
  const rules = sheet => new Map(sheet.model.conditionalFormattings.map(({ ref, rules }) => [ref, rules[0]]));
  const scoreRules = rules(score);
  const budgetRules = rules(budget);
  assert.equal(scoreRules.get('B10').formulae[0], 'ABS(B10-1)>0.00001');
  assert.match(scoreRules.get('C10:D10').formulae[0], /COUNT\(\$C\$10:\$D\$10\)<>2,FALSE,ROUND\(C10,2\)/);
  assert.equal(budgetRules.get('B10:C10').formulae[0], 'AND(ISNUMBER(B10),B10<0)');
  assert.match(budgetRules.get('B11:C11').formulae[0], /B11="No positive margin".*B11>B6/);
  for (const rule of [...scoreRules.values(), ...budgetRules.values()]) {
    assert.equal(rule.type, 'expression');
    assert.match(rule.style.fill.fgColor.argb, /^FF[\dA-F]{6}$/);
  }
  assert.equal(score.getCell('C5').value, null);
  assert.equal(score.getCell('C5').dataValidation.type, 'whole');
  assert.match(budget.getCell('C11').value.formula, /ROUNDUP/);
});
