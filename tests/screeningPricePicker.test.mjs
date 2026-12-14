import test from 'node:test';
import assert from 'node:assert/strict';
import { annualPriceComparison, spokenScreeningPrice, screeningPriceOptions } from '../src/features/nyc/screeningBilling.ts';

test('monthly price selection counts listings, including both quotes for Penny', () => {
  assert.deepEqual(screeningPriceOptions.map(annualPriceComparison), [
    { total: 36, lower: 2 }, { total: 60, lower: 2 }, { total: 84, lower: 3 }, { total: 120, lower: 4 },
  ]);
});

test('a spoken monthly choice must match a single tile, with or without a currency', () => {
  for (const [words, price] of [
    ['seven dollars a month', 7], ['three', 3], ['$10.00 monthly.', 10], ['five dollars per month', 5], ['US$7', 7],
    ['three or five', null], ['seven cents', null], ['five dollars per year', null], ['$7.05', null], ['9', null],
    ['ten subscriptions', null], ['5 for two months', null], ['-', null], ['', null],
  ]) assert.equal(spokenScreeningPrice(words), price, words);
});
