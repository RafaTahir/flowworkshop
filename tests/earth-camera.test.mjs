import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { earthCamera } from '../src/components/earthCamera.ts';
import { destinationView, homeView } from '../src/lib/earthView.ts';

// Exercise Cesium's actual ellipsoid and camera math without needing a GPU.
const C = createRequire(import.meta.url)('cesium');
function rig(t, initial = homeView(), reduced = false) {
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
    view => moves.push({ ...view }), abort.signal, to => flights.push(to));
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
    touch: (pointerId, type, x, y) => send('pointer' + type, x, y, { pointerId }),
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
  for (let i = 0; i < 28; i++) tick(200);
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
