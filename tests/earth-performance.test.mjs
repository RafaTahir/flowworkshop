import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { EarthPerformanceProfile } from '../src/lib/earthPerformance.ts';
import { compositor, extent, patches, rasterCatalog } from '../src/lib/earthRaster.ts';
import { boroughStops, cityScenes, destinationView } from '../src/lib/earthView.ts';
import { smallerRoof } from '../src/lib/earthPhotos.ts';
import { hemisphere } from '../src/lib/earthAssets.ts';
import { parallelMaterials } from '../src/components/earthLighting.ts';
import { earthImagery, landingTiles } from '../src/components/earthImagery.ts';

const hardware = { threads: 4, memory: 8, userAgent: 'Chrome/131', small: false, touchPoints: 0 };
const file = path => new URL('../public' + path.split('?')[0], import.meta.url);
const json = path => JSON.parse(readFileSync(file(path)));
const frame = (profile, n, ms) => { for (let i = 0; i < n; ++i) profile.sample(ms); };

test('older integrated graphics and touch WebKit start efficient, with stable WebKit buffers under pressure', () => {
  const dell = new EarthPerformanceProfile(hardware);
  assert.equal(dell.settings.tier, 'efficient');
  assert.equal(dell.scale, .78);
  for (const userAgent of ['iPhone AppleWebKit CriOS/122', 'Macintosh AppleWebKit Safari']) {
    const phone = new EarthPerformanceProfile({ ...hardware, userAgent, threads: 8, touchPoints: 5 });
    assert.equal(phone.settings.tier, 'efficient');
    assert.equal(phone.fastPan, false);
    frame(phone, 9, 42);
    assert.equal(phone.fastPan, true);
    assert.ok(phone.jobs < dell.jobs);
    assert.equal(phone.scale, dell.scale);
    frame(phone, 240, 16);
    assert.equal(phone.fastPan, false);
    frame(phone, 6, 210);
    assert.equal(phone.fastPan, true);
    assert.equal(phone.scale, dell.scale);
  }
  frame(dell, 3, 2500);
  assert.equal(dell.scale, .78);
  frame(dell, 6, 51);
  assert.equal(dell.scale, .70);
  frame(dell, 650, 16.7);
  assert.equal(dell.settings.tier, 'efficient');
  assert.equal(dell.scale, .78);
});

test('quality steps down after sustained misses and recovers slowly without exceeding its initial ceiling', () => {
  const profile = new EarthPerformanceProfile({ ...hardware, threads: 16 });
  assert.equal(profile.settings.tier, 'high');
  frame(profile, 5, 40);
  assert.equal(profile.settings.tier, 'high');
  frame(profile, 1, 40);
  assert.equal(profile.settings.tier, 'balanced');
  frame(profile, 6, 40);
  assert.equal(profile.settings.tier, 'efficient');
  frame(profile, 239, 16.67);
  assert.equal(profile.settings.tier, 'efficient');
  frame(profile, 1, 16);
  assert.equal(profile.settings.tier, 'balanced');
  const { models, rasters, districts, photos, budget } = profile.settings;
  const bytes = [.45, .05, .50].map(share => profile.meshBudget(share))
    .reduce((n, { cacheBytes, maximumCacheOverflowBytes }) => n + cacheBytes + maximumCacheOverflowBytes, 0);
  assert.ok(bytes <= models * 1024 ** 2);
  assert.ok(profile.tileCount * 1.5 + models + rasters + districts + photos <= budget);
});

test('two immutable hemispheres and the poster fit the startup image budget', () => {
  const files = [0, 1].map(i => readFileSync(file(hemisphere(i))));
  assert.ok(files[0].length + files[1].length + readFileSync(file('/globe/world-poster.webp')).length < 150000);
  for (const buffer of files) assert.equal(buffer.toString('ascii', 8, 12), 'WEBP');
  assert.deepEqual(extent({ x: 0, y: 0, z: 0 }), [-180, -90, 0, 90]);
  assert.deepEqual(extent({ x: 1, y: 0, z: 0 }), [0, -90, 180, 90]);
});

test('every arrival has correctly ordered, local map sources across scales and no out-of-range paths', () => {
  const rows = rasterCatalog();
  for (const row of rows) {
    // Only the projected map tile belongs in the raster pipeline. Never
    // preload the mesh or either 3D texture via Cesium.
    if (row.id === 'shibuya-2014') assert.equal(row.url, '/earth/scans/shibuya/approach-v1.webp');
    else assert.match(row.url, /^\/earth\/(regional|nyc|approaches|world-imagery|streets)\//);
  }
  const tile = ({ lng, lat }, z) => {
    const step = 180 / 2 ** z;
    return { x: Math.floor((180 + lng) / step), y: Math.floor((90 - lat) / step), z };
  };
  for (const id of new Set([...boroughStops, ...cityScenes.map(s => s.id)])) {
    const view = destinationView(id);
    const found = new Set();
    for (let z = 5; z <= 17; ++z) for (const light of [true, false]) {
      for (const layer of patches(rows, tile(view, z), light)) {
        for (const piece of layer.pieces) {
          assert.ok(existsSync(file(piece.url)), id + ' ' + piece.url);
          found.add(piece.url);
        }
      }
    }
    const paths = [...found].join(' ');
    if (!boroughStops.includes(id)) {
      for (const folder of ['approaches', 'world-imagery', 'streets']) assert.ok(paths.includes('/earth/' + folder + '/' + id), id);
    } else assert.match(paths, /\/earth\/nyc\/citywide\//);
  }
  const local = tile(destinationView('new-york'), 15);
  const detail = patches(rows, local, true);
  assert.equal(detail.length, 1);
  assert.ok(detail[0].pieces.every(p => p.url.startsWith('/earth/nyc/aerial/17/')));
  assert.deepEqual(patches(rows, tile({ lat: 0, lng: -30 }, 11), true), []);
});

test('the Manhattan skyline and East River are both primed without exceeding the flight budget', () => {
  const landing = destinationView('new-york');
  const both = landingTiles(landing, 3);
  assert.deepEqual(both.filter(tile => tile.z === 10).map(tile => tile.x), [602, 603]);
  for (const scene of cityScenes) for (const slots of [2, 3, 6]) {
    const tiles = landingTiles(scene.arrival, slots);
    assert.ok(tiles.length <= Math.min(3, slots));
    assert.equal(new Set(tiles.map(tile => JSON.stringify(tile))).size, tiles.length);
    assert.deepEqual(tiles.slice(0, 2).map(tile => tile.z), [10, 12]);
    for (const tile of tiles.slice(0, 2)) {
      const [w, s, e, n] = extent(tile);
      assert.ok(scene.arrival.lng >= w && scene.arrival.lng <= e);
      assert.ok(scene.arrival.lat >= s && scene.arrival.lat <= n);
    }
  }
});

test('a failed aerial source keeps all other pieces inside their clip until the parent can fill gaps', async t => {
  const root = '/earth/nyc/aerial/';
  const row = { bounds: [-75, 40, -73, 41], tileSize: 256, min: 8, max: 17,
    url: root + '{z}/{x}/{y}.jpg' };
  const tile = { x: 602, y: 280, z: 10 };
  const count = patches([row], tile, false)[0].pieces.length;
  assert.ok(count > 1);
  let requests = 0, finished = 0, restored = -1;
  t.mock.method(globalThis, 'fetch', async () => {
    if (++requests > 1) await new Promise(resolve => setImmediate(resolve));
    ++finished;
    return { ok: false };
  });
  const ctx = {
    save() {}, beginPath() {}, rect() {}, clip() {}, restore() { restored = finished; },
    getImageData() { return { data: new Uint8Array(4) }; },
  };
  const compose = compositor(1024, new AbortController().signal, [row]);
  assert.equal(await compose(tile, false, { getContext: () => ctx, width: 1, height: 1 }), false);
  assert.equal(restored, count);
});

test('a broken imagery worker replays the bounded in-flight jobs on the page and releases its bitmaps', async t => {
  let worker, stopped = 0, drawn = 0, closed = 0, jobs = 0;
  const ctx = {
    save() {}, beginPath() {}, rect() {}, clip() {}, restore() {},
    drawImage() { drawn++; },
    getImageData() { return { data: Uint8Array.of(0, 0, 0, 255) }; },
  };
  const globals = {
    Worker: class {
      constructor() { worker = this; }
      postMessage() { jobs++; }
      terminate() { stopped++; }
    },
    OffscreenCanvas: class { transferToImageBitmap() {} },
    document: { createElement: () => ({ getContext: () => ctx }) },
    createImageBitmap: async () => ({ width: 256, height: 256, close() { ++closed; } }),
  };
  const original = new Map(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.assign(globalThis, globals);
  t.after(() => {
    for (const [key, value] of original) {
      if (value) Object.defineProperty(globalThis, key, value);
      else delete globalThis[key];
    }
  });
  const fetched = [];
  t.mock.method(globalThis, 'fetch', async path => {
    fetched.push(path.split('?')[0]);
    return { ok: true, blob: async () => new Blob() };
  });
  const abort = new AbortController();
  const empty = {};
  const tiles = earthImagery(new EarthPerformanceProfile(hardware), abort.signal, empty, () => {});
  // Sydney fills this tile without a separate catalog request.
  const coarse = { x: 235, y: 88, z: 7 };
  const pending = [tiles.request(coarse), tiles.request(coarse), tiles.request(coarse)];
  assert.equal(tiles.request(coarse), undefined);
  assert.equal(jobs, 3);
  worker.onerror(new Event('error', { cancelable: true }));
  assert.equal(stopped, 1);
  for (const result of await Promise.all(pending)) assert.equal(result?.width, 512);
  assert.equal(drawn, 3);
  assert.equal((await tiles.request(coarse)).width, 512);
  assert.deepEqual(fetched, ['/earth/approaches/sydney.webp']);
  assert.equal(jobs, 3);
  assert.equal(closed, 0);
  abort.abort();
  await Promise.resolve(); // Disposal runs on the shared bitmap promise.
  assert.equal(closed, 1);
  assert.equal(tiles.request(coarse), undefined);
});

test('the compact skyline uses the same building inventory and a single shader layout including bridges', () => {
  for (const layer of ['buildings', 'bridges']) {
    const base = '/earth/nyc/' + layer + '/';
    const { root, extras } = json(base + 'compact/tileset.json');
    if (extras) {
      const original = json(base + 'tileset.json');
      assert.equal(extras.inputSHA256, original.extras.inputSHA256);
      assert.equal(extras.buildingCount, original.extras.buildingCount);
      assert.ok(extras.triangles < original.extras.triangles);
      assert.ok(root.children.length > original.root.children.length);
    }
    for (const tile of [root, ...root.children]) {
      if (!tile.content) continue;
      const bytes = readFileSync(file(base + 'compact/' + tile.content.uri));
      assert.ok(bytes.length < (tile === root ? 500000 : 360000));
      const doc = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
      for (const part of doc.meshes[0].primitives) {
        assert.deepEqual(Object.keys(part.attributes).sort(), ['COLOR_0', 'POSITION', 'TEXCOORD_0']);
        const material = doc.materials[part.material];
        assert.ok(material.extensions.KHR_materials_unlit);
        assert.ok(material.pbrMetallicRoughness.baseColorTexture);
      }
    }
  }
  assert.deepEqual([...smallerRoof(Uint8Array.from({ length: 16 }, (_, i) => i), 4)], [3, 5, 11, 13]);
});

test('parallel link never defers ground, releases interrupted shaders and is optional', () => {
  let done = false, poll, programs = 0, disposed = 0;
  const gl = {
    getExtension: () => ({ COMPLETION_STATUS_KHR: 5 }),
    createProgram() { ++programs; return {}; }, createShader() { return {}; },
    shaderSource() {}, compileShader() {}, attachShader() {}, deleteShader() {}, linkProgram() {},
    deleteProgram() { ++disposed; }, getProgramParameter() { return done; },
  };
  const scene = { canvas: { getContext: () => gl }, requestRender() {},
    preUpdate: { addEventListener(fn) { poll = fn; return () => { poll = undefined; }; } } };
  const abort = new AbortController();
  parallelMaterials(scene, abort.signal);
  const model = () => ({ shaderProgram: { _vertexShaderText: 'vertex', _fragmentShaderText: 'czm_modelMaterial' } });
  const first = model();
  assert.equal(scene.debugCommandFilter({}), true);
  assert.equal(scene.debugCommandFilter(first), false);
  poll();
  assert.equal(scene.debugCommandFilter(first), false);
  assert.equal(programs, 1);
  done = true;
  poll();
  assert.equal(scene.debugCommandFilter(first), true);
  assert.equal(scene.debugCommandFilter(model()), false);
  abort.abort();
  assert.equal(disposed, 2);
  assert.equal(poll, undefined);
  assert.equal(scene.debugCommandFilter, undefined);
  gl.getExtension = () => null;
  parallelMaterials(scene, new AbortController().signal);
  assert.equal(scene.debugCommandFilter, undefined);
});
