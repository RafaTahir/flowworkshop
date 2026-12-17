import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as nextTask } from 'node:timers/promises';
import { boroughBuildings } from '../src/components/boroughBuildings.ts';
import { destinationView, homeView } from '../src/lib/earthView.ts';
import { EarthPerformanceProfile } from '../src/lib/earthPerformance.ts';

const midtown = destinationView('midtown');

function makeScene(t, { slow = false, threads = 4 } = {}) {
  const requests = [];
  const models = new Set();
  const warnings = [];
  const cells = Array.from({ length: 5 }, (_, i) => ({
    id: String(i), lat: midtown.lat, lng: midtown.lng + i * .009,
    sx: .12, sy: .12, half: 5763, points: 10000, high: 18,
  }));
  const original = globalThis.Worker;
  t.after(() => {
    if (original) globalThis.Worker = original;
    else delete globalThis.Worker;
  });
  globalThis.Worker = class {
    postMessage({ id }) { queueMicrotask(() => this.onmessage({ data: { id, blob: new Blob() } })); }
    terminate() {}
  };
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    requests.push({ url, signal });
    if (url.split('?')[0].endsWith('.json')) return Response.json({ cells, facades: [] });
    if (!slow) return new Response(new Uint8Array([1]));
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
  });
  const event = () => ({ addEventListener(fn) { this.emit = fn; } });
  const C = {
    BoundingSphere: class {}, Cartesian3: { fromDegrees: () => ({}) },
    Intersect: { OUTSIDE: -1 }, Axis: {}, Transforms: { eastNorthUpToFixedFrame() {} },
    Model: { fromGltfAsync: async options => ({
      ...options, ready: false, readyEvent: event(), texturesReadyEvent: event(), errorEvent: event(),
      finish() { this.ready = true; this.readyEvent.emit(); },
    }) },
  };
  const canvas = { dataset: {}, width: 412, height: 800, writes: 0,
    setAttribute(name, value) { this[name] = value; this.writes++; } };
  const scene = {
    camera: { frustum: { computeCullingVolume: () => ({ computeVisibility: () => 1 }) } },
    primitives: { add(model) { models.add(model); return model; }, remove(model) { models.delete(model); } },
    canvas, requestRender() {},
  };
  const abort = new AbortController();
  t.after(() => abort.abort());
  const profile = new EarthPerformanceProfile({ threads, memory: 8, small: false, userAgent: 'Chrome/131', touchPoints: 0 });
  const update = boroughBuildings(C, { scene }, profile, abort.signal, failed => warnings.push(failed),
    { imageBasedLighting: {}, environmentMapOptions: { enabled: false } });
  return { update, canvas, requests, models, warnings };
}

test('only an explicit local flight prepares hidden cells and the landing reuses them', async t => {
  const { update, canvas, requests, models, warnings } = makeScene(t);
  update(homeView());
  update.prepare(destinationView('paris'));
  assert.equal(requests.length, 0);

  update.prepare(midtown);
  update(homeView());
  await nextTask();
  assert.equal(models.size, 1);
  const initial = [...models];
  for (const model of initial) { assert.equal(model.show, false); model.finish(); }
  assert.equal(canvas.dataset.boroughBlocks, '0');
  assert.equal(canvas['aria-busy'], 'false');

  update(midtown);
  update.prepare(undefined);
  await nextTask();
  assert.ok(initial.every(model => models.has(model) && model.show));
  assert.equal(canvas.dataset.boroughBlocks, '1');
  assert.equal(models.size, 2);
  // Finish every upload and make sure the same model isn't requested twice.
  for (let count = 2; count <= 5; count++) {
    assert.equal(models.size, count);
    [...models].at(-1).finish();
    await nextTask();
  }
  assert.equal(canvas.dataset.boroughBlocks, '5');
  assert.equal(requests.length, 6); // Index and five unique blocks.
  assert.ok(requests.every(r => r.url.includes('?earthRev=')));
  assert.equal(new Set(requests.map(r => r.url)).size, requests.length);
  update(homeView());
  assert.equal(models.size, 0);
  assert.deepEqual(warnings, []);
});

test('interruption cancels a flight before a stale building can be shown', async t => {
  const { update, requests, models, warnings } = makeScene(t, { slow: true });
  update.prepare(midtown);
  await nextTask();
  assert.equal(requests.length, 2);
  update.prepare(undefined);
  await nextTask();
  assert.ok(requests.slice(1).every(r => r.signal.aborted));
  assert.equal(models.size, 0);
  assert.deepEqual(warnings, []);
});

test('manual movement caps GPU uploads and avoids rewriting an unchanged loader', async t => {
  const { update, canvas, requests, models, warnings } = makeScene(t);
  update(midtown);
  await nextTask();
  assert.equal(models.size, 1);
  assert.equal(canvas['aria-busy'], 'true');
  const { writes } = canvas;
  for (let i = 0; i < 25; i++) update({ ...midtown, range: midtown.range + i });
  assert.equal(canvas.writes, writes);
  assert.equal(requests.length, 2);
  const [first] = models;
  first.finish();
  await nextTask();
  assert.equal(models.size, 2);
  assert.equal(canvas['aria-busy'], 'false');
  const [, second] = models;
  second.errorEvent.emit();
  await nextTask();
  assert.deepEqual(warnings, [true]);
  assert.equal(models.size, 3);
  update(homeView());
  assert.deepEqual(warnings, [true, false]);
  assert.equal(models.size, 0);
});

test('the efficient downtown view skips surrounding boroughs and balanced devices can upload three cells', async t => {
  const { update, requests } = makeScene(t);
  update.prepare(destinationView('new-york'));
  update(destinationView('new-york'));
  await nextTask();
  assert.equal(requests.length, 0);
  const balanced = makeScene(t, { threads: 8 });
  balanced.update(midtown);
  await nextTask();
  assert.equal(balanced.models.size, 3);
  for (const model of balanced.models) assert.equal(model.environmentMapOptions.enabled, false);
});
