import assert from 'node:assert/strict';
import test from 'node:test';
import { releasedCities } from '../src/data/cityReleases.ts';
import { globeHomeView, readGlobeLanding, readGlobeView, spokenGlobeCity } from '../src/lib/globeLandingState.ts';

const ids = releasedCities.map(city => city.id);

test('Back restores only sectors available in the original city directory', () => {
  const opener = { source: 'directory', city: 'new-york' };
  const saved = { directory: true, sector: 'finance', opener };
  assert.equal(readGlobeLanding(saved, ids).sector, 'finance');
  const shortcut = (key, sector = 'finance') => readGlobeLanding({
    ...saved, sector, opener: { ...opener, shortcut: key },
  }, ids).opener.shortcut;
  assert.equal(shortcut('prices'), 'prices');
  assert.equal(shortcut('prices', 'retail'), undefined);
  assert.equal(shortcut('unknown'), undefined);
  for (const invalid of [
    { ...saved, sector: 'digital-services' }, { ...saved, sector: 'all' }, { ...saved, directory: false },
    { ...saved, opener: { ...opener, city: 'london' } }, { ...saved, opener: { ...opener, source: 'marker' } },
  ]) assert.equal(readGlobeLanding(invalid, ids).sector, undefined);
});

test('the globe restores a finite camera and only a published city focus target', () => {
  const saved = { view: { lat: 38, lng: -68, zoom: 1.8 }, layer: 'night', directory: false, opener: { source: 'marker', city: 'new-york' } };
  assert.deepEqual(readGlobeLanding(saved, ids), saved);
  assert.equal(readGlobeLanding({ ...saved, region: 'Asia' }, ids, ['Asia', 'Americas']).region, 'Asia');
  assert.equal(readGlobeLanding({ ...saved, region: 'Mars' }, ids, ['Asia', 'Americas']).region, undefined);
  assert.deepEqual(readGlobeLanding({ ...saved, opener: { source: 'directory', city: 'singapore' } }, ids).opener,
    { source: 'directory', city: 'singapore' });
  assert.deepEqual(readGlobeLanding({ opener: { source: 'voice', city: 'singapore' } }, ids).opener,
    { source: 'voice', city: 'singapore' });
  for (const value of [null, [], 'corrupt', { layer: 'blue', directory: 'yes', opener: { city: '#/client', source: 'directory' } }]) {
    assert.deepEqual(readGlobeLanding(value, ids), { view: globeHomeView, layer: 'day', directory: false });
  }
  assert.deepEqual(readGlobeView({ lat: -123, lng: -900, zoom: -1 }), { lat: -80, lng: -180, zoom: .75 });
  assert.deepEqual(readGlobeView({ lat: 85, lng: 375, zoom: 8 }), { lat: 80, lng: 15, zoom: 3.7 });
  for (const view of [{ lat: Infinity, lng: 0, zoom: 1 }, { lat: 0, lng: NaN, zoom: 1 }]) assert.deepEqual(readGlobeView(view), globeHomeView);
});

test('a reviewed city name opens only an exact published city or its known alias', () => {
  for (const city of releasedCities) assert.equal(spokenGlobeCity('I want to explore ' + city.name + ', please.', releasedCities), city.id);
  assert.equal(spokenGlobeCity('NYC please', releasedCities), 'new-york');
  assert.equal(spokenGlobeCity('explore the market in new york city', releasedCities), 'new-york');
  assert.equal(spokenGlobeCity('open K L', releasedCities), 'kuala-lumpur');
  assert.equal(spokenGlobeCity('new york', releasedCities.filter(city => city.id !== 'new-york')), null);
  assert.equal(spokenGlobeCity('explore the market in London', releasedCities), 'london');
  assert.equal(spokenGlobeCity('explore the market in London', releasedCities.filter(city => city.id !== 'london')), null);
  for (const phrase of ['new', 'New Orleans', 'Singapore or NYC', 'not New York', 'do not explore the market in New York City', 'the country', '']) assert.equal(spokenGlobeCity(phrase, releasedCities), null);
});
