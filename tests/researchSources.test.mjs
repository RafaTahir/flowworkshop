import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { runInNewContext } from 'node:vm';

const bundle = await build({ entryPoints: ['src/features/resources/researchSources.ts'], bundle: true, format: 'cjs', platform: 'node', write: false });
const module = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module, exports: module.exports });
const { isResearchTopic, resourceNotes, researchSources, researchTopics, bankAccessReport } = module.exports;

test('each topic exports its complete source notes and only its selected publications', () => {
  assert.equal(new Set(researchSources.map(row => row.url)).size, researchSources.length);
  const all = resourceNotes();
  for (const topic of Object.keys(researchTopics)) {
    assert.ok(isResearchTopic(topic));
    const output = resourceNotes(topic);
    for (const row of researchSources) {
      assert.match(row.url, /^https:\/\//);
      assert.ok(all.includes(row.url));
      if (row.topic !== topic) { assert.equal(output.includes(row.url), false); continue; }
      for (const field of ['url','title','scope','period','publisher','question','limit']) assert.ok(output.includes(row[field]));
    }
  }
  for (const invalid of [null, '', 'unknown', '__proto__', 'constructor']) assert.equal(isResearchTopic(invalid), false);
});

test('customer notes preserve the FINRA statewide benchmark, survey population and local demand question', () => {
  const source = researchSources.find(row => row.publisher === 'FINRA Investor Education Foundation');
  assert.ok(source);
  assert.equal(source.topic, 'customers');
  assert.match(source.title, /state summaries \(ZIP\) · New York, p\. 2/);
  assert.equal(source.url, 'https://www.finrafoundation.org/sites/finrafoundation/files/2025-07/2024-NFCS-State-Summaries.zip');
  const notes = resourceNotes('customers');
  assert.match(notes, /New York State · 500 adults, state-weighted online survey · June–October 2024/);
  assert.match(notes, /38% reported that they or their household held stocks, bonds, mutual funds or other securities outside retirement accounts/);
  assert.match(notes, /local pilot would need to measure how many NYC Muslim investors would pay/);
  assert.doesNotMatch(resourceNotes('households'), /National Financial Capability Study/);
});

test('bank access preserves five borough estimates and the separately rounded citywide total', () => {
  assert.equal(bankAccessReport.boroughs.length, 5);
  assert.equal(bankAccessReport.boroughs.reduce((sum,row) => sum + row.households, 0), 239000);
  assert.equal(bankAccessReport.city.households, 238900);
  assert.equal(bankAccessReport.city.percent, 7);
  assert.match(resourceNotes('households'), /Bronx · 72,500 households · 13.5%/);
  assert.match(resourceNotes('households'), /Staten Island · 7,600 households · 4.5%/);
  assert.match(resourceNotes('households'), /New York City · 2021: 9.4% · 2023: 7.0% · -2.4 percentage points/);
  assert.doesNotMatch(resourceNotes('rules'), /238,900/);
});

test('City buyers notes preserve all six FY 2026 categories and distinguish awards and payments', () => {
  const output = resourceNotes('buyers');
  assert.equal(researchTopics.buyers, 'City buyers');
  assert.match(output, /NYC mayoral agencies · July 1, 2025–June 30, 2026/);
  assert.match(output, /\$35\.9B in awarded procurement value \(USD\) · More than 209,000 procurement transactions/);
  for (const row of [
    'Human Services · $17.8B · 50%', 'Professional Services · $6.8B · 19%', 'Construction · $3.8B · 11%',
    'Goods · $3.6B · 10%', 'Standardized Services · $2.3B · 6%', 'Architecture and Engineering · $1.6B · 4%',
  ]) assert.ok(output.includes(row));
  assert.match(output, /Filter for Released/);
  assert.match(output, /compare recorded payments for that contract across fiscal years/);
  assert.match(output, /Published July 1, 2026\n.*\$715,309 janitorial renewal.*07124M0001001R001/);
  assert.match(output, /https:\/\/a856-cityrecord\.nyc\.gov\/RequestDetail\/20260625008/);
  assert.match(output, /Look for comparable awards and recorded payments/);
  assert.doesNotMatch(resourceNotes('customers'), /\$35\.9B|07124M0001001R001/);
  assert.match(resourceNotes(), /CITY BUYERS · FY 2026/);
});
