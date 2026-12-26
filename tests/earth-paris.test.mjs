import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { readTower, towerView } from '../src/features/street/saintJacques.ts';
import { cityViews, siteAt, tower, viewCredit, viewSource } from '../src/features/street/splatSites.ts';
import { cityScenes } from '../src/lib/earthView.ts';

const root = new URL('../public/earth/scans/saint-jacques/', import.meta.url);
const read = name => readFileSync(new URL(name, root));

test('Paris adds a local landmark without changing the original arrival or overstating the capture', () => {
  assert.equal(siteAt(cityScenes.find(c => c.id === 'paris').arrival)?.id, 'paris');
  assert.equal(siteAt(tower), tower);
  assert.equal(siteAt({ ...tower, lng: tower.lng + .0016 }), undefined);
  assert.deepEqual(cityViews('paris').map(v => v.id).sort(), ['paris', 'paris-vista', 'saint-jacques']);
  assert.match(viewCredit(tower), /Ground photogrammetry · Published Apr 2019 · percapto/);
  assert.equal(viewSource(tower), '/earth/credits.html#saint-jacques');
  const credit = read('../../credits.html').toString().split('id="saint-jacques"')[1].split('</section>')[0];
  for (const text of [credit, read('LICENSE.txt').toString()]) {
    for (const item of ['percapto', '638 ground-level photographs', '11 April 2019', 'capture date is unknown',
      'https://zenodo.org/records/10342309', 'https://creativecommons.org/licenses/by/4.0/',
      'saint-jacques-tower-paris-b23b6c1d04c940aea0a447d8fece414d']) assert.ok(text.includes(item), item);
  }
});

test('Paris tiers keep five-part geometry in bounds with one shared texture and capped transfers', () => {
  const photo = read('tower-v1.webp');
  assert.equal(photo.toString('ascii', 8, 12), 'WEBP');
  for (const [small, triangles, budget] of [[true, 81999, 1600000], [false, 191398, 3000000]]) {
    const packed = read((small ? 'mobile' : 'detail') + '-v1.bin');
    assert.ok(packed.length + photo.length < budget);
    const bytes = Uint8Array.from(gunzipSync(packed)).buffer;
    const { attributes, indices } = readTower(bytes, small);
    assert.equal(indices.length, triangles * 3);
    const vertices = new DataView(bytes, attributes.byteOffset, attributes.byteLength);
    let first = Infinity, last = -Infinity, top = 0, base = Infinity;
    for (const index of indices) {
      first = Math.min(first, index);
      last = Math.max(last, index);
    }
    assert.equal(first, 0);
    assert.equal((last + 1) * 10, attributes.length);
    for (let i = 0; i < attributes.length; i += 10) {
      const z = vertices.getInt16(i + 4, true);
      top = Math.max(top, z);
      base = Math.min(base, z);
    }
    assert.ok(base >= 0 && base < 100 && top > 6100);
    assert.throws(() => readTower(bytes, !small), /Incomplete/);
    assert.throws(() => readTower(bytes.slice(0, 20), small), /Incomplete/);
  }
});

test('Tower camera fits the full elevation, orbits continuously and allows close inspection', () => {
  for (const [w, h] of [[320,568], [375,812], [1080,760], [1920,1080]]) {
    const pose = (depth, yaw = 0, pitch = 0) => towerView(depth, yaw, pitch, w/h, h);
    const start = pose(.1);
    const rotated = pose(.1, Math.PI * 2);
    assert.ok(start.basis.every((x, i) => Math.abs(x - rotated.basis[i]) < 1e-9));
    assert.ok(start.range > pose(.6).range && pose(.6).range > pose(1).range);
    assert.ok(pose(1, 0, 1).height < start.height && pose(1, 0, -1).height > start.height);
    assert.ok(63 * 2.85 / (start.range * 2) < (w < h ? .6 : .8));
  }
});
