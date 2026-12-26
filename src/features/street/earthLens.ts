import { clamp, minRange, type EarthView, type Point } from '../../lib/earthView.ts';
import type { EarthPerformanceProfile } from '../../lib/earthPerformance';
import type { DetailLens, Engine } from '../../components/earthCamera';
import type { Pose } from './passageRenderer';
import { hasOrbit, siteAt, sites, metresApart, tower, type Site } from './splatSites.ts';

export type SplatReadout = { site: Site; state: 'loading' | 'ready' | 'error'; offset: number };

export function earthLens(C: Engine, scene: import('cesium').Scene, host: HTMLElement,
  profile: EarthPerformanceProfile, signal: AbortSignal, change: (info?: SplatReadout) => void,
  centre: (view: EarthView, pointer: boolean) => void) {
  let active: Site | undefined;
  let controller: AbortController | undefined;
  let render: (() => void) | undefined;
  let timeout: number | undefined;
  let depth = 0;
  const pose: Pose = { progress: 0, zoom: 1, yaw: 0, pitch: 0 };
  const markers = new Map<Site, { node: HTMLButtonElement; xyz: import('cesium').Cartesian3 }>();
  const xy = new C.Cartesian2();
  let location: EarthView | undefined;
  let dirty = false;
  function removeMarkers() {
    markers.forEach(marker => marker.node.remove());
    markers.clear();
  }
  function hideMarkers() {
    // A marker may still own a captured finger. Keep it connected across
    // the zoom boundary until the pointer is released.
    markers.forEach(marker => { marker.node.hidden = true; });
  }
  function position() {
    if (!dirty) return;
    dirty = false;
    if (active) return;
    if (!location || location.range > 24500) {
      if (markers.size) removeMarkers();
      return;
    }
    const view = location;
    const closest = siteAt(view);
    const near = view.range <= minRange(view) * 1.85;
    const width = scene.canvas.clientWidth, height = scene.canvas.clientHeight;
    const occupied: number[] = [];
    for (const site of sites) {
      const d = metresApart(site, view);
      const existing = markers.get(site);
      if (d > Math.min(view.range * 1.45, 24000)) {
        if (existing) { existing.node.remove(); markers.delete(site); }
        continue;
      }
      const xyz = existing?.xyz ?? C.Cartesian3.fromDegrees(site.lng, site.lat);
      const p = C.SceneTransforms.worldToWindowCoordinates(scene, xyz, xy);
      if (!p || p.x < 0 || p.y < 0 || p.x > width || p.y > height ||
        occupied.some((x, i) => !(i % 2) && Math.abs(p.x - x) < 44 && Math.abs(p.y - occupied[i+1]) < 44)) {
        if (existing) existing.node.hidden = true;
        continue;
      }
      occupied.push(p.x, p.y);
      const node = existing?.node ?? document.createElement('button');
      if (!existing) {
        node.className = 'splat-target';
        node.type = 'button';
        node.dataset.place = site.name;
        node.setAttribute('aria-label', 'Frame ' + site.name + ' on the globe');
        node.onclick = event => {
          if (!location || active) return;
          centre({ lat: site.lat, lng: site.lng, bearing: location.bearing, flat: false,
            range: minRange(site) * 1.08 }, event.detail > 0);
        };
        host.append(node);
        markers.set(site, { node, xyz });
      }
      node.hidden = false;
      node.style.transform = 'translate3d(' + Math.round(p.x) + 'px,' + Math.round(p.y) + 'px,0)';
      const label = closest === site && near ?
        'Zoom in · ' + site.name + (site.id === 'shibuya' ? ' · 2014' : '') : '';
      if (label !== node.dataset.label) node.dataset.label = label;
    }
  }
  const unsubscribe = scene.postRender.addEventListener(position);
  function clear() {
    clearTimeout(timeout);
    controller?.abort();
    controller = undefined;
    render = undefined;
    depth = 0;
    active = undefined;
    delete host.dataset.splat;
    delete host.dataset.splatDepth;
    delete host.dataset.splatState;
  }
  function exit() {
    if (!active) return;
    clear();
    dirty = true;
    scene.requestRender();
    change();
  }
  signal.addEventListener('abort', () => { unsubscribe(); removeMarkers(); clear(); }, { once: true });

  function enter(site: Site, focus: Point) {
    clear();
    hideMarkers();
    active = site;
    const offset = Math.round(metresApart(focus, site));
    pose.yaw = site.id === 'lower-manhattan' ? -.36 : 0;
    pose.pitch = site.id === 'artillery' ? -.06 : 0;
    const current = new AbortController();
    controller = current;
    host.dataset.splat = site.id;
    const status = (state: SplatReadout['state']) => {
      host.dataset.splatState = state;
      change({ site, state, offset });
    };
    status('loading');
    function failed() {
      if (current.signal.aborted) return;
      clearTimeout(timeout);
      current.abort();
      render = undefined;
      depth = 0;
      host.dataset.splatDepth = '0';
      status('error');
    }
    timeout = window.setTimeout(failed, 30000);
    const small = profile.efficient || profile.fixedBuffer || (hasOrbit(site) && profile.settings.tier !== 'high') ||
      Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
    void import('./inlineSplat').then(module =>
      module.inlineSplat(host, site.id, small, current.signal, pose, failed, scene.postUpdate)
    ).then(request => {
      if (current.signal.aborted || !request) return;
      clearTimeout(timeout);
      render = request;
      status('ready');
    }).catch(failed);
  }

  const controls: DetailLens = {
    get depth() { return depth; },
    zoom(value, focus) {
      const next = clamp(value, 0, 2.4);
      if (next === depth) return;
      if (!depth) {
        const site = siteAt(focus);
        if (!site) return;
        enter(site, focus);
      }
      depth = next;
      host.dataset.splatDepth = depth.toFixed(4);
      const walk = active?.id === 'artillery';
      pose.progress = Math.min(1, depth / (walk ? 1.95 : 2.4));
      pose.zoom = walk ? 1 + Math.max(0, depth - 1.95) : 1.025 + .43 * pose.progress;
      render?.();
    },
    drag(dx, dy) {
      const { yaw, pitch } = pose;
      if (active && hasOrbit(active)) {
        // Travel along the tower, or tilt over the photographed crossing.
        pose.yaw += dx * Math.PI / Math.max(host.clientWidth, 1);
        const change = dy / Math.max(host.clientHeight, 1);
        pose.pitch = active === tower ? clamp(pose.pitch + change * 2.4, -1, 1) :
          clamp(pose.pitch + change * 1.3, -.18, .29);
      } else {
        const walk = active?.id === 'artillery';
        const gain = (walk ? 1.28 : 2.45) / Math.max(host.clientWidth, host.clientHeight, 1);
        pose.yaw = clamp(yaw + dx * gain, walk ? -.44 : -1, walk ? .44 : 1);
        pose.pitch = clamp(pitch + dy * gain, walk ? -.41 : -1, walk ? .33 : 1);
      }
      if (pose.yaw !== yaw || pose.pitch !== pitch) render?.();
    },
    exit,
  };
  return {
    controls,
    moved(view: EarthView) {
      if (active && !depth) exit();
      if (view.range > 24500 && !markers.size) { location = undefined; return; }
      location = view;
      dirty = true;
    },
  };
}
