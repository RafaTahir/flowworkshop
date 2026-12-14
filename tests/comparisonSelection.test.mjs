import assert from 'node:assert/strict';
import test from 'node:test';
import { comparisonFilename, comparisonShareLink, readIncludedTopics, spokenTopics, topicOrder } from '../src/features/commerce/comparisonSelection.ts';

const pair = { first: 'new-york', second: 'london' };

test('a reviewed phrase must identify every requested research topic', () => {
  assert.deepEqual(spokenTopics('Please select government regulations, local demand, and spending.'), ['demand', 'spending', 'regulations']);
  assert.deepEqual(spokenTopics('Competition and population & pilot ideas'), ['competitors', 'demographics', 'opportunity']);
  assert.deepEqual(spokenTopics('All six topics'), topicOrder);
  for (const phrase of ['not regulations', 'all except spending', 'cost and demand', 'demand or competitors', '', 'demand and']) {
    assert.equal(spokenTopics(phrase), null, phrase);
  }
});

test('share links reproduce each topic combination without receipts, shortlist or personal details', () => {
  const base = 'https://example.com/pricing?session_id=private&checkout=paid&list=saved#receipt';
  const filenames = new Set();
  for (let mask = 1; mask < 64; mask++) {
    const subjects = topicOrder.filter((_, i) => mask & (1 << i));
    const url = new URL(comparisonShareLink(base, pair, 'competitors', subjects));
    assert.deepEqual(readIncludedTopics(url.searchParams) || [url.searchParams.get('topic')], subjects);
    assert.ok(!/session_id|checkout|private|saved|receipt/.test(url.href));
    assert.equal(url.hash, mask === 4 ? '' : '#comparison-downloads');
    filenames.add(comparisonFilename(pair, subjects, 'xlsx'));
  }
  assert.equal(filenames.size, 63);
  assert.ok(filenames.has('flow-new-york-london-spending.xlsx'));
  assert.ok(filenames.has('flow-new-york-london-all-topics.xlsx'));
});

test('unsupported, repeated or partial URL selections do not silently narrow a download', () => {
  for (const query of ['', 'include=', 'include=bogus,demand', 'include=demand,demand', 'include=demand&include=spending']) {
    assert.equal(readIncludedTopics(new URLSearchParams(query)), null);
  }
});
