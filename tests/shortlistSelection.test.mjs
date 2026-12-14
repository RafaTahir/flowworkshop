import assert from 'node:assert/strict';
import test from 'node:test';
import { releasedCities } from '../src/data/cityReleases.ts';
import { shortlistMarkets } from '../src/features/entry/shortlistMarkets.ts';
import { shortlistFilename, spokenShortlist } from '../src/features/entry/shortlistSelection.ts';

const saved = ['new-york', 'kuala-lumpur', 'sao-paulo', 'tokyo'];

test('spoken shortlist respects saved order, names, accents and aliases', () => {
  assert.deepEqual(spokenShortlist('Just Tokyo, NYC, and São Paulo.', saved), ['new-york', 'sao-paulo', 'tokyo']);
  assert.deepEqual(spokenShortlist('Include K L and New York', saved), saved.slice(0, 2));
  assert.deepEqual(spokenShortlist('Sao Paulo & Tokyo', saved), saved.slice(2));
  assert.deepEqual(spokenShortlist('All saved cities.', saved), saved);
  for (const { id, name } of releasedCities) assert.deepEqual(spokenShortlist(name, [id]), [id]);
});

test('unrecognized or unsaved city names leave the export unchanged', () => {
  for (const answer of ['', 'Tokyo or New York', 'NYC and Paris', 'except Tokyo', 'not Tokyo', 'all but Tokyo', 'NYC and']) {
    assert.equal(spokenShortlist(answer, saved), null);
  }
});

test('only the requested guides enter a download', () => {
  const ids = ['tokyo', 'new-york'];
  const markets = shortlistMarkets(ids);
  assert.deepEqual(markets.map(m => m.id), ids);
  for (const market of markets) assert.equal(market.guideUrl, 'https://flowworkshop.vercel.app/cities/' + market.id);
  for (const bad of [[], ['new-york', 'new-york'], ['missing-city']]) assert.throws(() => shortlistMarkets(bad), RangeError);
  assert.equal(shortlistFilename(ids, 'pdf'), 'flow-shortlist-tokyo-new-york.pdf');
  assert.equal(shortlistFilename(saved, 'zip'), 'flow-shortlist-4-cities.zip');
});
