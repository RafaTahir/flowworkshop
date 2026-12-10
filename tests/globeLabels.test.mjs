import assert from 'node:assert/strict';
import test from 'node:test';
import { placeGlobeLabels } from '../src/lib/globeLabels.ts';

const point = (id, x, y, width = 74) => ({ id, x, y, width, height: 28 });
const view = { width: 320, height: 240, zoom: 1 };

test('labels stay inside bounds, clear controls and dots, and keep their slot on a small pan', () => {
  const points = [point('western', 17, 95), point('eastern', 300, 102), point('clipped', 321, 90)];
  const controls = [{ left: 265, right: 320, top: 0, bottom: 95 }];
  const placed = placeGlobeLabels(points, view, new Map(), undefined, controls);
  assert.equal(placed.has('clipped'), false);
  assert.equal(placed.get('western').label.left > 0, true);
  assert.equal(placed.get('eastern').label.left < 0, true);
  const previous = new Map([...placed].map(([id, item]) => [id, item.label.slot]));
  const moved = placeGlobeLabels(points.map(pin => ({ ...pin, x: pin.x + 1 })), view, previous, undefined, controls);
  for (const [id, slot] of previous) assert.equal(moved.get(id).label.slot, slot);
});

test('close dots remain addressable while labels yield space to the focused city', () => {
  const points = Array.from({ length: 10 }, (_, index) => point(String(index), 147 + index * 3, 112, 100));
  const crowded = placeGlobeLabels(points, view, new Map());
  assert.equal(crowded.size, points.length);
  assert.ok([...crowded.values()].some(item => !item.label));
  const hidden = [...crowded].find(([, item]) => !item.label)[0];
  const previous = new Map([...crowded].filter(([, item]) => item.label).map(([id, item]) => [id, item.label.slot]));
  const focused = placeGlobeLabels(points, view, previous, hidden);
  assert.ok(focused.get(hidden).label);
  assert.ok([...focused.values()].every(item => item.hitSize <= 3));
  const zoomed = placeGlobeLabels(points.map((pin, index) => ({
    ...pin, x: 52 + (index % 3) * 104, y: 25 + Math.floor(index / 3) * 60,
  })), { ...view, zoom: 2.6 }, new Map());
  assert.ok([...zoomed.values()].filter(item => item.label).length > [...crowded.values()].filter(item => item.label).length);
});
