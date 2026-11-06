import assert from 'node:assert/strict';
import test from 'node:test';
import { GLOBE_CITIES, GLOBE_REGIONS, GLOBE_RESEARCH_NOTE } from '../src/data/globeCities.ts';

test('global catalog has 24 distinct cities and the supported filter regions', () => {
  assert.equal(GLOBE_CITIES.length, 24);
  assert.equal(new Set(GLOBE_CITIES.map(city => city.id)).size, 24);
  assert.deepEqual(GLOBE_REGIONS, ['Asia', 'Europe', 'Americas', 'Africa', 'Oceania', 'Middle East']);
  assert.deepEqual(new Set(GLOBE_CITIES.map(city => city.region)), new Set(GLOBE_REGIONS));
});

test('exactly six SEA cities map to existing market guides', () => {
  const markets = GLOBE_CITIES.filter(city => city.countryId);
  assert.equal(markets.length, 6);
  assert.deepEqual(markets.map(city => city.countryId).sort(), [
    'indonesia', 'malaysia', 'philippines', 'singapore', 'thailand', 'vietnam',
  ]);
  assert.ok(markets.every(city => city.region === 'Asia'));
});

test('coordinates, clocks and prominent marker identifiers are usable', () => {
  for (const city of GLOBE_CITIES) {
    assert.ok(Number.isFinite(city.lat) && city.lat >= -90 && city.lat <= 90, city.id);
    assert.ok(Number.isFinite(city.lng) && city.lng >= -180 && city.lng <= 180, city.id);
    assert.doesNotThrow(() => new Intl.DateTimeFormat('en', { timeZone: city.timezone }), city.id);
  }
  for (const id of ['singapore', 'tokyo', 'dubai', 'london', 'new-york', 'san-francisco', 'sydney', 'sao-paulo', 'cape-town']) {
    assert.ok(GLOBE_CITIES.some(city => city.id === id), id);
  }
});

test('each city provides research prompts and scoped HTTPS source links, without metrics', () => {
  assert.match(GLOBE_RESEARCH_NOTE, /not market rankings/);
  for (const city of GLOBE_CITIES) {
    assert.ok(city.name && city.country && city.tagline, city.id);
    assert.equal(city.industries.length, 3, city.id);
    assert.equal(city.launchChecklist.length, 3, city.id);
    assert.ok(city.launchChecklist.every(question => question.endsWith('?')), city.id);
    assert.ok(city.sources.length >= 2, city.id);
    for (const source of city.sources) {
      assert.ok(source.label && source.scope, city.id);
      assert.equal(new URL(source.url).protocol, 'https:', city.id);
    }
    assert.equal('score' in city, false, city.id);
    assert.equal('rank' in city, false, city.id);
    assert.equal('marketSize' in city, false, city.id);
  }
});
