import assert from 'node:assert/strict';
import test from 'node:test';
import { landmarkFrames } from '../src/features/street/landmarkFrames.ts';

// Exercise the update loop without postRender, rAF or a GPU. The globe can
// remain perfectly still while the user interacts with a landmark.
function rig(t) {
  const abort = new AbortController(), page = new EventTarget();
  const host = { ownerDocument: page, clientWidth: 375, clientHeight: 812 };
  const pose = { yaw: 0, pitch: 0, progress: .1, zoom: 1 };
  const draws = [], updates = new Set();
  let resize, disconnected = false, measures = 0, polls = 0, failures = 0;
  const prior = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class {
    constructor(fn) { resize = fn; }
    observe(target) { assert.equal(target, host); }
    disconnect() { disconnected = true; }
  };
  t.after(() => {
    abort.abort();
    if (prior) globalThis.ResizeObserver = prior;
    else delete globalThis.ResizeObserver;
  });
  const renderer = {
    busy: false,
    available() { polls++; return !this.busy; },
    resize() { measures++; },
    draw(view) { draws.push({ ...view }); },
  };
  const postUpdate = {
    addEventListener(fn) { updates.add(fn); return () => updates.delete(fn); },
  };
  const lost = () => { failures++; abort.abort(); };
  const request = landmarkFrames(host, postUpdate, renderer, pose, abort.signal, lost);
  const tick = () => updates.forEach(flush => flush());
  return { host, pose, page, draws, renderer, request, resize, tick, abort,
    stats: () => ({ polls, measures, failures, disconnected, listeners: updates.size }) };
}

test('initial size notification and idle updates cost no extra draw, resize or GPU poll', t => {
  const r = rig(t);
  assert.deepEqual(r.draws, [r.pose]);
  r.resize();
  for (let i = 0; i < 60; i++) r.tick();
  assert.equal(r.draws.length, 1);
  assert.deepEqual(r.stats(), { polls: 1, measures: 1, failures: 0, disconnected: false, listeners: 1 });
  // The camera delivers a moving pinch as both a pan and a zoom in preUpdate.
  r.pose.yaw = .6;
  r.request();
  r.pose.zoom = 1.23;
  r.request();
  assert.equal(r.draws.length, 1);
  r.tick();
  assert.equal(r.draws.length, 2);
  assert.deepEqual(r.draws[1], r.pose);
});

test('a busy GPU retains the last pose and size until ready, even after input ends', t => {
  const r = rig(t);
  r.renderer.busy = true;
  r.host.clientWidth = 640;
  r.resize();
  for (let i = 1; i <= 5; i++) {
    r.pose.progress = i / 5;
    r.request();
    r.tick();
  }
  assert.equal(r.draws.length, 1);
  assert.equal(r.stats().measures, 1);
  r.renderer.busy = false;
  r.tick();
  r.tick();
  assert.equal(r.draws.length, 2);
  assert.deepEqual(r.draws[1], r.pose);
  assert.equal(r.stats().measures, 2);
});

test('hidden views resume once and cancelled views release pending work and listeners', t => {
  const r = rig(t);
  r.page.hidden = true;
  r.request();
  r.tick();
  assert.equal(r.stats().polls, 1);
  r.page.hidden = false;
  r.page.dispatchEvent(new Event('visibilitychange'));
  r.tick();
  assert.equal(r.draws.length, 2);
  r.renderer.busy = true;
  r.request();
  r.tick();
  r.abort.abort();
  r.renderer.busy = false;
  r.tick();
  assert.equal(r.draws.length, 2);
  assert.equal(r.stats().listeners, 0);
  assert.equal(r.stats().disconnected, true);
});

test('a lost overlay returns control without throwing into the globe update loop', t => {
  const r = rig(t);
  r.renderer.draw = () => { throw new Error('lost context'); };
  r.request();
  assert.doesNotThrow(r.tick);
  assert.equal(r.stats().failures, 1);
  assert.equal(r.stats().listeners, 0);
});
