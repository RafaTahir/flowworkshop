import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { captureFirstDrag, earthCamera } from '../src/components/earthCamera.ts';
import { cityScenes, destinationView, homeView, minRange, wrap } from '../src/lib/earthView.ts';
import { cityViews, shibuya, siteAt, sites, viewMethod, viewName } from '../src/features/street/splatSites.ts';
import { aimLandmark, centreLandmark, landmarkStart, setLandmarkDepth, stepLandmark } from '../src/features/street/landmarkPose.ts';

// Exercise Cesium's actual ellipsoid and camera math without needing a GPU.
const require = createRequire(import.meta.url);
const C = require('cesium');
const frontages = require('../src/data/earthFrontages.json');
function rig(t, initial = homeView(), reduced = false, wheelFocus, duringLoad, detail) {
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
    clientWidth: 400, clientHeight: 800, getBoundingClientRect: () => ({ left: 12, top: 20, height: 800 }),
    setPointerCapture() {}, ownerDocument: { defaultView: window },
  });
  const scene = { canvas: host, drawingBufferWidth: 400, drawingBufferHeight: 800,
    mode: C.SceneMode.SCENE3D, mapProjection: new C.GeographicProjection(), requestRender() {} };
  scene.camera = new C.Camera(scene);
  const moves = [], flights = [];
  const touch = (pointerId, type, x, y) => send('pointer' + type, x, y,
    { pointerId, pointerType: 'touch', isPrimary: pointerId === 1 });
  const wheel = (deltaY, x = 200, y = 400, extra = {}) => send('wheel', x, y, { deltaY, ...extra });
  let input;
  if (duringLoad) {
    const take = captureFirstDrag(host, abort.signal);
    duringLoad({ touch, wheel, send });
    input = take();
    assert.equal(take(), undefined, 'only transfer once');
  }
  const controls = earthCamera(C, { scene, resize() {} }, host, { ...initial },
    view => moves.push({ ...view }), abort.signal, to => flights.push(to), input, undefined, wheelFocus, detail);
  moves.length = 0;
  function tick(ms = 16) {
    time += ms;
    const callbacks = [...pending.values()];
    pending.clear();
    for (const frame of callbacks) frame(time);
  }
  function send(type, x, y, props) {
    return host.dispatchEvent(Object.assign(new Event(type, { cancelable: true }),
      { clientX: x + 12, clientY: y + 20, button: 0, buttons: 1, ...props }));
  }
  return {
    moves, flights, controls, tick, pending, view: controls.getEarthView,
    ground: (x, y) => scene.camera.pickEllipsoid(new C.Cartesian2(x, y)),
    wheel, touch,
  };
}

test('all 24 city view lists lead to the requested place and keep similar photographs distinct', t => {
  const entered = [];
  const lens = {
    depth: 0,
    zoom(value, point) { this.depth = value; entered.push(siteAt(point)?.id); },
    exit() { this.depth = 0; },
  };
  const { controls, view, pending } = rig(t, homeView(), true, undefined, undefined, lens);
  for (const city of cityScenes) {
    const choices = cityViews(city.id);
    assert.ok(choices.length >= 2);
    assert.equal(new Set(choices.map(viewName)).size, choices.length);
    for (const site of choices) {
      assert.equal(site.city, city.id);
      if (site.id === 'shibuya') assert.match(viewMethod(site), /photogrammetry · Oct 2014/);
      else if (site.id === 'saint-jacques') assert.match(viewMethod(site), /photogrammetry · Published Apr 2019/);
      else if (site.id === 'artillery') assert.match(viewMethod(site), /scan · Jun 2024/);
      else assert.match(viewMethod(site), /Estimated depth/);
      controls.exploreLandmark(site);
      assert.equal(entered.at(-1), site.id);
      assert.equal(view().range, minRange(site));
      assert.equal(pending.size, 0);
      controls.zoom(-1);
      assert.equal(lens.depth, 0);
      assert.ok(view().range > minRange(site));
    }
  }
  assert.deepEqual(entered.sort(), sites.map(s => s.id).sort());
});

test('every landmark supports four-way steps and returns to its own starting angle and depth', () => {
  for (const site of sites) {
    const pose = {};
    centreLandmark(site, pose);
    setLandmarkDepth(site, pose, landmarkStart);
    assert.equal(pose.yaw, site.id === 'lower-manhattan' ? -.36 : 0);
    assert.equal(pose.pitch, site.id === 'artillery' ? -.06 : 0);
    const start = { ...pose };
    assert.ok(stepLandmark(site, pose, 'right') && pose.yaw > start.yaw, site.name);
    assert.ok(stepLandmark(site, pose, 'left') && Math.abs(pose.yaw - start.yaw) < 1e-8);
    assert.ok(stepLandmark(site, pose, 'up'));
    assert.ok(site === shibuya ? pose.pitch > start.pitch : pose.pitch < start.pitch);
    assert.ok(stepLandmark(site, pose, 'down') && Math.abs(pose.pitch - start.pitch) < 1e-8);
    assert.equal(pose.zoom, start.zoom);
    assert.equal(pose.progress, start.progress);
    setLandmarkDepth(site, pose, 2.4);
    aimLandmark(site, pose, 5, -5);
    centreLandmark(site, pose);
    setLandmarkDepth(site, pose, landmarkStart);
    assert.deepEqual(pose, start);
  }
});

test('one reverse tap moves off a drag boundary, including after zooming into Shibuya', () => {
  for (const site of sites) {
    const pose = {};
    centreLandmark(site, pose);
    setLandmarkDepth(site, pose, landmarkStart);
    aimLandmark(site, pose, 100, -100);
    setLandmarkDepth(site, pose, 2.4);
    const limit = pose.pitch;
    assert.equal(stepLandmark(site, pose, site === shibuya ? 'down' : 'up'), false);
    assert.equal(stepLandmark(site, pose, site === shibuya ? 'up' : 'down'), true);
    assert.ok(pose.pitch > limit);
    assert.ok(stepLandmark(site, pose, 'left'));
  }
});

test('local controls cancel pending travel and leave the globe anchor and selection alone', t => {
  const actions = [];
  const detail = {
    depth: 0, zoom(value) { this.depth = value; },
    adjust(action) { actions.push(action); }, exit() { this.depth = 0; },
  };
  const { controls, pending, tick, view, wheel } = rig(t, homeView(), false, undefined, undefined, detail);
  controls.adjustLandmark('up');
  assert.deepEqual(actions, []);
  controls.exploreLandmark(shibuya);
  tick(3000);
  const before = view();
  assert.equal(detail.depth, landmarkStart);
  wheel(-85);
  assert.equal(pending.size, 1);
  controls.adjustLandmark('right');
  assert.equal(pending.size, 0);
  controls.holdZoom(1);
  controls.adjustLandmark('reset');
  tick(16);
  assert.equal(pending.size, 0);
  assert.deepEqual(view(), before);
  assert.equal(detail.depth, landmarkStart);
  assert.deepEqual(actions, ['right', 'reset']);
});

test('an interrupted landmark flight never loads its view and a replacement loads once on arrival', t => {
  const arrived = [];
  const lens = {
    depth: 0,
    zoom(value, point) { this.depth = value; arrived.push(siteAt(point)?.id); },
    exit() { this.depth = 0; },
  };
  const { controls, tick, pending, touch } = rig(t, homeView(), false, undefined, undefined, lens);
  controls.exploreLandmark(cityViews('tokyo')[0]);
  tick(90);
  touch(1, 'down', 200, 450);
  touch(1, 'up', 200, 450);
  tick(3000);
  assert.deepEqual(arrived, []);
  const selected = cityViews('london')[0];
  controls.exploreLandmark(selected);
  for (let i = 0; i < 50 && pending.size; i++) tick(50);
  assert.deepEqual(arrived, [selected.id]);
  controls.flyTo('london');
  tick(3000);
  assert.equal(lens.depth, 0);
  assert.deepEqual(arrived, [selected.id]);
});

test('zoom continues through local clearance and reverses without changing the globe anchor', t => {
  const start = destinationView('london');
  start.range = minRange(start);
  const lens = {
    depth: 0, drags: 0,
    zoom(depth) { this.depth = Math.min(2.4, depth); },
    drag() { this.drags++; }, exit() { this.depth = 0; },
  };
  const { controls, view, tick, wheel, touch } = rig(t, start, true, undefined, undefined, lens);
  controls.zoom(1);
  assert.ok(lens.depth > .57);
  wheel(-95); tick();
  assert.ok(lens.depth > .92);
  touch(1, 'down', 165, 400);
  touch(1, 'move', 155, 400);
  tick();
  assert.equal(lens.drags, 1);
  touch(2, 'down', 245, 400);
  touch(2, 'move', 290, 400);
  tick();
  assert.ok(lens.depth > 1.28);
  touch(1, 'up', 155, 400);
  touch(2, 'up', 290, 400);
  assert.deepEqual(view(), start);
  controls.zoom(-1);
  controls.zoom(-1);
  controls.zoom(-1);
  assert.equal(lens.depth, 0);
  assert.ok(view().range > start.range);
  assert.equal(view().lat, start.lat);
  assert.equal(view().lng, start.lng);
  controls.holdZoom(1);
  for (let n = 0; n < 45; n++) tick();
  controls.holdZoom(0);
  assert.ok(lens.depth > 1);
  controls.flyTo('new-york');
  tick();
  assert.equal(lens.depth, 0);
  assert.deepEqual(view(), destinationView('new-york'));
});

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

test('cold-start wheel bursts retain the cursor, normalize units and drop reversed travel', t => {
  const { pending, view, ground, tick, wheel, flights } = rig(t, homeView(), false, undefined, ({ wheel }) => {
    assert.equal(wheel(200, 190, 390), false, 'prevent default scrolling while loading');
    wheel(-2, 240, 390, { deltaMode: 1 });
    wheel(-40, 240, 390, { ctrlKey: true });
    wheel(-.1, 240, 390, { deltaMode: 2 });
  });
  const point = ground(240, 390);
  assert.equal(pending.size, 1);
  tick(1000);
  assert.ok(Math.log(homeView().range / view().range) <= .300001);
  wheel(-110, 240, 390);
  for (let i = 0; pending.size && i < 90; i++) tick();
  assert.equal(pending.size, 0);
  assert.ok(Math.abs(view().range - homeView().range * Math.exp(-.0038 * (36 + 80 + 110) - .013 * 40)) < .001);
  assert.ok(C.Cartesian3.distance(point, ground(240, 390)) < 30);
  assert.deepEqual(flights, []);
});

function earlyPinch({ touch }) {
  touch(1, 'down', 130, 400);
  touch(1, 'move', 150, 400);
  touch(2, 'down', 250, 400);
  touch(1, 'move', 120, 420);
  touch(2, 'move', 320, 420);
}

test('a pinch spanning startup keeps the original midpoint and continues at the current separation', t => {
  const initial = destinationView('london');
  const point = C.Cartesian3.fromDegrees(initial.lng, initial.lat);
  const { controls, pending, view, touch, ground, tick, flights } = rig(t, initial, false, undefined, earlyPinch);
  assert.equal(view().range, initial.range / 2);
  assert.ok(C.Cartesian3.distance(point, ground(220, 420)) < .01);
  assert.ok(controls.wasDragged());
  assert.equal(pending.size, 0);
  touch(1, 'move', 100, 420);
  touch(2, 'move', 350, 420);
  tick();
  assert.ok(Math.abs(view().range - initial.range / 2.5) < .001);
  assert.ok(C.Cartesian3.distance(point, ground(225, 420)) < .01);
  assert.deepEqual(flights, []);
});

test('releasing both fingers before startup keeps the last pinch, without stuck contacts', t => {
  const initial = homeView();
  const { view, touch, tick, pending } = rig(t, initial, true, undefined, events => {
    earlyPinch(events);
    events.touch(1, 'up', 120, 420);
    events.send('lostpointercapture', 120, 420, { pointerId: 1 });
    events.touch(2, 'up', 320, 420);
  });
  assert.equal(view().range, initial.range / 2);
  assert.equal(pending.size, 0);
  const before = view();
  touch(3, 'down', 200, 400);
  touch(3, 'move', 240, 400);
  tick();
  assert.notEqual(view().lng, before.lng);
  assert.equal(view().range, before.range);
});

test('a finger remaining down at startup can pan without changing pinch scale', t => {
  const initial = destinationView('london');
  const point = C.Cartesian3.fromDegrees(initial.lng, initial.lat);
  const { view, touch, tick, ground } = rig(t, initial, false, undefined, events => {
    earlyPinch(events);
    events.touch(1, 'up', 120, 420);
    events.touch(2, 'move', 330, 420);
  });
  assert.ok(C.Cartesian3.distance(point, ground(230, 420)) < .01);
  touch(2, 'move', 340, 420);
  tick();
  assert.equal(view().range, initial.range / 2);
  assert.ok(C.Cartesian3.distance(point, ground(240, 420)) < .01);
});

for (const action of ['tap', 'blur']) {
  test('a ' + action + ' discards any pending wheel motion before startup', t => {
    const { view, pending, controls } = rig(t, homeView(), false, undefined, ({ wheel, touch }) => {
      wheel(-150);
      if (action === 'blur') window.dispatchEvent(new Event('blur'));
      else {
        touch(1, 'down', 210, 420);
        touch(1, 'up', 210, 420);
      }
    });
    assert.deepEqual(view(), homeView());
    assert.equal(controls.wasDragged(), false);
    assert.equal(pending.size, 0);
  });
}

test('a cancelled pinch leaves its surviving finger ready to pan', t => {
  const initial = destinationView('london');
  const { view, touch, pending, tick } = rig(t, initial, false, undefined, events => {
    earlyPinch(events);
    events.touch(1, 'cancel', 120, 420);
  });
  assert.equal(view().range, initial.range);
  assert.equal(view().lat, initial.lat);
  assert.ok(Math.abs(view().lng - initial.lng) < 1e-9);
  assert.equal(pending.size, 0);
  touch(2, 'move', 290, 420);
  tick();
  assert.ok(Math.abs(view().lng - initial.lng) > 1e-5);
  assert.equal(view().range, initial.range);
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
