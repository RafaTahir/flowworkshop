import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as nextTask } from 'node:timers/promises';
import { boroughBuildings } from '../src/components/boroughBuildings.ts';
import { destinationView, homeView } from '../src/lib/earthView.ts';

const midtown = destinationView('midtown');

function makeScene(t, { slow = false } = {}) {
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
    if (url.endsWith('.json')) return Response.json({ cells, facades: [] });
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
  const update = boroughBuildings(C, { scene }, true, abort.signal, failed => warnings.push(failed));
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
  assert.equal(models.size, 2);
  const initial = [...models];
  for (const model of initial) { assert.equal(model.show, false); model.finish(); }
  assert.equal(canvas.dataset.boroughBlocks, '0');
  assert.equal(canvas['aria-busy'], 'false');

  update(midtown);
  update.prepare(undefined);
  await nextTask();
  assert.ok(initial.every(model => models.has(model) && model.show));
  assert.equal(canvas.dataset.boroughBlocks, '2');
  assert.equal(models.size, 4);
  assert.equal(requests.length, 5); // Index and four unique blocks.
  assert.equal(new Set(requests.map(r => r.url)).size, requests.length);
  update(homeView());
  assert.equal(models.size, 0);
  assert.deepEqual(warnings, []);
});

test('interruption cancels a flight before a stale building can be shown', async t => {
  const { update, requests, models, warnings } = makeScene(t, { slow: true });
  update.prepare(midtown);
  await nextTask();
  assert.equal(requests.length, 3);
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
  assert.equal(models.size, 2);
  assert.equal(canvas['aria-busy'], 'true');
  const { writes } = canvas;
  for (let i = 0; i < 25; i++) update({ ...midtown, range: midtown.range + i });
  assert.equal(canvas.writes, writes);
  assert.equal(requests.length, 3);
  const [first, second] = models;
  first.finish();
  await nextTask();
  assert.equal(models.size, 3);
  assert.equal(canvas['aria-busy'], 'false');
  second.errorEvent.emit();
  await nextTask();
  assert.deepEqual(warnings, [true]);
  assert.equal(models.size, 4);
  update(homeView());
  assert.deepEqual(warnings, [true, false]);
  assert.equal(models.size, 0);
});
