import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { captureFirstDrag, earthCamera } from '../src/components/earthCamera.ts';
import { cityScenes, destinationView, homeView, minRange, wrap } from '../src/lib/earthView.ts';

// Exercise Cesium's actual ellipsoid and camera math without needing a GPU.
const require = createRequire(import.meta.url);
const C = require('cesium');
const frontages = require('../src/data/earthFrontages.json');
function rig(t, initial = homeView(), reduced = false, wheelFocus) {
  const pending = new Map();
  let id = 0;
  let time = performance.now();
  t.mock.method(performance, 'now', () => time);
  const abort = new AbortController();
  const globals = {
    window: new EventTarget(),
    Element: class {},
    ResizeObserver: class { observe() {} disconnect() {} },
    matchMedia: () => ({ matches: reduced }),
    requestAnimationFrame: callback => { pending.set(++id, callback); return id; },
    cancelAnimationFrame: key => pending.delete(key),
  };
  Object.assign(globalThis, globals);
  t.after(() => {
    abort.abort();
    for (const key of Object.keys(globals)) delete globalThis[key];
  });
  const host = Object.assign(new EventTarget(), {
    clientWidth: 400, clientHeight: 800, getBoundingClientRect: () => ({ left: 12, top: 20 }),
  });
  const scene = { canvas: host, drawingBufferWidth: 400, drawingBufferHeight: 800,
    mode: C.SceneMode.SCENE3D, mapProjection: new C.GeographicProjection(), requestRender() {} };
  scene.camera = new C.Camera(scene);
  const moves = [], flights = [];
  const controls = earthCamera(C, { scene, resize() {} }, host, { ...initial },
    view => moves.push({ ...view }), abort.signal, to => flights.push(to), undefined, undefined, wheelFocus);
  moves.length = 0;
  function tick(ms = 16) {
    time += ms;
    const callbacks = [...pending.values()];
    pending.clear();
    for (const frame of callbacks) frame(time);
  }
  function send(type, x, y, props) {
    host.dispatchEvent(Object.assign(new Event(type, { cancelable: true }),
      { clientX: x + 12, clientY: y + 20, button: 0, buttons: 1, ...props }));
  }
  return {
    moves, flights, controls, tick, pending, view: controls.getEarthView,
    ground: (x, y) => scene.camera.pickEllipsoid(new C.Cartesian2(x, y)),
    wheel: (deltaY, x = 200, y = 400) => send('wheel', x, y, { deltaY }),
    touch: (pointerId, type, x, y) => send('pointer' + type, x, y, { pointerId, pointerType: 'touch' }),
  };
}

test('paired touch samples publish one pose per frame and flush the last move before release', t => {
  const { touch, ground, moves, pending, tick, view } = rig(t, { ...destinationView('new-york'), range: 6800 });
  const point = ground(220, 430);
  touch(1, 'down', 180, 430);
  touch(2, 'down', 260, 430);
  for (let i = 1; i <= 40; i++) {
    touch(1, 'move', 180 - i, 430 - i / 2);
    touch(2, 'move', 260 + i * 2, 430 + i / 2);
  }
  assert.equal(moves.length, 0);
  assert.equal(pending.size, 1);
  tick();
  assert.equal(moves.length, 1);
  assert.ok(C.Cartesian3.distance(point, ground(240, 430)) < .01);
  assert.ok(Math.abs(view().range - 6800 * 80 / Math.hypot(200, 40)) < .001);
  touch(1, 'move', 130, 410);
  touch(2, 'move', 350, 450);
  touch(2, 'up', 350, 450);
  assert.equal(moves.length, 2);
  assert.equal(pending.size, 0);
  assert.ok(C.Cartesian3.distance(point, ground(240, 430)) < .01);
  touch(1, 'move', 120, 410);
  touch(1, 'up', 120, 410);
  tick();
  assert.equal(moves.length, 3);
});

test('wheel bursts preserve the total zoom, keep the cursor anchored and limit travel after a stall', t => {
  const { ground, moves, pending, tick, view, wheel } = rig(t);
  const point = ground(240, 390);
  for (let i = 0; i < 6; i++) wheel(-110, 240, 390);
  assert.equal(pending.size, 1);
  assert.equal(moves.length, 0);
  tick(1000);
  assert.equal(moves.length, 1);
  assert.ok(Math.log(homeView().range / view().range) <= .300001);
  for (let i = 0; pending.size && i < 90; i++) tick();
  assert.equal(pending.size, 0);
  assert.ok(Math.abs(view().range - homeView().range * Math.exp(-.0038 * 660)) < .001);
  assert.ok(C.Cartesian3.distance(point, ground(240, 390)) < 30);
});

test('a precise dot anchor survives a wheel burst and releases as the pointer moves', t => {
  let focus, lookups = 0;
  const { ground, tick, wheel } = rig(t, homeView(), false, (_target, x) => {
    ++lookups;
    return x === 240 ? focus : undefined;
  });
  const x = 240.84, y = 390.37;
  const start = ground(x, y);
  const ll = C.Cartographic.fromCartesian(start);
  focus = { x, y, point: { lat: C.Math.toDegrees(ll.latitude), lng: C.Math.toDegrees(ll.longitude) } };
  for (let i = 0; i < 20; ++i) {
    wheel(-40, 240, 390);
    tick();
  }
  assert.equal(lookups, 1);
  assert.ok(C.Cartesian3.distance(start, ground(x, y)) < 25);
  const away = ground(261, 383);
  wheel(-30, 261, 383);
  tick();
  assert.equal(lookups, 2);
  assert.ok(C.Cartesian3.distance(away, ground(261, 383)) < 25);
});

test('reversing a wheel gesture drops its outstanding motion and a touch interrupts a flight immediately', t => {
  const { controls, flights, pending, tick, touch, view, wheel } = rig(t);
  wheel(-260);
  tick();
  const before = view().range;
  wheel(35);
  tick();
  assert.ok(view().range > before);
  const start = view().range;
  controls.flyTo('midtown');
  assert.deepEqual(flights, [destinationView('midtown')]);
  tick(750);
  assert.ok(view().range > start * .9 && view().range < start);
  touch(1, 'down', 180, 430);
  const interrupted = view();
  tick();
  assert.equal(pending.size, 0);
  assert.deepEqual(view(), interrupted);
  assert.deepEqual(flights, [destinationView('midtown'), undefined]);
});

test('slow frames and resuming a hidden tab cannot indefinitely extend a city flight', t => {
  const { controls, flights, pending, tick, view } = rig(t, destinationView('new-york'));
  controls.flyTo('sydney');
  for (let i = 0; i < 9; i++) tick(200);
  assert.ok(view().range < 8000, 'the last step should already be over the city');
  tick(200);
  assert.deepEqual(view(), destinationView('sydney'));
  assert.equal(pending.size, 0);
  controls.flyTo('paris');
  tick(60000);
  assert.equal(pending.size, 0);
  assert.deepEqual(view(), destinationView('paris'));
  assert.deepEqual(flights, [destinationView('sydney'), undefined, destinationView('paris'), undefined]);
});

test('reduced motion lands immediately and center controls preserve the geographic point', t => {
  const { controls, flights, pending, view } = rig(t, homeView(), true);
  controls.flyTo('paris');
  assert.deepEqual(flights, [destinationView('paris'), undefined]);
  assert.deepEqual(view(), destinationView('paris'));
  controls.zoom(1);
  assert.equal(view().lat, destinationView('paris').lat);
  assert.equal(view().lng, destinationView('paris').lng);
  assert.ok(view().range < destinationView('paris').range);
  assert.equal(pending.size, 0);
});

test('small pinch jitter is damped while deliberate zoom lands at the exact finger ratio', t => {
  const { touch, ground, pending, tick, view } = rig(t, { ...destinationView('paris'), range: 2200 });
  const point = ground(225, 430);
  touch(1, 'down', 175, 430);
  touch(2, 'down', 275, 430);
  const bearing = view().bearing;
  let worst = 0;
  for (let i = 0; i < 20; i++) {
    const jitter = i % 2 ? .5 : -.5;
    touch(1, 'move', 175 - jitter, 430 + jitter);
    touch(2, 'move', 275 + jitter, 430 - jitter);
    tick();
    worst = Math.max(worst, Math.abs(view().range / 2200 - 1));
  }
  assert.ok(worst < .006, '±1% separation noise should move the camera less than 0.6%');
  assert.equal(view().bearing, bearing);
  touch(1, 'move', 150, 430);
  touch(2, 'move', 300, 430);
  tick();
  assert.ok(Math.abs(view().range - 2200 / 1.5) < .001);
  assert.equal(pending.size, 0);
  touch(1, 'move', 149, 430);
  touch(2, 'move', 301, 430);
  tick();
  for (let i = 0; pending.size && i < 8; i++) tick();
  assert.equal(pending.size, 0);
  assert.ok(Math.abs(view().range - 2200 / 1.52) < .001);
  assert.ok(C.Cartesian3.distance(point, ground(225, 430)) < .01);
});

test('finger lift completes pending zoom and cancellation drops unpainted samples without a pan jump', t => {
  const { touch, tick, pending, view, moves } = rig(t, destinationView('new-york'));
  const start = view();
  touch(1, 'down', 150, 400);
  touch(2, 'down', 250, 400);
  touch(1, 'move', 149, 400);
  touch(2, 'move', 251, 400);
  tick();
  assert.equal(pending.size, 1);
  touch(2, 'up', 251, 400);
  assert.equal(pending.size, 0);
  assert.ok(Math.abs(view().range - start.range / 1.02) < .001);
  const held = view();
  touch(1, 'move', 151, 401);
  tick();
  assert.deepEqual(view(), held);
  touch(3, 'down', 249, 400);
  touch(1, 'move', 99, 400);
  touch(3, 'move', 299, 400);
  touch(3, 'cancel', 0, 0);
  assert.equal(pending.size, 0);
  tick();
  assert.deepEqual(view(), held);
  const count = moves.length;
  touch(1, 'move', 104, 400);
  tick();
  assert.equal(moves.length, count + 1);
  assert.ok(Math.abs(held.lng - view().lng) < .001);
});

for (const reduced of [true, false]) {
  test('held zoom has constant speed across frame rates and stops on release, reduced=' + reduced, t => {
    const { controls, tick, view, pending } = rig(t, homeView(), reduced);
    controls.holdZoom(1);
    for (const step of [8, 16, 32]) {
      const previous = view();
      for (let i = 0; i < 160 / step; i++) tick(step);
      assert.ok(Math.abs(Math.log(previous.range / view().range) - .504) < 1e-8);
      assert.equal(view().lat, previous.lat);
      assert.equal(view().lng, previous.lng);
    }
    const held = view();
    controls.holdZoom(0);
    assert.equal(pending.size, 0);
    tick(1000);
    assert.deepEqual(view(), held);
    controls.holdZoom(-1);
    tick(500);
    assert.ok(view().range > held.range && view().range < held.range * 1.21);
    controls.stop();
    assert.equal(pending.size, 0);
  });
}

test('reduced motion pinches do not schedule any residual travel', t => {
  const { touch, tick, pending, view } = rig(t, homeView(), true);
  touch(1, 'down', 150, 400);
  touch(2, 'down', 250, 400);
  touch(1, 'move', 149, 400);
  touch(2, 'move', 251, 400);
  tick();
  assert.equal(pending.size, 0);
  assert.ok(Math.abs(view().range - homeView().range / 1.02) < .001);
});

test('moving phone pinches keep the ground point through tilt and twist in all 24 cities', t => {
  const { controls, ground, touch, tick, view } = rig(t);
  for (const { id, arrival } of cityScenes) {
    controls.flyTo(id);
    tick(6000);
    const point = ground(210, 445);
    touch(1, 'down', 160, 445);
    touch(2, 'down', 260, 445);
    for (let i = 1; i <= 12; i++) {
      const radius = 50 + i * 2;
      const angle = C.Math.toRadians(i * 2);
      const x = 210 + i, y = 445 - i;
      const dx = radius * Math.cos(angle), dy = radius * Math.sin(angle);
      touch(1, 'move', x - dx, y - dy);
      touch(2, 'move', x + dx, y + dy);
      tick();
      assert.ok(C.Cartesian3.distance(point, ground(x, y)) < .01, id);
    }
    touch(2, 'up');
    touch(1, 'up');
    assert.ok(Math.abs(view().range - arrival.range / 1.48) < .001, id);
    assert.ok(Math.abs(wrap(view().bearing - arrival.bearing) + 24) < 1, id);
    assert.ok(C.Cartesian3.distance(point, ground(222, 433)) < .01, id);
  }
});

test('the first drag survives loading, including a release before the engine is ready', () => {
  const host = new EventTarget();
  let captured;
  host.setPointerCapture = id => { captured = id; };
  const transfer = captureFirstDrag(host, new AbortController().signal);
  const send = (name, x) => host.dispatchEvent(Object.assign(new Event(name), {
    pointerId: 14, clientX: x, clientY: 80, isPrimary: true, button: 0,
  }));
  send('pointerdown', 10);
  send('pointermove', 93);
  send('pointerup', 93);
  assert.equal(captured, 14);
  assert.deepEqual(transfer(), { id: 14, down: false, from: { x: 10, y: 80 }, to: { x: 93, y: 80 } });
});

test('scrolling in toward the One World Trade clearance boundary cannot push the camera out', t => {
  const initial = { ...homeView(), lat: 40.7127, lng: -74.006, range: 320, flat: true };
  assert.equal(minRange(initial), 320);
  const { wheel, tick, view, ground } = rig(t, initial);
  const target = C.Cartographic.fromCartesian(ground(30, 400));
  assert.ok(minRange({ lat: C.Math.toDegrees(target.latitude), lng: C.Math.toDegrees(target.longitude) }) > 320);
  wheel(-110, 30, 400);
  tick();
  assert.equal(view().range, 320);
});

test('plus and wheel never zoom out from a low-rise close-up below 320 m', t => {
  const point = Object.values(frontages.cities).find(p => p.panel[3] < 30);
  const initial = { ...homeView(), lng: point.lng, lat: point.lat, range: 180 };
  assert.ok(minRange(initial) < initial.range);
  const { controls, tick, view, wheel } = rig(t, initial);
  controls.zoom(1);
  for (let i = 0; i < 40; ++i) {
    const previous = view().range;
    tick();
    assert.ok(view().range <= previous + 1e-6);
  }
  assert.equal(view().range, minRange(initial));
  wheel(-550);
  tick();
  assert.equal(view().range, minRange(initial));
});
