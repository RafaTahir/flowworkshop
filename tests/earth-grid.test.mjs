import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { readGrid, expandGrid, stride } from '../src/features/street/landmarkGrid.ts';
import { siteAt, sites, metresApart } from '../src/features/street/splatSites.ts';
import { cityScenes, minRange } from '../src/lib/earthView.ts';

const root = new URL('../public/earth/scans/', import.meta.url);
const sources = JSON.parse(readFileSync(new URL('../tools/earth/scans/sources.json', import.meta.url), 'utf8'));
const credits = readFileSync(new URL('credits.html', root), 'utf8');

test('Every city arrival can zoom into a view, and every location can be targeted individually', () => {
  assert.equal(cityScenes.length, 24);
  assert.equal(sites.length, 57);
  assert.equal(sites.filter(site => site.city === 'london').length, 9);
  for (const scene of cityScenes) {
    const point = siteAt(scene.arrival);
    assert.equal(point?.city, scene.id);
    assert.equal(point?.id, scene.id === 'london' ? 'tower-bridge' : scene.id === 'new-york' ? 'lower-manhattan' : scene.id);
    assert.ok(metresApart(point, scene.arrival) < 1100);
  }
  for (const site of sites) {
    assert.equal(siteAt(site)?.id, site.id);
    assert.ok(minRange(site) < 18000);
    assert.ok(cityScenes.some(city => site.city === city.id));
  }
  assert.equal(siteAt({ lat: 0, lng: 0 }), undefined);
  assert.equal(siteAt({ lat: 51.47, lng: -.454 }), undefined);
});

test('All 55 photo grids have working attribution and bounded, non-flat depth data', () => {
  assert.equal(Object.keys(sources).length, 55);
  let total = 0;
  for (const site of sites.filter(site => site.id !== 'artillery' && site.id !== 'shibuya')) {
    const entry = sources[site.id];
    assert.equal(site.name, entry.name);
    assert.equal(site.city, entry.city);
    assert.ok(entry.author && entry.source && entry.license && entry.sha256.length === 64);
    assert.ok(credits.includes('id="' + site.id + '"'));
    const bytes = readFileSync(new URL('landmarks/' + site.id + '.bin', root));
    total += bytes.length;
    assert.ok(bytes.length < 320000);
    const { colour, depths, width, height } = readGrid(Uint8Array.from(bytes).buffer);
    assert.ok(width * height <= 530000);
    assert.ok(colour.length > 2000);
    const field = gunzipSync(depths);
    assert.equal(field.length, width * height);
    assert.ok(field.includes(0) && field.includes(255));
  }
  assert.ok(total < 10000000);
});

test('The mobile decoder preserves 3D depth order, colour and positive Gaussian covariance', () => {
  const bytes = readFileSync(new URL('landmarks/tower-bridge.bin', root));
  const { depths, width, height } = readGrid(Uint8Array.from(bytes).buffer);
  const ratio = Math.sqrt(127500 / (width * height));
  const count = Math.floor(width*ratio) * Math.floor(height*ratio);
  const { data, lens } = expandGrid(new Uint8ClampedArray(count * 4).fill(160), gunzipSync(depths), width, height, 127500);
  assert.equal(lens.width * lens.height, count);
  assert.equal(data.length, stride * count);
  assert.ok(count > 125000 && count <= 127500);
  const view = new DataView(data.buffer);
  let prior = Infinity;
  for (let i = 0; i < data.length; i += stride) {
    const z = view.getInt16(i+4, true) / 512;
    assert.ok(z >= 3 && z <= 9 && z <= prior);
    prior = z;
    const radius = view.getUint16(i+6, true);
    const thickness = view.getUint16(i+16, true);
    assert.ok(thickness > 0 && radius > thickness && radius < 0x7c00);
    assert.equal(data[i+18], 160);
    assert.equal(data[i+21], 255);
  }
  assert.throws(() => readGrid(new ArrayBuffer(100)));
  assert.throws(() => readGrid(Uint8Array.from(bytes.subarray(0, 50)).buffer));
  assert.throws(() => expandGrid(new Uint8ClampedArray(8), new Uint8Array(3), 4, 5, 4));
});
