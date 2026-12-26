import type { Cesium3DTileset, CesiumWidget, ImageryLayer } from 'cesium';
import { EARTH_TEXTURES, type EarthLayer } from '../lib/globeProjection';
import { distanceToBounds, localScene, pilotBounds, skyline, type CityScene, type EarthView } from '../lib/earthView';
import type { Engine } from './earthCamera';
import { citySkyline } from './citySkyline';
import { boroughBuildings } from './boroughBuildings';
import { buildingFinish } from './buildingFinish';
import { earthLighting } from './earthLighting';
import type { EarthPerformanceProfile } from '../lib/earthPerformance';
import { earthImagery } from './earthImagery';
import { earthAsset, hemisphere, worldUrl } from '../lib/earthAssets';

export function earthLayers(C: Engine, widget: CesiumWidget, profile: EarthPerformanceProfile, signal: AbortSignal,
  onError: (mode: EarthLayer | null) => void, onDetailError: (status: boolean) => void) {
  const { scene } = widget;
  const { imageryLayers, primitives } = scene;
  const lighting = earthLighting(C, signal);
  const rasters = earthImagery(profile, signal, C.DiscardEmptyTileImagePolicy.EMPTY_IMAGE, () => scene.requestRender());
  const finishes = new Map<CityScene, ReturnType<typeof buildingFinish>>();
  let moving = false;
  let covered = false;
  function motion(next: boolean) {
    if (moving === next) return;
    moving = next;
    for (const item of finishes.values()) item.motion(moving);
  }
  function cover(next: boolean) {
    if (covered === next) return;
    covered = next;
    for (const item of finishes.values()) item.cover(covered);
  }
  function finish(city: CityScene) {
    let entry = finishes.get(city);
    if (!entry) {
      entry = buildingFinish(C, city.id, () => scene.requestRender(), profile.efficient);
      if (moving) entry.motion(true);
      if (covered) entry.cover(true);
      finishes.set(city, entry);
    }
    return entry;
  }
  const updateBoroughs = boroughBuildings(C, widget, profile, signal, onDetailError, lighting, () => {
    const borough = finish(skyline);
    void borough.detail();
    return borough.shader;
  });
  signal.addEventListener('abort', () => {
    for (const entry of finishes.values()) entry.destroy();
    finishes.clear();
  }, { once: true });
  let base: ImageryLayer | undefined;
  let night: ImageryLayer | undefined;
  const groups = new Map<CityScene, Set<Cesium3DTileset>>();
  const landings = new Map<CityScene, ReturnType<typeof citySkyline>>();
  let active: CityScene | undefined;
  const painted = scene.postRender.addEventListener(() => {
    if (active && landings.get(active)?.ready() && scene.canvas.dataset.modelCity !== active.id)
      scene.canvas.dataset.modelCity = active.id;
  });
  signal.addEventListener('abort', () => {
    painted();
    for (const landing of landings.values()) landing.destroy();
    landings.clear();
  }, { once: true });
  let destination: CityScene | undefined;
  let previous: EarthView | undefined;

  let textured = false;
  let generation = 0;
  function daylight() {
    let surface: Promise<(HTMLImageElement | HTMLCanvasElement)[]> | undefined;
    function load(path: string) {
      return new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        const timeout = window.setTimeout(cancel, 6500);
        function cleanup() {
          clearTimeout(timeout);
          signal.removeEventListener('abort', cancel);
        }
        function cancel() {
          cleanup();
          // A shared document preload can hold decode() open even after
          // detaching the image. Unblock the fallback independently.
          image.removeAttribute('src');
          reject(new Error('Earth tile unavailable'));
        }
        signal.addEventListener('abort', cancel, { once: true });
        image.src = path;
        image.decode().then(() => { cleanup(); resolve(image); }, cancel);
      });
    }
    async function root(x: number) {
      try {
        // Reuse the document's image preloads without an extra XHR.
        return await load(hemisphere(x));
      } catch {
        // Reconstruct just this hemisphere from its four children. Keep the
        // same tiled provider so street imagery still works after a failure.
        const canvas = document.createElement('canvas');
        if (signal.aborted) return canvas;
        canvas.width = canvas.height = 1024;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#163b50';
        ctx.fillRect(0, 0, 1024, 1024);
        await Promise.all([0, 1, 2, 3].map(async i => {
          const dx = i % 2, dy = i >> 1;
          const path = '/earth/regional/world/1/' + (x * 2 + dx) + '/' + dy + '.webp';
          try { ctx.drawImage(await load(earthAsset(path)), dx * 512, dy * 512, 512, 512); }
          catch { if (!signal.aborted && base?.imageryProvider === provider) onError('day'); }
        }));
        return canvas;
      }
    }
    async function start() {
      // Cesium can ask for the two root tiles on different frames. A cached
      // hemisphere can finish before the second request even starts. Release
      // both to the renderer together, including any reconstructed image.
      const pair = await Promise.all([root(0), root(1)]);
      if (!signal.aborted && base?.imageryProvider === provider) {
        textured = true;
        scene.requestRender();
      }
      return pair;
    }
    class Daylight extends C.UrlTemplateImageryProvider {
      requestImage(x: number, y: number, z: number, request?: import('cesium').Request) {
        if (z > 4) return rasters.request({ x, y, z });
        if (z) return super.requestImage(x, y, z, request);
        surface ??= start();
        return surface.then(pair => pair[x]);
      }
    }
    const provider = new Daylight({
      url: worldUrl, tileWidth: 512, tileHeight: 512, maximumLevel: profile.efficient ? 15 : 17,
      tileDiscardPolicy: new C.DiscardEmptyTileImagePolicy(),
      tilingScheme: new C.GeographicTilingScheme(), enablePickFeatures: false, hasAlphaChannel: false,
    });
    provider.errorEvent.addEventListener((error: import('cesium').TileProviderError) => {
      error.retry = error.timesRetried === 0;
    });
    return provider;
  }
  async function setLayer(next: EarthLayer, recovery = false) {
    const id = ++generation;
    onError(null);
    try {
      if (!base || recovery) {
        const image = daylight();
        const old = base;
        base = imageryLayers.addImageryProvider(image, 0);
        if (old) imageryLayers.remove(old);
      }
      if (next === 'night' && !night) {
        const image = await C.SingleTileImageryProvider.fromUrl(EARTH_TEXTURES.night);
        if (signal.aborted || id !== generation) return;
        night = imageryLayers.addImageryProvider(image);
        night.show = !previous || previous.range > 1200000;
      } else if (next === 'day' && night) {
        imageryLayers.remove(night);
        night = undefined;
      }
      scene.requestRender();
    } catch {
      if (!signal.aborted && id === generation) {
        textured = true;
        onError(next);
        scene.requestRender();
      }
    }
  }
  function configure(mesh: Cesium3DTileset, city: CityScene, range: number) {
    // The skyline has its own request. Only bridge geometry needs earlier
    // refinement. Leave street blocks at their regular error budget.
    const approaching = city === destination && range > 27000 && mesh.resource.url.includes('/bridges/');
    mesh.cullRequestsWhileMoving = city !== destination;
    mesh.maximumScreenSpaceError = approaching ? (range > 100000 ? 2 : 9) : profile.meshError;
  }
  async function loadMesh(path: string, city: CityScene, group: Set<Cesium3DTileset>) {
    const current = () => !signal.aborted && groups.get(city) === group;
    try {
      const compact = profile.efficient && city === skyline;
      const modelPath = compact ? path.replace('/tileset.json', '/compact/tileset.json') : path;
      const bridges = path.includes('/bridges/');
      const material = !compact && bridges ? undefined : finish(city);
      let source = earthAsset(modelPath);
      if (!bridges && material) {
        const landing = citySkyline(C, widget, modelPath, lighting, material.shader, profile.settings.blockReach,
          () => { if (current()) onDetailError(true); });
        landings.set(city, landing);
        landing.show(active === city);
        const blocks = await landing.blocks();
        if (!blocks || !current()) return;
        source = blocks;
      }
      const mesh = await C.Cesium3DTileset.fromUrl(source, {
        ...lighting,
        maximumScreenSpaceError: profile.meshError, ...profile.meshBudget(1 / groups.size / city.models.length),
        cullRequestsWhileMoving: true, preloadWhenHidden: false, dynamicScreenSpaceError: true,
      });
      if (!current()) { mesh.destroy(); return; }
      if (material) mesh.customShader = material.shader;
      configure(mesh, city, previous?.range ?? Infinity);
      mesh.tileFailed.addEventListener(() => { if (current()) onDetailError(true); });
      mesh.tileVisible.addEventListener(() => {
        if (active === city && scene.canvas.dataset.modelCity !== city.id)
          scene.canvas.dataset.modelCity = city.id;
      });
      mesh.initialTilesLoaded.addEventListener(() => scene.requestRender());
      group.add(primitives.add(mesh));
      tune();
      scene.requestRender();
    } catch {
      if (current()) onDetailError(true);
    }
  }
  function tune() {
    for (const [city, group] of groups) {
      for (const mesh of group) {
        const share = city === skyline ? (mesh.resource.url.includes('/bridges/') ? .1 : .9) : 1;
        Object.assign(mesh, profile.meshBudget(share / groups.size));
        configure(mesh, city, previous?.range ?? Infinity);
      }
    }
  }
  function syncMeshes() {
    for (const [city, group] of groups) {
      if (city === active || city === destination) continue;
      groups.delete(city);
      landings.get(city)?.destroy();
      landings.delete(city);
      for (const mesh of group) primitives.remove(mesh);
      // NYC's borough worker shares its material with the downtown tiles.
      if (city !== skyline) {
        finishes.get(city)?.destroy();
        finishes.delete(city);
      }
    }
    for (const [city, landing] of landings) landing.show(city === active);
    for (const city of [active, destination]) {
      if (!city || groups.has(city)) continue;
      const group = new Set<Cesium3DTileset>();
      groups.set(city, group);
      for (const path of city.models) void loadMesh(path, city, group);
    }
    tune();
  }
  function releaseNewYork() {
    if (active === skyline || destination === skyline || updateBoroughs.local()) return;
    const entry = finishes.get(skyline);
    if (entry) { entry.destroy(); finishes.delete(skyline); }
  }
  function prepare(target?: EarthView) {
    if (signal.aborted) return;
    rasters.prepare(target);
    updateBoroughs.prepare(target);
    destination = undefined;
    if (target && target.range < 19000) {
      const { scene: city, distance } = localScene(target);
      if (city === skyline ? distanceToBounds(target, pilotBounds) < 1500 : distance < 6500) destination = city;
    }
    syncMeshes();
    releaseNewYork();
  }
  function update(view: EarthView) {
    if (!previous && view.range < 19000) {
      rasters.prepare(view);
      rasters.prepare();
    }
    previous = { ...view };
    rasters.update(previous);
    if (night) night.show = view.range > 1200000;
    updateBoroughs(view);
    let next: CityScene | undefined;
    if (view.range < 27000) {
      const { scene: city, distance } = localScene(view);
      const d = city === skyline ? distanceToBounds(view, pilotBounds) : distance;
      const keep = active === city;
      const reach = city === skyline ? Math.min(keep ? 2200 : 1500, view.range * 1.3 + 500) : keep ? 9500 : 6500;
      if (view.range < (keep ? 27000 : 19000) && d < reach) next = city;
    }
    if (next !== active) {
      delete scene.canvas.dataset.modelCity;
      if (next !== destination) onDetailError(false);
      active = next;
      syncMeshes();
    }
    releaseNewYork();
    if (active && view.range < 8200) void finishes.get(active)?.detail();
    if (destination) for (const mesh of groups.get(destination) ?? []) configure(mesh, destination, view.range);
  }
  return { update, prepare, motion, cover, tune, setLayer, hasBase: () => textured, retry(next: EarthLayer) { void setLayer(next, next === 'day'); } };
}
