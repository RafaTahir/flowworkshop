import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { shibuya, siteAt } from '../src/features/street/splatSites.ts';
import { crossingView, readCrossing } from '../src/features/street/shibuya.ts';
import { minRange } from '../src/lib/earthView.ts';
import { patches, rasterCatalog } from '../src/lib/earthRaster.ts';

const root = new URL('../public/earth/scans/shibuya/', import.meta.url);
const read = name => readFileSync(new URL(name, root));

test('Shibuya stays inside the captured area and links to its dated source', () => {
  assert.equal(siteAt({ ...shibuya, lat: shibuya.lat + .0013 }), shibuya);
  assert.equal(siteAt({ ...shibuya, lat: shibuya.lat + .0017 }), undefined);
  const credit = read('../../credits.html').toString().split('id="shibuya"')[1].split('</section>')[0];
  for (const text of [credit, read('LICENSE.txt').toString()]) {
    for (const item of ['October 2014', '© PASCO CORPORATION', 'https://creativecommons.org/licenses/by/4.0/',
      'https://3dcel.com/opendata/', 'https://3dcel.com/terms/', 'Size M', 'cropped']) assert.ok(text.includes(item), item);
  }
});

test('Shibuya approach is local, blends into the surrounding map and lets the globe get close', () => {
  assert.equal(minRange(shibuya), 280);
  assert.ok(minRange({ ...shibuya, lat: shibuya.lat - .013 }) > 4000);
  const rows = rasterCatalog();
  const top = z => patches(rows, {
    z, x: Math.floor((180 + shibuya.lng) * 2**z / 180), y: Math.floor((90 - shibuya.lat) * 2**z / 180),
  }, true)[0]?.pieces[0]?.url;
  assert.doesNotMatch(top(11) ?? '', /shibuya/);
  assert.equal(top(15), '/earth/scans/shibuya/approach-v1.webp');
  assert.ok(read('approach-v1.webp').length < 160 * 1024);
});

test('Shibuya textured surface has valid triangles, elevations and mobile transfer size', () => {
  const packed = read('crossing-v1.bin');
  const data = Uint8Array.from(gunzipSync(packed)).buffer;
  const { attributes, indices } = readCrossing(data);
  assert.equal(indices.length / 3, 100737);
  const vertices = new DataView(attributes.buffer, attributes.byteOffset, attributes.byteLength);
  const used = new Set(indices);
  assert.equal(used.size, attributes.length / 10);
  const regions = new Set();
  let low = Infinity, high = -Infinity;
  for (const index of used) {
    const i = index * 10;
    const z = vertices.getInt16(i + 4, true);
    low = Math.min(low, z);
    high = Math.max(high, z);
    const u = vertices.getUint16(i + 6, true), v = vertices.getUint16(i + 8, true);
    regions.add((u >> 15) + 2 * (v >> 15));
  }
  assert.equal(regions.size, 4);
  assert.ok(high - low > 4000);
  assert.throws(() => readCrossing(data.slice(0, -4)), /Incomplete/);
  assert.throws(() => readCrossing(new ArrayBuffer(12)), /Invalid/);
  for (const [tier, budget] of [['mobile', 2100000], ['detail', 4000000]]) {
    const atlas = read(tier + '-v1.webp');
    assert.equal(atlas.toString('ascii', 8, 12), 'WEBP');
    assert.ok(atlas.length + packed.length < budget);
  }
});

test('The crossing camera orbits fully, keeps a level horizon and descends on zoom', () => {
  for (const progress of [0, .5, 1]) {
    for (const pitch of [-.18, 0, .29]) {
      const { basis, range } = crossingView(progress, 1, pitch);
      const turn = crossingView(progress, 1 + Math.PI * 2, pitch);
      assert.ok(basis.every((x, i) => Math.abs(x - turn.basis[i]) < 1e-9));
      const [a,b,c,d,e,f,g,h,i] = basis;
      for (const length of [Math.hypot(a,b,c), Math.hypot(d,e,f), Math.hypot(g,h,i)])
        assert.ok(Math.abs(length - 1) < 1e-9);
      assert.ok(Math.abs(a*d + b*e + c*f) < 1e-9);
      assert.ok(g === 0 && h > 0);
      assert.ok(-i * range > 90);
    }
  }
  assert.ok(crossingView(1, 0, 0).range < crossingView(0, 0, 0).range / 2);
});
