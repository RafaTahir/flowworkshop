import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { releasedCities } from '../src/data/cityReleases.ts';
import { boroughStops, cityScenes, closestCity, destinationView, distanceToBounds, homeView, localScene, minRange, readEarthView, skyline, tilt } from '../src/lib/earthView.ts';
import { readGlobeLanding, spokenFlight } from '../src/lib/globeLandingState.ts';

test('all 24 markets have a local 3D arrival, offline credits and matching camera limits', () => {
  assert.equal(cityScenes.length, 24);
  assert.deepEqual(cityScenes.map(c => c.id), releasedCities.map(c => c.id));
  assert.equal(cityScenes.filter(c => c.models.length).length, 24);
  for (const scene of cityScenes) {
    assert.ok(scene.arrival.range >= minRange(scene.arrival));
    assert.equal(closestCity(scene.arrival).id, scene.id);
    assert.equal(localScene(scene.arrival).scene.id, scene.id);
    assert.equal(distanceToBounds(scene.arrival, scene.bounds), 0);
    assert.ok(scene.arrival.range <= 4100 && tilt(scene.arrival) > 40);
    for (const path of [...scene.credits, ...(scene.models ?? [])]) assert.ok(existsSync('public' + path), path);
  }
  for (const location of Object.values(skyline.landmarks)) assert.ok(minRange(location) <= 850);
  assert.ok(minRange(skyline.landmarks['One World Trade Center']) > 541);
});

test('all downtown models have close-up surface data and keep the 2D view flat', () => {
  for (const scene of cityScenes) {
    const close = { ...scene.arrival, range: minRange(scene.arrival) };
    assert.ok(tilt(close) > 32, scene.id);
    assert.equal(tilt({ ...close, flat: true }), 0);
    if (scene === skyline) continue;
    const field = gunzipSync(readFileSync('public/earth/roof-detail/' + scene.id + '.bin'));
    assert.equal(field.length, 2048 * 2048, scene.id);
    assert.ok(field.some(value => value < 110) && field.some(value => value > 145), scene.id);
  }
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
  assert.equal(spokenFlight('Zoom into Manhattan', releasedCities), 'new-york');
  assert.equal(spokenFlight('Zoom into the Bronx', releasedCities), 'bronx');
  assert.equal(spokenFlight('Fly to Downtown Brooklyn', releasedCities), 'brooklyn');
  assert.equal(spokenFlight('Fly to Staten Island', releasedCities), 'staten-island');
  assert.equal(spokenFlight('Queens', releasedCities), null);
  for (const command of ['New York', 'London', 'New York market research', 'Zoom into London and Paris', 'Open NYC']) {
    assert.equal(spokenFlight(command, releasedCities), null);
  }
});

test('imagery manifests use local paths, valid ranges and present tile pyramids', () => {
  for (const dir of ['regional', 'nyc/aerial', 'nyc/citywide']) {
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

const json = path => JSON.parse(readFileSync('public/earth/' + path, 'utf8'));

test('the borough index covers every landing with positive-height records and no duplicate pilot inventory', () => {
  const index = json('boroughs/index.json');
  const layers = json('nyc/citywide/layers.json');
  assert.deepEqual(Object.keys(index.boroughs).sort(), ['1', '2', '3', '4', '5']);
  assert.equal(index.buildings + index.skipped.pilot, index.records);
  assert.equal(index.cells.reduce((n, cell) => n + cell.polys, 0), index.buildings);
  assert.equal(new Set(index.cells.map(c => c.id)).size, index.cells.length);
  for (const cell of index.cells) {
    assert.ok(statSync('public/earth/boroughs/' + cell.id + '.bin').size > 0);
  }
  for (const stop of boroughStops) {
    const view = destinationView(stop);
    assert.equal(localScene(view).scene.id, 'new-york');
    if (stop === 'new-york') continue;
    assert.ok(index.cells.some(c => Math.hypot((c.lat - view.lat) * 111320, (c.lng - view.lng) * 84500) < 1500));
    assert.ok(layers.some(l => l.id === stop && distanceToBounds(view, l.bounds) === 0));
    const opener = { source: 'earth', city: 'new-york' };
    const state = readGlobeLanding({ earth: view, destination: stop, opener }, ['new-york']);
    assert.equal(state.destination, stop);
    assert.deepEqual(state.earth, view);
    assert.equal(readGlobeLanding({ ...state, destination: 'london' }, ['new-york']).destination, undefined);
  }
});

test('every international downtown resolves to an attributed local pyramid, street overlay and 3D tiles', () => {
  const stats = json('world-buildings/stats.json');
  const layers = ['approaches','world-imagery','streets'].flatMap(group => json(group + '/layers.json'));
  const cities = cityScenes.filter(s => s !== skyline);
  assert.equal(Object.keys(stats).length, cities.length);
  for (const scene of cities) {
    const { id, arrival } = scene;
    const district = stats[id];
    assert.ok(district.buildings > 0 && district.triangles > 0, id);
    assert.equal(district.height + district.floors + district.estimated, district.buildings);
    assert.equal(distanceToBounds(arrival, district.bounds), 0);
    const photos = layers.filter(layer => layer.city === id);
    assert.deepEqual(photos.map(p => p.tier).sort(), ['approach', 'core', 'metro', 'streets']);
    for (const photo of photos) {
      assert.equal(distanceToBounds(arrival, photo.bounds), 0);
      assert.ok(photo.url.startsWith('/earth/'));
      assert.equal(readFileSync('public' + photo.url).toString('ascii', 8, 12), 'WEBP');
    }
    for (const path of ['world-buildings/' + id + '/outlines', 'streets/' + id]) {
      const source = JSON.parse(gunzipSync(readFileSync('public/earth/' + path + '.json.gz')));
      assert.ok(Object.keys(source).length > 0);
    }
    const directory = 'world-buildings/' + id + '/';
    let bytes = 0;
    function visit(tile) {
      if (tile.content) {
        const name = tile.content.uri;
        assert.match(name, /^[a-z0-9-]+\.glb$/);
        const glb = readFileSync('public/earth/' + directory + name);
        assert.equal(glb.toString('ascii', 0, 4), 'glTF');
        assert.equal(glb.readUInt32LE(8), glb.byteLength);
        bytes += glb.length;
      }
      tile.children?.forEach(visit);
    }
    visit(json(directory + 'tileset.json').root);
    assert.equal(bytes, district.bytes, id);
  }
});
