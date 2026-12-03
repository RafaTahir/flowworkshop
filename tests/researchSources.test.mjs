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
