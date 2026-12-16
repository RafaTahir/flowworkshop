import type { CesiumWidget, PerspectiveFrustum } from 'cesium';
import type { GlobeHandle } from './GlobeScene';
import { globeRegionView } from '../lib/seaFocus.ts';
import { cityScenes, clamp, destinationView, ease, homeRange, homeView, minRange, tilt, wrap, type EarthView, type Point } from '../lib/earthView.ts';

export type Engine = typeof import('cesium');
type Pixel = { x: number; y: number };
type Contact = { from: Pixel; to: Pixel };
type Pinch = { last: number; pendingScale: number; turn: number; surface?: Point };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const logMix = (a: number, b: number, t: number) => a * Math.pow(b / a, t);
export function earthCamera(C: Engine, widget: CesiumWidget, host: HTMLElement, view: EarthView,
  changed: (view: EarthView, manual: boolean) => void, signal: AbortSignal,
  onFlight?: (destination: EarthView | undefined) => void) {
  const { scene } = widget;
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
  let frame: number | undefined;
  let gesturePending = false;
  let pinch: Pinch | undefined;
  let panStarted = false;
  let orbit = false;
  let flying = false;
  let targetRange = view.range;
  let cursor: Pixel | undefined;
  let lastZoom = 0;
  let zooming = false;
  let holding = false;
  let dragged = false;
  function stop() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    if (gesturePending) for (const finger of fingers.values()) finger.from = finger.to;
    gesturePending = false;
    pinch = undefined;
    zooming = false;
    holding = false;
    targetRange = view.range;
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
    changed(view, manual);
  }
  function resize() {
    widget.resize();
    if (pinch) pinch.surface = undefined;
    center = { x: host.clientWidth / 2, y: host.clientHeight / 2 };
    const ratio = Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight);
    const frustum = camera.frustum as PerspectiveFrustum;
    // Keep the skyline below the header on portrait screens, and the whole
    // globe between the controls even on short landscape displays.
    const scale = host.clientHeight < 540 ? .51 : .398;
    frustum.fov = 2 * Math.atan(scale * Math.max(ratio, 1 / ratio));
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
    // The look-at target is already exact. Ray intersections at planetary
    // distance otherwise introduce tiny errors on every held-button frame.
    const centered = before.x === after.x && before.y === after.y &&
      before.x === center.x && before.y === center.y;
    const point = centered ? undefined : surface ?? pick(before);
    const old = view.range;
    view.range = clamp(range, minRange(range < old && point ? point : view), 26000000);
    view.bearing = wrap(view.bearing + bearingDelta);
    let posed = false;
    if (point) {
      // Subpixel tolerance scales with altitude. Avoid a duplicate Cesium
      // transform when the last ray already landed at the intended point.
      const tolerance = Math.max(1e-8, view.range * 1e-11);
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
    if (!centered) {
      const limit = minRange(view);
      if (limit > view.range) { view.range = limit; posed = false; }
    }
    if (view.range > 80000 && old <= 80000) view.flat = false;
    update(true, posed);
    // Keep the original pinch point for the next frame. Re-pick after a
    // coverage limit or a missed ray shifts the point beneath the fingers.
    return posed ? point : undefined;
  }
  function zoomFrame(time: number) {
    const elapsed = clamp(time - lastZoom, 4, 36);
    lastZoom = time;
    const gap = Math.log(targetRange / view.range);
    // Cap travel per frame so a decoder stall cannot skip a whole district.
    const limit = Math.min(.3, elapsed * .016);
    const travel = clamp(gap * (1 - Math.exp(-elapsed / 68)), -limit, limit);
    const done = motion.matches || Math.abs(gap - travel) < .002;
    const original = view.range;
    const at = cursor ?? center;
    anchor(at, at, done ? targetRange : original * Math.exp(travel));
    if (done || Math.abs(view.range - original) < .001) stop();
    else frame = requestAnimationFrame(zoomFrame);
  }
  function zoom(amount: number, at?: Pixel) {
    if (!amount) return;
    if (!zooming) {
      stop();
      zooming = true;
      lastZoom = performance.now() - 8;
    }
    // Discard outstanding travel on reversal. Trackpads can deliver many
    // wheel events per refresh, all of which contribute to one camera pose.
    if ((targetRange - view.range) * amount > 0) targetRange = view.range;
    cursor = at;
    targetRange = clamp(targetRange * Math.exp(-amount), 320, 26000000);
    if (motion.matches && !at) zoomFrame(performance.now());
    else if (frame === undefined) frame = requestAnimationFrame(zoomFrame);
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
        const original = view.range;
        anchor(center, center, original * Math.exp(-direction * elapsed * .00315));
        if (original === view.range) { stop(); return; }
      }
      frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
  }
  function fly(to: EarthView) {
    stop();
    flying = true;
    onFlight?.(to);
    const from = { ...view };
    const start = performance.now();
    let last = start;
    let elapsed = 0;
    const delta = wrap(to.lng - from.lng);
    const span = Math.hypot(delta * Math.cos(to.lat * Math.PI / 180), to.lat - from.lat);
    const peak = Math.max(from.range, to.range, Math.min(homeRange, span * 180000));
    const ascend = Math.log(peak / from.range);
    const descend = Math.log(peak / to.range);
    const split = ascend / (ascend + descend || 1);
    const duration = clamp(900 + (ascend + descend) * 310, 1000, 4300);
    function step(time: number) {
      // Smooth a missed frame and recover gradually. Cap the accumulated
      // delay so slow graphics and a hidden tab cannot prolong a flight.
      const wall = time - start;
      const deltaTime = clamp(time - last, 0, 80);
      const lag = Math.max(0, wall - elapsed - deltaTime);
      elapsed = Math.max(wall - 1100, elapsed + deltaTime + Math.min(deltaTime * .35, lag * .08));
      last = time;
      if (motion.matches || elapsed >= duration) {
        view = { ...to };
        update();
        stop();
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
      frame = requestAnimationFrame(step);
    }
    step(last);
  }
  function position(e: MouseEvent) { return { x: e.clientX, y: e.clientY }; }
  host.addEventListener('wheel', e => {
    e.preventDefault();
    const pixels = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? host.clientHeight : 1);
    const rect = host.getBoundingClientRect();
    zoom(clamp(-pixels * (e.ctrlKey ? .013 : .0038), -1.35, 1.35),
      { x: e.clientX - rect.left, y: e.clientY - rect.top });
  }, { passive: false, signal });
  function queueGesture() {
    if (gesturePending) return;
    if (zooming || holding || flying) stop();
    gesturePending = true;
    frame = requestAnimationFrame(applyGesture);
  }
  function applyGesture(time: number, final = false) {
    frame = undefined;
    gesturePending = false;
    const [a, b] = fingers.values();
    const { left, top } = host.getBoundingClientRect();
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
        pinch.surface = anchor(before, after, view.range * Math.exp(pinch.pendingScale - scale), twist, pinch.surface);
      }
      if (pinch.pendingScale) queueGesture();
      b.from = b.to;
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
    if (frame !== undefined) cancelAnimationFrame(frame);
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
  const controls: GlobeHandle = {
    getEarthView: () => ({ ...view }),
    getView: () => ({ lat: view.lat, lng: view.lng, zoom: clamp(homeRange / view.range, .75, 3.7) }),
    zoom: direction => zoom(direction * .58),
    holdZoom,
    reset: () => fly(homeView()),
    rotate(direction) {
      stop();
      if (view.range < 90000) view.bearing = wrap(view.bearing + direction * 24);
      else view.lng += direction * Math.min(25, view.range / 275000);
      update(true);
    },
    toggleTilt() { stop(); view.flat = !view.flat; update(true); },
    showRegion(name) {
      const { lat, lng, zoom } = globeRegionView(name);
      fly({ ...homeView(), lat, lng, range: homeRange / zoom });
    },
    focus(city) { fly(cityScenes.find(scene => scene.id === city.id)!.arrival); },
    flyTo(id) { fly(destinationView(id)); },
    closeUp: fly,
    stop,
    wasDragged: () => dragged,
  };
  return controls;
}
