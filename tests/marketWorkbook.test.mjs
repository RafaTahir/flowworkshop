import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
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
