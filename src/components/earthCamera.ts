import type { CesiumWidget, PerspectiveFrustum } from 'cesium';
import type { EarthPerformanceProfile } from '../lib/earthPerformance';
import { landmarkStart, type LandmarkAction } from '../features/street/landmarkPose.ts';
import type { GlobeHandle } from './GlobeScene';
import { globeRegionView } from '../lib/seaFocus.ts';
import { cityScenes, clamp, destinationView, ease, homeRange, homeView, minRange, tilt, wrap, type EarthView, type Point } from '../lib/earthView.ts';

export type Engine = typeof import('cesium');
type Pixel = { x: number; y: number };
type WheelFocus = (target: EventTarget | null, x: number, y: number) => (Pixel & { point: Point }) | undefined;
type Contact = { from: Pixel; to: Pixel };
type Pinch = { last: number; pendingScale: number; turn: number; surface?: Point };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const logMix = (a: number, b: number, t: number) => a * Math.pow(b / a, t);

type InitialContact = Contact & { id: number; down: boolean };
type InitialDrag = InitialContact & { second?: InitialContact };
type InitialWheel = { amount: number; at: Pixel };

function position(e: MouseEvent) { return { x: e.clientX, y: e.clientY }; }
function wheelAmount(e: WheelEvent, height: number) {
  const pixels = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? height : 1);
  return clamp(-pixels * (e.ctrlKey ? .013 : .0038), -1.35, 1.35);
}

// Keep only the latest gesture while the engine downloads. Two endpoints
// per finger (or one accumulated wheel delta) suffice even on a slow link.
export function captureFirstDrag(host: HTMLElement, signal: AbortSignal) {
  const pending = new AbortController();
  const options = { signal: pending.signal };
  let drag: InitialDrag | undefined;
  let wheel: InitialWheel | undefined;
  function clear() { drag = undefined; wheel = undefined; }
  function dispose() { pending.abort(); clear(); }
  signal.addEventListener('abort', dispose, { once: true });
  host.ownerDocument?.defaultView?.addEventListener('blur', clear, options);
  host.addEventListener('wheel', event => {
    event.preventDefault();
    if (drag?.down || drag?.second?.down) return;
    const delta = wheelAmount(event, event.deltaMode === 2 ? host.clientHeight : 0);
    if (!delta) return;
    const previous = wheel && wheel.amount * delta > 0 ? wheel.amount : 0;
    wheel = { at: position(event), amount: previous + delta };
    drag = undefined;
  }, { ...options, passive: false });
  host.addEventListener('pointerdown', event => {
    if (event.button !== 0 || (drag?.down && drag.second?.down)) return;
    const held = drag?.down ? drag : drag?.second?.down ? drag.second : undefined;
    if (!held && !event.isPrimary) return;
    const from = position(event);
    const contact = { from, to: from, id: event.pointerId, down: true };
    // Start measuring separation when the second finger touches down.
    drag = held ? { id: held.id, down: true, from: held.to, to: held.to, second: contact } : contact;
    wheel = undefined;
    host.setPointerCapture(event.pointerId);
  }, options);
  function finger(id: number) {
    return drag?.id === id ? drag : drag?.second?.id === id ? drag.second : undefined;
  }
  host.addEventListener('pointermove', event => {
    const current = finger(event.pointerId);
    if (!current?.down) return;
    const to = position(event);
    if (drag?.second && !(drag.down && drag.second.down)) {
      // After lift-off, translate both endpoints to preserve the final scale.
      const dx = to.x - current.to.x, dy = to.y - current.to.y;
      if (Math.hypot(dx, dy) < 4) return;
      const other = current === drag ? drag.second : drag;
      other.to = { x: other.to.x + dx, y: other.to.y + dy };
    }
    current.to = to;
  }, options);
  const end = (event: PointerEvent) => {
    const current = finger(event.pointerId);
    if (!current?.down) return;
    current.down = false;
    if (event.type === 'pointerup') return;
    // A cancelled gesture must not move the camera. A surviving finger can
    // still start a fresh drag at its last physical position.
    const remaining = current === drag ? drag?.second : drag;
    drag = remaining?.down ? { id: remaining.id, down: true, from: remaining.to, to: remaining.to } : undefined;
  };
  host.addEventListener('pointerup', end, options);
  host.addEventListener('pointercancel', end, options);
  host.addEventListener('lostpointercapture', end, options);
  return () => {
    const input = drag ?? wheel;
    signal.removeEventListener('abort', dispose);
    dispose();
    return input;
  };
}

// CesiumWidget already owns the browser's frame loop. Consume the newest
// input just before scene.render checks the camera, avoiding a frame of lag.
function frameScheduler(widget: CesiumWidget, signal: AbortSignal) {
  const event = widget.scene.preUpdate;
  if (!event) return { schedule: requestAnimationFrame, cancel: cancelAnimationFrame };
  let next: FrameRequestCallback | undefined;
  let id = 0;
  const remove = event.addEventListener(() => {
    const fn = next;
    if (!fn) return;
    next = undefined;
    fn(performance.now());
  });
  signal.addEventListener('abort', remove, { once: true });
  return {
    schedule(fn: FrameRequestCallback) { next = fn; return ++id; },
    cancel(key: number) { if (key === id) next = undefined; },
  };
}

// Past local clearance, continue the same logarithmic zoom in a splat scene.
// The globe pose stays geographic and remains valid when saved or restored.
export interface DetailLens {
  readonly depth: number;
  zoom: (depth: number, focus: Point, view: EarthView) => void;
  drag: (dx: number, dy: number) => void;
  adjust: (action: LandmarkAction) => void;
  exit: () => void;
}

export function earthCamera(C: Engine, widget: CesiumWidget, host: HTMLElement, view: EarthView,
  changed: (view: EarthView, manual: boolean, projectionScale: number) => void, signal: AbortSignal,
  onFlight?: (destination: EarthView | undefined) => void, initialInput?: InitialDrag | InitialWheel,
  profile?: EarthPerformanceProfile, wheelFocus?: WheelFocus, detail?: DetailLens) {
  const { scene } = widget;
  const { schedule, cancel } = frameScheduler(widget, signal);
  const { camera } = scene;
  const { toRadians, toDegrees } = C.Math;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const fingers = new Map<number, Contact>();
  const target = new C.Cartesian3();
  const cartesian = new C.Cartesian3();
  const screen = new C.Cartesian2();
  const coordinates = new C.Cartographic();
  const offset = new C.HeadingPitchRange();
  let center: Pixel;
  let bounds: DOMRect;
  let projectionScale: number;
  let wheelPoint: Point | undefined;
  let frame: number | undefined;
  let gesturePending = false;
  let pinch: Pinch | undefined;
  let panStarted = false;
  let orbit = false;
  let flying = false;
  let targetRange = view.range;
  let cursor: Pixel | undefined;
  let wheelPixel: Pixel | undefined;
  let lastZoom = 0;
  let zooming = false;
  let holding = false;
  let dragged = false;
  const rangeNow = () => detail?.depth ? view.range * Math.exp(-detail.depth) : view.range;
  function stop() {
    if (frame !== undefined) cancel(frame);
    wheelPoint = undefined;
    wheelPixel = undefined;
    frame = undefined;
    if (gesturePending) for (const finger of fingers.values()) finger.from = finger.to;
    gesturePending = false;
    pinch = undefined;
    zooming = false;
    holding = false;
    targetRange = rangeNow();
    if (flying) {
      flying = false;
      onFlight?.(undefined);
    }
  }
  function setPose() {
    view.lat = clamp(view.lat, -89.9, 89.9);
    view.lng = wrap(view.lng);
    offset.heading = toRadians(view.bearing);
    offset.pitch = toRadians(tilt(view) - 90);
    offset.range = view.range;
    camera.lookAt(C.Cartesian3.fromDegrees(view.lng, view.lat, 0, undefined, target), offset);
    camera.lookAtTransform(C.Matrix4.IDENTITY);
  }
  function update(manual = false, posed = false) {
    if (!posed) setPose();
    scene.requestRender();
    changed(view, manual, projectionScale);
  }
  function resize() {
    widget.resize();
    bounds = host.getBoundingClientRect();
    wheelPoint = undefined;
    wheelPixel = undefined;
    if (pinch) pinch.surface = undefined;
    center = { x: host.clientWidth / 2, y: host.clientHeight / 2 };
    const ratio = Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight);
    const frustum = camera.frustum as PerspectiveFrustum;
    // Keep the skyline below the header on portrait screens, and the whole
    // globe between the controls even on short landscape displays.
    projectionScale = host.clientHeight < 540 ? .51 : .398;
    frustum.fov = 2 * Math.atan(projectionScale * Math.max(ratio, 1 / ratio));
    update();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  signal.addEventListener('abort', () => { stop(); observer.disconnect(); });
  function pick(pixel: Pixel): Point | undefined {
    screen.x = pixel.x;
    screen.y = pixel.y;
    const world = camera.pickEllipsoid(screen, undefined, cartesian);
    if (!world) return;
    const point = C.Cartographic.fromCartesian(world, undefined, coordinates);
    return { lng: toDegrees(point.longitude), lat: toDegrees(point.latitude) };
  }
  // Solve again after changing pitch, distance or heading. Keeping the surface
  // under the gesture fixed also works when crossing the antimeridian.
  function anchor(before: Pixel, after: Pixel, range: number, bearingDelta = 0, surface?: Point) {
    if (detail?.depth) {
      if (range < view.range * .999) {
        if (after.x !== before.x || after.y !== before.y) detail.drag(before.x - after.x, before.y - after.y);
        detail.zoom(Math.log(view.range / range), view, view);
        return;
      }
      detail.exit();
      range = Math.max(range, view.range);
      surface = undefined;
    }
    // The look-at target is already exact. Ray intersections at planetary
    // distance otherwise introduce tiny errors on every held-button frame.
    const centered = before.x === after.x && before.y === after.y &&
      before.x === center.x && before.y === center.y;
    const point = centered ? undefined : surface ?? pick(before);
    const old = view.range;
    const floor = range >= 480000 ? 1 : minRange(range < old && point ? point : view);
    // A tower under the cursor can require more clearance than the
    // current camera centre. Stop at the boundary without reversing an
    // inward scroll. A moving pinch still pans and rechecks its new centre.
    view.range = clamp(range, range < old ? Math.min(old, floor) : floor, 26000000);
    function continueZoom() {
      if (detail && range < old && range < view.range * .999 && view.range < 18000) {
        detail.zoom(Math.log(view.range / range), point ?? view, view);
      }
    }
    if (old === view.range && !bearingDelta && before.x === after.x && before.y === after.y) {
      continueZoom();
      return point;
    }
    view.bearing = wrap(view.bearing + bearingDelta);
    let posed = false;
    if (point) {
      // Subpixel tolerance scales with altitude. Avoid a duplicate Cesium
      // transform when the last ray already landed at the intended point.
      const tolerance = Math.max(1e-8, view.range * (profile?.efficient ? 5e-11 : 1.8e-11));
      for (let i = 0; i < 8; ++i) {
        setPose();
        const now = pick(after);
        if (!now) break;
        const dy = point.lat - now.lat;
        const dx = wrap(point.lng - now.lng);
        if (Math.abs(dx) + Math.abs(dy) < tolerance) { posed = true; break; }
        view.lat += dy;
        view.lng += dx;
      }
    } else if (old === view.range) {
      view.lng += (before.x - after.x) * .18;
      view.lat += (after.y - before.y) * .18;
    }
    if (!centered && view.range < 480000) {
      const limit = minRange(view);
      if (limit > view.range) { view.range = limit; posed = false; }
    }
    if (view.range > 80000 && old <= 80000) view.flat = false;
    update(true, posed);
    continueZoom();
    // Keep the original pinch point for the next frame. Re-pick after a
    // coverage limit or a missed ray shifts the point beneath the fingers.
    return posed ? point : undefined;
  }
  function zoomFrame(time: number) {
    const elapsed = clamp(time - lastZoom, 4, 36);
    lastZoom = time;
    const original = rangeNow();
    const gap = Math.log(targetRange / original);
    // Cap travel per frame so a decoder stall cannot skip a whole district.
    const limit = Math.min(.3, elapsed * .016);
    const travel = clamp(gap * (1 - Math.exp(-elapsed / 68)), -limit, limit);
    const done = motion.matches || Math.abs(gap - travel) < .002;
    const at = cursor ?? center;
    wheelPoint = anchor(at, at, done ? targetRange : original * Math.exp(travel), 0, wheelPoint);
    if (done || Math.abs(rangeNow() - original) < .001) stop();
    else frame = schedule(zoomFrame);
  }
  function zoom(amount: number, at?: Pixel, target: EventTarget | null = null) {
    if (!amount) return;
    if (!zooming) {
      stop();
      zooming = true;
      lastZoom = performance.now() - 8;
    }
    // Discard outstanding travel on reversal. Trackpads can deliver many
    // wheel events per refresh, all of which contribute to one camera pose.
    if ((targetRange - rangeNow()) * amount > 0) targetRange = rangeNow();
    if (!at || wheelPixel?.x !== at.x || wheelPixel?.y !== at.y) {
      const focus = at && amount > 0 ? wheelFocus?.(target, at.x, at.y) : undefined;
      cursor = focus ?? at;
      wheelPoint = focus?.point;
      wheelPixel = at;
    }
    // anchor() enforces local clearance, including low-rise views below 320 m.
    targetRange = clamp(targetRange * Math.exp(-amount), 1, 26000000);
    if (motion.matches && !at) zoomFrame(performance.now());
    else if (frame === undefined) frame = schedule(zoomFrame);
  }
  function holdZoom(direction: number) {
    if (!direction) {
      if (holding) stop();
      return;
    }
    stop();
    holding = true;
    let last = performance.now();
    function advance(time: number) {
      // Constant travel in log distance on both 60 Hz and 120 Hz screens.
      // Only move while pressed, with no easing tail after the user lets go.
      const elapsed = clamp(time - last, 0, 60);
      last = time;
      if (elapsed) {
        const original = rangeNow();
        anchor(center, center, original * Math.exp(-direction * elapsed * .00315));
        if (Math.abs(original - rangeNow()) < .0001) { stop(); return; }
      }
      frame = schedule(advance);
    }
    frame = schedule(advance);
  }
  function fly(to: EarthView, enterLandmark = false) {
    detail?.exit();
    const start = performance.now();
    stop();
    flying = true;
    onFlight?.(to);
    const from = { ...view };
    let last = start;
    let cadence = 16;
    let elapsed = 0;
    const delta = wrap(to.lng - from.lng);
    const span = Math.hypot(delta * Math.cos(to.lat * Math.PI / 180), to.lat - from.lat);
    const peak = Math.max(from.range, to.range, Math.min(homeRange, span * 180000));
    const ascend = Math.log(peak / from.range);
    const descend = Math.log(peak / to.range);
    const split = ascend / (ascend + descend || 1);
    let duration = clamp(640 + (ascend + descend) * 165, 750, profile?.settings.flight ?? 2070);
    function step(time: number) {
      // Smooth a single missed frame. On slower displays, follow the actual
      // cadence so the last frame doesn't jump from orbit to street level.
      const wall = time - start;
      const interval = Math.max(0, time - last);
      // Leave headroom for the last city tiles and the compositor if even
      // orbital frames are slow. Never change the pace late in the descent.
      if (elapsed < duration * .45 && Math.min(cadence, interval) > 85) duration = Math.min(duration, 1600);
      const deltaTime = Math.min(interval, Math.max(80, cadence * 1.5));
      cadence = clamp(interval, 16, 320);
      const lag = Math.max(0, wall - elapsed - deltaTime);
      elapsed = Math.max(wall - (duration - wall) * .65,
        elapsed + deltaTime + Math.min(deltaTime * .35, lag * .25));
      last = time;
      // Reserve time for the final drawing and presentation on a busy GPU.
      if (motion.matches || elapsed >= duration || wall + cadence * 1.5 >= 2150) {
        view = { ...to };
        update();
        stop();
        // Only an explicit landmark choice continues past the local floor.
        // An interrupted flight never reaches this step or requests a scan.
        if (enterLandmark) detail?.zoom(landmarkStart, view, view);
        return;
      }
      const t = elapsed / duration;
      const pan = ease(clamp((t - Math.max(0, split - .45)) / .45, 0, 1));
      view.lat = mix(from.lat, to.lat, pan);
      view.lng = from.lng + delta * pan;
      view.range = t < split ? logMix(from.range, peak, ease(t / split))
        : logMix(peak, to.range, ease((t - split) / (1 - split)));
      view.bearing = from.bearing + wrap(to.bearing - from.bearing) * ease(t);
      view.flat = t < .5 ? from.flat : to.flat;
      update();
      frame = schedule(step);
    }
    step(last);
  }
  host.addEventListener('wheel', e => {
    e.preventDefault();
    zoom(wheelAmount(e, bounds.height), { x: e.clientX - bounds.left, y: e.clientY - bounds.top }, e.target);
  }, { passive: false, signal });
  function queueGesture() {
    if (gesturePending) return;
    if (zooming || holding || flying) stop();
    gesturePending = true;
    frame = schedule(applyGesture);
  }
  function applyGesture(time: number, final = false) {
    frame = undefined;
    gesturePending = false;
    const [a, b] = fingers.values();
    const { left, top } = bounds;
    if (b) {
      // Use both fingers from the same frame, never a moving finger and
      // the stale half of a pinch. Rotation shares the same focal point.
      const mid = (p: Pixel, q: Pixel) => ({ x: (p.x + q.x) / 2 - left, y: (p.y + q.y) / 2 - top });
      const span = (p: Pixel, q: Pixel) => Math.max(8, Math.hypot(p.x - q.x, p.y - q.y));
      const angle = (p: Pixel, q: Pixel) => Math.atan2(p.y - q.y, p.x - q.x);
      const start = span(a.from, b.from), end = span(a.to, b.to);
      pinch ??= { last: time - 16, pendingScale: 0, turn: 0 };
      const elapsed = clamp(time - pinch.last, 4, 64);
      pinch.last = time;
      // Lightly filter tiny oscillations in measured finger separation.
      // Follow deliberate strokes directly. Settle the exact ratio even if
      // the user pauses between samples, and flush it before a finger lifts.
      const scale = Math.log(end / start) + pinch.pendingScale;
      const blend = clamp((.1 - Math.abs(scale)) / .09, 0, 1);
      const residual = scale * Math.exp(-elapsed / 24) * blend * blend;
      pinch.pendingScale = final || motion.matches || Math.abs(residual) < .0006 ? 0 : residual;
      let twist = 0;
      if (view.range < 20000 && Math.min(start, end) >= 32) {
        // A pixel of lateral finger noise should not rotate the skyline.
        // Accumulate slow intentional turns, including across ±180 degrees.
        const turn = pinch.turn + wrap(toDegrees(angle(a.from, b.from) - angle(a.to, b.to)));
        const threshold = toDegrees(1.5 / end);
        pinch.turn = clamp(turn, -threshold, threshold);
        twist = turn - pinch.turn;
      } else pinch.turn = 0;
      const before = mid(a.from, b.from), after = mid(a.to, b.to);
      if (scale || twist || before.x !== after.x || before.y !== after.y) {
        pinch.surface = anchor(before, after, rangeNow() * Math.exp(pinch.pendingScale - scale), twist, pinch.surface);
      }
      if (pinch.pendingScale) queueGesture();
      b.from = b.to;
    } else if (detail?.depth) {
      detail.drag(a.from.x - a.to.x, a.from.y - a.to.y);
    } else if (orbit) {
      view.bearing = wrap(view.bearing + (a.to.x - a.from.x) * .35);
      update(true);
    } else {
      const local = (p: Pixel) => ({ x: p.x - left, y: p.y - top });
      anchor(local(a.from), local(a.to), view.range);
    }
    a.from = a.to;
  }
  function flushGesture() {
    if (!gesturePending) return;
    if (frame !== undefined) cancel(frame);
    applyGesture(performance.now(), true);
  }
  host.addEventListener('pointerdown', e => {
    if ((e.button !== 0 && e.button !== 2) || fingers.size >= 2) return;
    flushGesture();
    stop();
    panStarted = false;
    if (!fingers.size) dragged = false;
    const start = position(e);
    fingers.set(e.pointerId, { from: start, to: start });
    if (fingers.size > 1) dragged = true;
    if (e.target instanceof Element) e.target.setPointerCapture(e.pointerId);
  }, { signal });
  host.addEventListener('pointermove', e => {
    const finger = fingers.get(e.pointerId);
    if (!finger) return;
    const now = position(e);
    if (fingers.size === 1 && !panStarted && Math.hypot(now.x - finger.from.x, now.y - finger.from.y) < 4) return;
    panStarted = true;
    dragged = true;
    finger.to = now;
    orbit = e.buttons === 2 || e.shiftKey;
    queueGesture();
  }, { signal });
  const release = (e: PointerEvent) => {
    if (!fingers.has(e.pointerId)) return;
    if (e.type === 'pointerup') flushGesture();
    else if (gesturePending) stop();
    pinch = undefined;
    // Ignore tiny lift-off jitter without turning a completed pinch into
    // a tap on a city. A new drag can start with the remaining finger.
    panStarted = false;
    fingers.delete(e.pointerId);
  };
  host.addEventListener('pointerup', release, { signal });
  host.addEventListener('pointercancel', release, { signal });
  host.addEventListener('lostpointercapture', release, { signal });
  host.addEventListener('contextmenu', e => e.preventDefault(), { signal });
  window.addEventListener('blur', () => { fingers.clear(); stop(); }, { signal });
  const local = (p: Pixel) => ({ x: p.x - bounds.left, y: p.y - bounds.top });
  if (initialInput && 'amount' in initialInput) {
    const { amount, at } = initialInput;
    zoom(amount, local(at));
  } else if (initialInput?.second) {
    const { second } = initialInput;
    dragged = true;
    fingers.set(initialInput.id, initialInput);
    fingers.set(second.id, second);
    applyGesture(performance.now(), true);
    for (const contact of [initialInput, second]) {
      if (!contact.down) fingers.delete(contact.id);
    }
    if (fingers.size < 2) pinch = undefined;
  } else if (initialInput) {
    const { id, from, to, down } = initialInput;
    if (Math.hypot(to.x - from.x, to.y - from.y) >= 4) {
      panStarted = dragged = true;
      anchor(local(from), local(to), view.range);
    }
    if (down) fingers.set(id, { from: to, to });
  }
  const controls: GlobeHandle = {
    getEarthView: () => ({ ...view }),
    getView: () => ({ lat: view.lat, lng: view.lng, zoom: clamp(homeRange / view.range, .75, 3.7) }),
    zoom: direction => zoom(direction * .58),
    holdZoom,
    reset: () => fly(homeView()),
    rotate(direction) {
      stop();
      if (detail?.depth) { detail.drag(direction * 80, 0); return; }
      if (view.range < 90000) view.bearing = wrap(view.bearing + direction * 24);
      else view.lng += direction * Math.min(25, view.range / 275000);
      update(true);
    },
    adjustLandmark(action) {
      if (!detail?.depth) return;
      stop();
      detail.adjust(action);
    },
    exitDetail: () => { detail?.exit(); stop(); },
    toggleTilt() { detail?.exit(); stop(); view.flat = !view.flat; update(true); },
    showRegion(name) {
      const { lat, lng, zoom } = globeRegionView(name);
      fly({ ...homeView(), lat, lng, range: homeRange / zoom });
    },
    focus(city) { fly(cityScenes.find(scene => scene.id === city.id)!.arrival); },
    flyTo(id) { fly(destinationView(id)); },
    closeUp: fly,
    exploreLandmark({ lat, lng }) {
      fly({ lat, lng, bearing: 0, range: minRange({ lat, lng }), flat: false }, true);
    },
    stop,
    wasDragged: () => dragged,
  };
  return controls;
}
