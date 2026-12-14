import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import { buildMarketWorkbook, buildWorkbookSample } from '../server/market-workbook.ts';
import { buildWorkbookSample as browserSample } from '../src/features/commerce/workbookEvidence.ts';
import { releasedCities } from '../src/data/cityReleases.ts';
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
  const bytes = await buildWorkbookSample();
  assert.ok(Buffer.isBuffer(bytes));
  const current = XLSX.read(bytes, {type:'buffer'});
  const released = XLSX.read(await readFile(new URL('../public/pricing/flow-workbook-sample.xlsx', import.meta.url)), {type:'buffer'});
  for (const book of [current,released]) assert.deepEqual(book.SheetNames,['Sample evidence']);
  const sheet = released.Sheets['Sample evidence'];
  assert.deepEqual(XLSX.utils.sheet_to_json(sheet,{header:1}),XLSX.utils.sheet_to_json(current.Sheets['Sample evidence'],{header:1}));
  assert.equal(sheet.A5.v, 'New York City');
  assert.ok(XLSX.utils.sheet_to_csv(sheet).includes('London'));
  assert.match(sheet.G5.l.Target,/^https:\/\//);
});

test('browser samples follow the selected city order and include only the first demand and competitor findings', async () => {
  // Cover every city using pairs in reverse directory order, including multi-source findings.
  const ids = releasedCities.map(city => city.id).reverse();
  for (let i = 0; i < ids.length; i += 2) {
    const pair = ids.slice(i, i + 2);
    const bytes = await browserSample(...pair);
    assert.ok(bytes instanceof Uint8Array && !Buffer.isBuffer(bytes));
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await new Blob([bytes]).arrayBuffer());
    assert.deepEqual(book.worksheets.map(page => page.name), ['Sample evidence']);
    const page = book.worksheets[0];
    assert.equal(page.views[0].ySplit, 4);
    let row = 5;
    for (const id of pair) {
      for (const [topic, label] of [['demand', 'Local demand'], ['competitors', 'Competitors']]) {
        const item = cityMarketEvidence[id][topic][0];
        assert.ok(item.sources.length);
        for (const source of item.sources) {
          const actual = page.getRow(row++);
          assert.deepEqual(actual.values.slice(1), [
            cityHubContent[id].name, label, item.title, item.detail, item.scope, item.period,
            { text: source.title, hyperlink: source.url },
          ], id);
          assert.ok(actual.getCell(7).font.underline);
        }
      }
    }
    assert.equal(page.rowCount, row - 1);
    assert.equal(page.autoFilter, 'A4:G' + page.rowCount);
  }
});

test('sample creation rejects duplicates and unreleased IDs on both entry points', async () => {
  for (const sample of [browserSample, buildWorkbookSample]) {
    for (const pair of [['sydney', 'sydney'], ['unknown', 'london'], ['new-york', '__proto__'], [null, 'sydney']]) {
      await assert.rejects(sample(...pair), /Choose two different cities/);
    }
  }
});

test('scorecard and budget result cues are native Excel rules tied to live outputs', async () => {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildMarketWorkbook('new-york', 'london'));
  const score = workbook.getWorksheet('Decision scorecard');
  const budget = workbook.getWorksheet('Pilot budget');
  const rules = sheet => new Map(sheet.model.conditionalFormattings.map(({ ref, rules }) => [ref, rules.find(rule => rule.priority === 2) ?? rules[0]]));
  const scoreRules = rules(score);
  const budgetRules = rules(budget);
  assert.match(scoreRules.get('B10').formulae[0], /ISNUMBER\(\$B\$10\),ROUND\(\$B\$10,6\)=1/);
  assert.match(scoreRules.get('C10:D10').formulae[0], /COUNT\(\$C\$10:\$D\$10\)<>2,FALSE,ROUND\(C10,2\)/);
  assert.equal(budgetRules.get('B10:C10').formulae[0], 'AND(ISNUMBER(B10),B10<0)');
  assert.match(budgetRules.get('B11:C11').formulae[0], /B11="No positive margin".*B11>INDEX\(.*MATCH\("Trial units sold"/);
  for (const rule of [...scoreRules.values(), ...budgetRules.values()]) {
    assert.equal(rule.type, 'expression');
    assert.match(rule.style.fill.fgColor.argb, /^FF[\dA-F]{6}$/);
    assert.equal(rule.style.fill.bgColor.argb, rule.style.fill.fgColor.argb);
  }
  assert.equal(score.getCell('C5').value, null);
  assert.equal(score.getCell('B5').numFmt, '0.00##%');
  assert.equal(score.getCell('C5').dataValidation.type, 'whole');
  assert.match(budget.getCell('C11').value.formula, /ROUNDUP/);
});

test('pasted scores and weights have to pass the same limits as direct entry', async () => {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildMarketWorkbook('london', 'tokyo'));
  const score = book.getWorksheet('Decision scorecard');
  const total = score.getCell('B10').formula;
  for (const fragment of ['COUNT(B5:B9)=5', 'MIN(B5:B9)>=0', 'MAX(B5:B9)<=1', 'SUM(B5:B9)']) {
    assert.ok(total.includes(fragment));
  }
  for (const col of ['C','D']) {
    const range = col + '5:' + col + '9';
    const formula = score.getCell(col + '10').formula;
    for (const fragment of ['ROUND($B$10,6)=1', 'Check weights', 'Check scores', 'COUNT(' + range + ')=5',
      'MIN(' + range + ')>=1', 'MAX(' + range + ')<=5', 'MOD(' + range + ',1)=0', 'SUMPRODUCT(B5:B9,' + range + ')']) {
      assert.ok(formula.includes(fragment), fragment);
    }
  }
});

test('pilot budgets follow sorted inputs, reject mismatched currencies and work before projected sales', async () => {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildMarketWorkbook('nairobi', 'tokyo'));
  const sheet = book.getWorksheet('Pilot budget');
  for (const col of ['B','C']) {
    const profit = sheet.getCell(col + '10').formula;
    const target = sheet.getCell(col + '11').formula;
    for (const formula of [profit, target]) {
      for (const row of [5,7,8,9]) {
        const label = sheet.getCell('A' + row).text;
        assert.ok(formula.includes('INDEX(' + col + '$5:' + col + '$9,MATCH("' + label + '",$A$5:$A$9,0))'), label);
      }
      assert.match(formula, /Check currency.*ISNUMBER.*>=0.*<=1000000000.*Check costs/);
      assert.ok(formula.includes('INDEX(' + (col === 'B' ? 'C' : 'B') + '$5:'), 'cross-check currency column');
      assert.ok(formula.length < 8192);
    }
    assert.match(profit, /Trial units sold.*Enter units.*MOD\(INDEX.*Check units/);
    assert.doesNotMatch(target, /Trial units sold/);
  }
});
