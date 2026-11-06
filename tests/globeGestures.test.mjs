import test from 'node:test';
import assert from 'node:assert/strict';
import { dragGlobeView, pinchGlobeView, interruptGlobeFlight, wheelPixelDelta, globeDisplayView, isCurrentGlobeFrame } from '../src/lib/globeGesture.ts';

test('interrupting a flight starts at the visible pose rather than the destination', () => {
  const visible = { lng: 74.42, lat: 22, zoom: 1.152 };
  const target = interruptGlobeFlight(visible);
  assert.notEqual(target, visible);
  const dragged = dragGlobeView(target, 1, 0);
  assert.ok(Math.abs(dragged.lng - visible.lng) < .3);
  assert.equal(dragged.zoom, visible.zoom);
  assert.equal(visible.lng, 74.42);
});
test('drag and pinch preserve independent axes, bound latitude/zoom and avoid zero-distance infinity', () => {
  const view = { lng: 103, lat: 20, zoom: 1 };
  assert.deepEqual(dragGlobeView(view, 10, 10), { lng: 100, lat: 23, zoom: 1 });
  assert.equal(dragGlobeView(view, 0, 1000).lat, 80);
  assert.equal(dragGlobeView(view, 0, -1000).lat, -80);
  assert.deepEqual(pinchGlobeView(view, 200, 100), { lng: 103, lat: 20, zoom: 2 });
  assert.equal(pinchGlobeView(view, 100, 0).zoom, 3.7);
  assert.equal(pinchGlobeView(view, 0, 100).zoom, .75);
});
test('wheel line/page deltas become explicit CSS-pixel inputs', () => {
  assert.equal(wheelPixelDelta(1, 0, 500), 1);
  assert.equal(wheelPixelDelta(1, 1, 500), 16);
  assert.equal(wheelPixelDelta(-1, 2, 500), -500);
});
test('worker latency cannot separate terrain and pin camera poses', () => {
  const actual = { lng: 90, lat: 20, zoom: 1 };
  const pending = { lng: 120, lat: 22, zoom: 1.5 };
  const frame = { generation: 0, view: actual, width: 800, height: 600, layer: 'day' };
  assert.equal(globeDisplayView(pending, frame, 800, 600, 'day'), actual);
  assert.equal(globeDisplayView(pending, frame, 900, 600, 'day'), pending);
  assert.equal(globeDisplayView(pending, frame, 800, 500, 'day'), pending);
  assert.equal(globeDisplayView(pending, frame, 800, 600, 'night'), pending);
  assert.equal(globeDisplayView(pending, null, 800, 600, 'day'), pending);
});

test('a worker response requested before a gesture cannot move the interrupted camera', () => {
  let generation = 0;
  const displayed = { lng: 74.42, lat: 22, zoom: 1.152 };
  const oldResponse = { generation, view: { lng: 59.5, lat: 25, zoom: 1.3 }, width: 800, height: 600, layer: 'day' };
  generation++;
  const drag = dragGlobeView(interruptGlobeFlight(displayed), 1, 0);
  assert.equal(isCurrentGlobeFrame(oldResponse, generation), false);
  const newResponse = { ...oldResponse, generation, view: drag };
  assert.equal(isCurrentGlobeFrame(newResponse, generation), true);
  assert.ok(Math.abs(globeDisplayView(drag, newResponse, 800, 600, 'day').lng - displayed.lng) < .3);
});
