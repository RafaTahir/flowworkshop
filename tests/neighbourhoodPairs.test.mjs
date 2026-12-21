import test from 'node:test';
import assert from 'node:assert/strict';
import { markets } from '../src/features/cities/localMarkets/data.ts';
import {
  pairToken, pairPath, pairFromSearch, parsePair, samePair, loadPairs, updatePairs, savedPairsKey,
} from '../src/features/cities/localMarkets/pairSelection.ts';

test('links preserve every ordered pair, including names with punctuation and accents', () => {
  for (const [city, { places }] of Object.entries(markets)) {
    for (const first of places.keys()) for (const second of places.keys()) {
      const pair = { city, first, second };
      const token = pairToken(pair);
      assert.match(token, /^[a-z0-9]+(?:-[a-z0-9]+)*--[a-z0-9]+(?:-[a-z0-9]+)*$/);
      const link = new URL(pairPath(pair), 'https://example.test');
      assert.equal(link.pathname, '/cities/' + city);
      assert.equal(link.hash, '#market-map');
      assert.deepEqual(pairFromSearch(city, link.search), first === second ? null : pair);
    }
  }
});

test('foreign, incomplete, duplicate or malformed location pairs cannot retarget a link', () => {
  for (const token of ['soho', '--', 'soho--soho', 'soho--chinatown--dumbo', 'missing--soho', 'x'.repeat(161)]) {
    assert.equal(parsePair('new-york', token), null);
  }
  assert.equal(parsePair('paris', 'soho--chinatown'), null);
  assert.equal(pairFromSearch('new-york', '?areas=soho--chinatown&areas=chinatown--soho'), null);
});

test('save and remove are idempotent, order independent and scoped by city', () => {
  const pairs = new Map();
  const storage = { getItem: k => pairs.get(k) ?? null, setItem: (k, v) => pairs.set(k, v) };
  const ny = { city: 'new-york', first: 1, second: 0 };
  const london = { ...ny, city: 'london' };
  const swap = { ...ny, first: 0, second: 1 };
  assert.deepEqual(loadPairs(storage), []);
  updatePairs(storage, ny, true);
  assert.deepEqual(updatePairs(storage, ny, true), [ny]);
  assert.deepEqual(updatePairs(storage, london, true), [london, ny]);
  assert.equal(samePair(ny, swap), true);
  assert.deepEqual(updatePairs(storage, swap, false), [london]);
  assert.deepEqual(loadPairs(storage), [london]);
  pairs.set(savedPairsKey, JSON.stringify(['paris/bad--slug', 123, 'javascript:alert(1)', 'new-york/soho--chinatown/trailing']));
  assert.deepEqual(loadPairs(storage), []);
  pairs.set(savedPairsKey, 'corrupted');
  assert.throws(() => updatePairs(storage, ny, true));
  assert.equal(pairs.get(savedPairsKey), 'corrupted');
});
