import assert from 'node:assert/strict';
import { test } from 'node:test';
import { releasedCities } from '../src/data/cityReleases.ts';
import {
  atlasDensitySource, atlasPopulationByCity, atlasPopulationSource, populationYears,
} from '../src/features/cities/atlasPopulation.ts';

test('each released city has a distinct and complete UN urban-centre series', () => {
  assert.deepEqual(Object.keys(atlasPopulationByCity).sort(), releasedCities.map(city => city.id).sort());
  assert.deepEqual(populationYears, [1990, 2000, 2010, 2020, 2025, 2030, 2040, 2050]);
  const codes = new Set();
  for (const record of Object.values(atlasPopulationByCity)) {
    assert.ok(Number.isSafeInteger(record.sourceId) && record.sourceId > 0);
    assert.ok(Number.isSafeInteger(record.sourceRow) && record.sourceRow > 1);
    assert.match(record.sourceIso3, /^[A-Z]{3}$/);
    assert.equal(codes.has(record.sourceId), false);
    codes.add(record.sourceId);
    assert.equal(record.population.length, populationYears.length);
    assert.equal(record.density.length, populationYears.length);
    assert.ok(record.population.every(value => Number.isSafeInteger(value) && value > 0));
    assert.ok(record.density.every(value => Number.isFinite(value) && value > 0));
  }
});

test('population and density use the matching UN city records and preserve their distinct units', () => {
  const baseline = populationYears.indexOf(2025);
  for (const [id, code, population, density] of [
    ['new-york', 8354, 13920148, 5172.85],
    ['san-francisco', 1233, 3163486, 3457.36],
    ['kuala-lumpur', 1629, 8443731, 6277.87],
    ['singapore', 165, 4963998, 13525.88],
    ['auckland', 1005, 1123094, 2786.83],
  ]) {
    const record = atlasPopulationByCity[id];
    assert.equal(record.sourceId, code, id);
    assert.equal(record.population[baseline], population, id);
    assert.equal(record.density[baseline], density, id);
  }
  assert.equal(atlasPopulationSource.estimateThrough, 2025);
  assert.equal(atlasDensitySource.estimateThrough, 2025);
  assert.equal(atlasPopulationSource.unit, 'people');
  assert.match(atlasPopulationSource.adaptation, /converted from thousands to people/);
  assert.match(atlasDensitySource.unit, /per km² of land/);
  assert.match(atlasPopulationSource.dataUrl, /F21-DEGURBA-Cities_Pop\.xlsx$/);
  assert.match(atlasDensitySource.dataUrl, /F34-DEGURBA-Cities_Pop_density\.xlsx$/);
  assert.equal(atlasPopulationSource.licenseUrl, 'https://creativecommons.org/licenses/by/3.0/igo/');
});
