import assert from 'node:assert/strict';
import test from 'node:test';
import { decisionCities } from '../src/lib/decisionCities.ts';

const saved = Object.freeze(['nairobi', 'paris', 'tokyo', 'new-york', 'lagos', 'berlin']);

test('comparison and memo choose any four without changing the saved order', () => {
  assert.deepEqual(decisionCities(saved), saved.slice(0, 4));
  assert.deepEqual(decisionCities(saved, ['berlin', 'tokyo']), ['berlin', 'tokyo']);
  assert.deepEqual(decisionCities(saved, [null, 'missing', 'lagos', 'lagos', 'paris']), ['lagos', 'paris']);
  assert.deepEqual(decisionCities(saved, [...saved].reverse()), ['berlin', 'lagos', 'new-york', 'tokyo']);
  assert.deepEqual(decisionCities(saved, 'not a selection'), saved.slice(0, 4));
  assert.deepEqual(decisionCities(['unknown', 'tokyo', 'tokyo'], ['paris']), ['tokyo']);
  assert.deepEqual(decisionCities([], ['paris']), []);
});

test('evaluating a fifth saved guide makes it visible while retaining the other saved cities', () => {
  assert.deepEqual(decisionCities(saved, undefined, 'lagos'), ['nairobi', 'paris', 'tokyo', 'lagos']);
  assert.deepEqual(decisionCities(saved, ['berlin', 'tokyo'], 'paris'), ['berlin', 'tokyo', 'paris']);
  assert.deepEqual(decisionCities(saved, ['berlin', 'tokyo'], 'berlin'), ['berlin', 'tokyo']);
  assert.deepEqual(decisionCities(saved, ['berlin'], 'london'), ['berlin']);
});
