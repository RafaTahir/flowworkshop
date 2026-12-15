import type { CesiumWidget, PerspectiveFrustum } from 'cesium';
import type { GlobeHandle } from './GlobeScene';
import { globeRegionView } from '../lib/seaFocus';
import { cityScenes, clamp, destinationView, ease, homeRange, homeView, minRange, tilt, wrap, type EarthView, type Point } from '../lib/earthView';

export type Engine = typeof import('cesium');
type Pixel = { x: number; y: number };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const logMix = (a: number, b: number, t: number) => a * Math.pow(b / a, t);
export function earthCamera(C: Engine, widget: CesiumWidget, host: HTMLElement, view: EarthView,
  changed: (view: EarthView, manual: boolean) => void, signal: AbortSignal) {
  const { scene } = widget;
  const { camera } = scene;
  const { toRadians, toDegrees } = C.Math;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const fingers = new Map<number, Pixel>();
  let frame = 0;
  let targetRange = view.range;
  let zooming = false;
  let dragged = false;
  function stop() {
    cancelAnimationFrame(frame);
    zooming = false;
    targetRange = view.range;
  }
  function setPose() {
    view.lat = clamp(view.lat, -89.9, 89.9);
    view.lng = wrap(view.lng);
    camera.lookAt(C.Cartesian3.fromDegrees(view.lng, view.lat),
      new C.HeadingPitchRange(toRadians(view.bearing), toRadians(tilt(view) - 90), view.range));
    camera.lookAtTransform(C.Matrix4.IDENTITY);
  }
  function update(manual = false) {
    setPose();
    scene.requestRender();
    changed(view, manual);
  }
  function resize() {
    widget.resize();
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
    const world = camera.pickEllipsoid(new C.Cartesian2(pixel.x, pixel.y));
    if (!world) return;
    const point = C.Cartographic.fromCartesian(world);
    return { lng: toDegrees(point.longitude), lat: toDegrees(point.latitude) };
  }
  // Solve again after changing pitch, distance or heading. Keeping the surface
  // under the gesture fixed also works when crossing the antimeridian.
  function anchor(before: Pixel, after: Pixel, range: number, bearingDelta = 0) {
    // The look-at target is already exact. Ray intersections at planetary
    // distance otherwise introduce tiny errors on every held-button frame.
    const centered = before.x === after.x && before.y === after.y &&
      before.x === host.clientWidth / 2 && before.y === host.clientHeight / 2;
    const point = centered ? undefined : pick(before);
    const old = view.range;
    view.range = clamp(range, minRange(point ?? view), 26000000);
    view.bearing = wrap(view.bearing + bearingDelta);
    if (point) {
      for (let i = 0; i < 8; ++i) {
        setPose();
        const now = pick(after);
        if (!now) break;
        const dy = point.lat - now.lat;
        const dx = wrap(point.lng - now.lng);
        view.lat += dy;
        view.lng += dx;
        if (Math.abs(dx) + Math.abs(dy) < 1e-8) break;
      }
    } else if (old === view.range) {
      view.lng += (before.x - after.x) * .18;
      view.lat += (after.y - before.y) * .18;
    }
    view.range = Math.max(minRange(view), view.range);
    if (view.range > 80000 && old <= 80000) view.flat = false;
    update(true);
  }
  function zoom(amount: number, at: Pixel = { x: host.clientWidth / 2, y: host.clientHeight / 2 }) {
    if (!zooming) stop();
    cancelAnimationFrame(frame);
    zooming = true;
    targetRange = clamp(targetRange * Math.exp(-amount), 320, 26000000);
    let last = performance.now() - 16;
    function step(time: number) {
      const ratio = motion.matches ? 1 : 1 - Math.exp(-Math.max(8, time - last) / 72);
      last = time;
      const next = logMix(view.range, targetRange, ratio);
      const done = Math.abs(Math.log(next / targetRange)) < .002;
      const original = view.range;
      anchor(at, at, done ? targetRange : next);
      if (done || Math.abs(view.range - original) < .001) stop();
      else frame = requestAnimationFrame(step);
    }
    step(performance.now());
  }
  function fly(to: EarthView) {
    stop();
    const from = { ...view };
    const start = performance.now();
    const delta = wrap(to.lng - from.lng);
    const span = Math.hypot(delta * Math.cos(to.lat * Math.PI / 180), to.lat - from.lat);
    const peak = Math.max(from.range, to.range, Math.min(homeRange, span * 180000));
    const ascend = Math.log(peak / from.range);
    const descend = Math.log(peak / to.range);
    const split = ascend / (ascend + descend || 1);
    const duration = clamp(900 + (ascend + descend) * 310, 1000, 4300);
    function step(time: number) {
      const t = motion.matches ? 1 : clamp((time - start) / duration, 0, 1);
      if (t >= 1) { view = { ...to }; update(); return; }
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
    step(start);
  }
  function position(e: MouseEvent) {
    const rect = host.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }
  host.addEventListener('wheel', e => {
    e.preventDefault();
    const pixels = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? host.clientHeight : 1);
    zoom(clamp(-pixels * (e.ctrlKey ? .013 : .0038), -1.35, 1.35), position(e));
  }, { passive: false, signal });
  host.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.button !== 2) return;
    stop();
    if (!fingers.size) dragged = false;
    fingers.set(e.pointerId, position(e));
    if (fingers.size > 1) dragged = true;
    if (e.target instanceof Element) e.target.setPointerCapture(e.pointerId);
  }, { signal });
  host.addEventListener('pointermove', e => {
    const old = fingers.get(e.pointerId);
    if (!old) return;
    const now = position(e);
    if (!dragged && Math.hypot(now.x - old.x, now.y - old.y) < 4) return;
    dragged = true;
    fingers.set(e.pointerId, now);
    const other = [...fingers.values()].find(p => p !== now);
    if (other) {
      const mid = (p: Pixel) => ({ x: (p.x + other.x) / 2, y: (p.y + other.y) / 2 });
      const span = (p: Pixel) => Math.max(8, Math.hypot(p.x - other.x, p.y - other.y));
      const angle = (p: Pixel) => Math.atan2(p.y - other.y, p.x - other.x);
      anchor(mid(old), mid(now), view.range * span(old) / span(now),
        view.range < 20000 ? -toDegrees(angle(now) - angle(old)) : 0);
    } else if (e.buttons === 2 || e.shiftKey) {
      view.bearing = wrap(view.bearing + (now.x - old.x) * .35);
      update(true);
    } else anchor(old, now, view.range);
  }, { signal });
  const release = (e: PointerEvent) => { fingers.delete(e.pointerId); };
  host.addEventListener('pointerup', release, { signal });
  host.addEventListener('pointercancel', release, { signal });
  host.addEventListener('lostpointercapture', release, { signal });
  host.addEventListener('contextmenu', e => e.preventDefault(), { signal });
  window.addEventListener('blur', () => { fingers.clear(); stop(); }, { signal });
  const controls: GlobeHandle = {
    getEarthView: () => ({ ...view }),
    getView: () => ({ lat: view.lat, lng: view.lng, zoom: clamp(homeRange / view.range, .75, 3.7) }),
    zoom: direction => zoom(direction * .58),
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
    stop,
    wasDragged: () => dragged,
  };
  return controls;
}
