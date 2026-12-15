import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityScenes, closestCity, homeView, minRange, readEarthView, skyline, tilt } from '../src/lib/earthView.ts';
import { readGlobeLanding, spokenFlight } from '../src/lib/globeLandingState.ts';

test('every market has an arrival and only New York advertises local geometry', () => {
  assert.equal(cityScenes.length, 24);
  assert.deepEqual(cityScenes.map(c => c.id), releasedCities.map(c => c.id));
  assert.deepEqual(cityScenes.filter(c => c.models), [skyline]);
  for (const scene of cityScenes) {
    assert.ok(scene.arrival.range >= minRange(scene.arrival));
    assert.equal(closestCity(scene.arrival).id, scene.id);
    for (const path of [...scene.credits, ...(scene.models ?? [])]) assert.ok(existsSync('public' + path), path);
  }
  for (const location of Object.values(skyline.landmarks)) assert.ok(minRange(location) <= 720);
  assert.ok(minRange(skyline.landmarks['One World Trade Center']) > 541);
});

test('street view safely round trips independently of the legacy zoom limit', () => {
  const camera = { ...skyline.arrival, range: 1000, bearing: 12, flat: true };
  const opener = { city: 'new-york', source: 'earth' };
  const saved = readGlobeLanding({ earth: camera, opener }, ['new-york']);
  assert.deepEqual(saved.earth, camera);
  assert.deepEqual(saved.opener, opener);
  assert.equal(readEarthView({ ...camera, lat: NaN }), undefined);
  assert.equal(readEarthView({ ...camera, lng: Infinity }), undefined);
  assert.equal(readEarthView({ ...camera, flat: 'false' }), undefined);
  assert.equal(readEarthView({ ...camera, range: -10 }).range, 320);
  assert.equal(readEarthView({ ...homeView(), range: 10 }).range, 480000);
  assert.equal(tilt(camera), 0);
  assert.ok(tilt(skyline.arrival) > 40);
  assert.equal(tilt(homeView()), 0);
});

test('only an explicit flight phrase changes voice navigation', () => {
  for (const command of ['Zoom into New York!', 'Please zoom in to NYC', 'Zoom in on New York City', 'Fly to NYC']) {
    assert.equal(spokenFlight(command, releasedCities), 'new-york');
  }
  assert.equal(spokenFlight('Zoom into London', releasedCities), 'london');
  for (const command of ['New York', 'London', 'New York market research', 'Zoom into London and Paris', 'Open NYC']) {
    assert.equal(spokenFlight(command, releasedCities), null);
  }
});

test('imagery manifests use local paths, valid ranges and present tile pyramids', () => {
  for (const dir of ['regional', 'nyc/aerial']) {
    const layers = JSON.parse(readFileSync('public/earth/' + dir + '/layers.json'));
    for (const layer of layers) {
      assert.ok(layer.url.startsWith('/earth/' + dir + '/'));
      const [w, s, e, n] = layer.bounds;
      assert.ok(w < e && s < n && layer.min <= layer.max);
      for (let z = layer.min; z <= layer.max; z++) {
        const x = Math.floor((w + e + 360) / 720 * (layer.geographic ? 2 : 1) * 2 ** z);
        const y = Math.floor((layer.geographic ? .5 - (s + n) / 360 :
          .5 - Math.asinh(Math.tan((n + s) * Math.PI / 360)) / (2 * Math.PI)) * 2 ** z);
        const path = layer.url.replace('{z}', z).replace('{x}', x).replace('{y}', y);
        assert.ok(existsSync('public' + path), path);
      }
    }
  }
});
