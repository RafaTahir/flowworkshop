import type { Cesium3DTileset, CesiumWidget, ImageryLayer } from 'cesium';
import { EARTH_TEXTURES, type EarthLayer } from '../lib/globeProjection';
import { distanceToBounds, localScene, pilotBounds, skyline, type CityScene, type EarthView } from '../lib/earthView';
import type { Engine } from './earthCamera';
import { boroughBuildings } from './boroughBuildings';
import { buildingFinish } from './buildingFinish';

type Bounds = [number, number, number, number];
interface TileSpec {
  id: string; tileSize: number; geographic: boolean; bounds: Bounds;
  url: string; min: number; max: number;
}
const tierRanges = { approach: 2400000, metro: 480000, core: 78000, streets: 15000 };
interface Photo {
  city: string; url: string; bounds: Bounds; tier: keyof typeof tierRanges;
}
interface LoadedPhoto {
  controller: AbortController;
  layer?: ImageryLayer;
  url?: string;
}

async function manifest<T extends {url: string}>(path: string, signal: AbortSignal): Promise<T[]> {
  try {
    const response = await fetch('/earth/' + path + '/layers.json', { signal });
    if (!response.ok) return [];
    const values = await response.json();
    return Array.isArray(values) ? values.filter(row => row?.url?.startsWith('/earth/' + path + '/')) : [];
  } catch { return []; }
}

// Each level is independently cancellable. The regional view remains visible
// beneath a finer photo, including while the new image is decoding.
function cityPhotos(C: Engine, widget: CesiumWidget, signal: AbortSignal) {
  const { scene } = widget;
  const { imageryLayers } = scene;
  const slots = new Map<Photo, LoadedPhoto>();
  let catalog: Photo[] = [];
  let last: EarthView | undefined;
  let day = true;
  function release(spec: Photo, item: LoadedPhoto) {
    item.controller.abort();
    if (item.layer) imageryLayers.remove(item.layer);
    if (item.url) URL.revokeObjectURL(item.url);
    slots.delete(spec);
  }
  async function show(spec: Photo) {
    const item: LoadedPhoto = { controller: new AbortController() };
    slots.set(spec, item);
    const token = item.controller.signal;
    try {
      const response = await fetch(spec.url, { signal: token });
      if (!response.ok) throw new Error('Local image not found');
      const blob = await response.blob();
      if (token.aborted) return;
      item.url = URL.createObjectURL(blob);
      const rectangle = C.Rectangle.fromDegrees(...spec.bounds);
      const provider = await C.SingleTileImageryProvider.fromUrl(item.url, { rectangle });
      if (token.aborted) return;
      // Downloads can complete in any order, especially after a reduced-motion flight.
      let index = imageryLayers.length;
      for (const [other, active] of slots) {
        if (active.layer && tierRanges[other.tier] < tierRanges[spec.tier]) {
          index = Math.min(index, imageryLayers.indexOf(active.layer));
        }
      }
      item.layer = new C.ImageryLayer(provider, { rectangle });
      imageryLayers.add(item.layer, index);
      scene.requestRender();
    } catch {
      // Keep the parent imagery. Avoid repeating a failed request on every frame.
      if (item.url) URL.revokeObjectURL(item.url);
    }
  }
  function update(view: EarthView, daytime: boolean) {
    last = { ...view };
    day = daytime;
    for (const spec of catalog) {
      const item = slots.get(spec);
      const threshold = tierRanges[spec.tier] * (item ? 1.22 : 1);
      const visible = (day || view.range < 1200000) && view.range < threshold &&
        distanceToBounds(view, spec.bounds) <= view.range * 1.25 + 1600;
      if (visible && !item) void show(spec);
      else if (!visible && item) release(spec, item);
    }
  }
  for (const path of ['approaches', 'world-imagery', 'streets']) {
    void manifest<Photo>(path, signal).then(rows => {
      if (signal.aborted) return;
      catalog = catalog.concat(rows);
      if (last) update(last, day);
    });
  }
  signal.addEventListener('abort', () => {
    for (const [spec, item] of slots) release(spec, item);
  });
  return update;
}

export function earthLayers(C: Engine, widget: CesiumWidget, mobile: boolean, signal: AbortSignal,
  onError: (mode: EarthLayer | null) => void, onDetailError: (status: boolean) => void) {
  const { scene } = widget;
  const { imageryLayers, primitives } = scene;
  const layers: { layer: ImageryLayer; spec: TileSpec }[] = [];
  const updatePhotos = cityPhotos(C, widget, signal);
  const finishes = new Map<CityScene, ReturnType<typeof buildingFinish>>();
  let moving = false;
  function motion(next: boolean) {
    if (moving === next) return;
    moving = next;
    for (const item of finishes.values()) item.motion(moving);
  }
  function finish(city: CityScene) {
    let entry = finishes.get(city);
    if (!entry) {
      entry = buildingFinish(C, city.id, () => scene.requestRender());
      if (moving) entry.motion(true);
      finishes.set(city, entry);
    }
    return entry;
  }
  const updateBoroughs = boroughBuildings(C, widget, mobile, signal, onDetailError, () => {
    const borough = finish(skyline);
    void borough.detail();
    return borough.shader;
  });
  signal.addEventListener('abort', () => {
    for (const entry of finishes.values()) entry.destroy();
    finishes.clear();
  }, { once: true });
  let base: ImageryLayer | undefined;
  const groups = new Map<CityScene, Set<Cesium3DTileset>>();
  let active: CityScene | undefined;
  let destination: CityScene | undefined;
  let previous: EarthView | undefined;
  let mode: EarthLayer = 'day';
  let generation = 0;
  async function setLayer(next: EarthLayer) {
    const id = ++generation;
    onError(null);
    try {
      const image = await C.SingleTileImageryProvider.fromUrl(EARTH_TEXTURES[next]);
      if (signal.aborted || id !== generation) return;
      const old = base;
      base = imageryLayers.addImageryProvider(image, 0);
      mode = next;
      if (old) imageryLayers.remove(old);
      if (previous) update(previous);
      scene.requestRender();
    } catch {
      if (!signal.aborted && id === generation) onError(next);
    }
  }
  function add(spec: TileSpec) {
    const rectangle = C.Rectangle.fromDegrees(...spec.bounds);
    const provider = new C.UrlTemplateImageryProvider({
      url: spec.url, rectangle, tileWidth: spec.tileSize, tileHeight: spec.tileSize,
      tilingScheme: spec.geographic ? new C.GeographicTilingScheme() : new C.WebMercatorTilingScheme(),
      minimumLevel: spec.min, maximumLevel: mobile && spec.max > 17 ? 17 : spec.max,
    });
    provider.errorEvent.addEventListener((error: { retry: boolean; timesRetried: number }) => {
      error.retry = error.timesRetried === 0;
    });
    const layer = new C.ImageryLayer(provider, { show: false, rectangle });
    imageryLayers.add(layer, layers.length + (base ? 1 : 0));
    layers.push({ spec, layer });
  }
  void Promise.all(['regional', 'nyc/citywide', 'nyc/aerial'].map(path => manifest<TileSpec>(path, signal))).then(groups => {
    if (signal.aborted) return;
    // Smaller photographic pixels take precedence where the layers overlap.
    const catalog = groups.flat().filter(item => !groups[1].length || item.id !== 'nyc-context');
    catalog.sort((a, b) => (a.geographic ? 0 : a.tileSize * 2 ** a.max) -
      (b.geographic ? 0 : b.tileSize * 2 ** b.max)).forEach(add);
    if (previous) update(previous);
  });
  function configure(mesh: Cesium3DTileset, city: CityScene, range: number) {
    // During an explicit approach let the small skyline tile start decoding
    // before the remaining blocks. The current city stays visible on departure.
    const approaching = city === destination && range > 27000;
    mesh.cullRequestsWhileMoving = city !== destination;
    mesh.maximumScreenSpaceError = approaching ? (range > 100000 ? 1 : 4) : (mobile ? 20 : 12);
  }
  async function loadMesh(path: string, city: CityScene, group: Set<Cesium3DTileset>) {
    const current = () => !signal.aborted && groups.get(city) === group;
    try {
      const material = path.includes('/bridges/') ? undefined : finish(city);
      const mesh = await C.Cesium3DTileset.fromUrl(path, {
        maximumScreenSpaceError: mobile ? 20 : 12, cacheBytes: (mobile ? 38 : 110) * 1024 ** 2,
        maximumCacheOverflowBytes: (mobile ? 18 : 48) * 1024 ** 2,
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
      scene.requestRender();
    } catch {
      if (current()) onDetailError(true);
    }
  }
  function syncMeshes() {
    for (const [city, group] of groups) {
      if (city === active || city === destination) continue;
      groups.delete(city);
      for (const mesh of group) primitives.remove(mesh);
      // NYC's borough worker shares its material with the downtown tiles.
      if (city !== skyline) {
        finishes.get(city)?.destroy();
        finishes.delete(city);
      }
    }
    for (const city of [active, destination]) {
      if (!city || groups.has(city)) continue;
      const group = new Set<Cesium3DTileset>();
      groups.set(city, group);
      for (const path of city.models) void loadMesh(path, city, group);
    }
  }
  function prepare(target?: EarthView) {
    if (signal.aborted) return;
    updateBoroughs.prepare(target);
    destination = undefined;
    if (target && target.range < 19000) {
      const { scene: city, distance } = localScene(target);
      if (city === skyline ? distanceToBounds(target, pilotBounds) < 1500 : distance < 6500) destination = city;
    }
    syncMeshes();
    for (const [city, group] of groups) for (const mesh of group) configure(mesh, city, previous?.range ?? Infinity);
  }
  function update(view: EarthView) {
    previous = { ...view };
    for (const { spec, layer } of layers) {
      const threshold = spec.min < 5 ? Infinity : spec.min < 8 ? 7000000 : spec.min < 11 ? 1400000 :
        spec.min < 12 ? 290000 : 65000;
      const visible = view.range < threshold && (mode === 'day' || view.range < 1200000) &&
        (spec.min === 0 || distanceToBounds(view, spec.bounds) < view.range * 1.3 + 3000);
      if (layer.show !== visible) layer.show = visible;
    }
    updatePhotos(view, mode === 'day');
    updateBoroughs(view);
    let next: CityScene | undefined;
    if (view.range < 27000) {
      const { scene: city, distance } = localScene(view);
      const d = city === skyline ? distanceToBounds(view, pilotBounds) : distance;
      const keep = active === city;
      if (view.range < (keep ? 27000 : 19000) && d < (keep ? 9500 : 6500)) next = city;
    }
    if (next !== active) {
      delete scene.canvas.dataset.modelCity;
      if (next !== destination) onDetailError(false);
      active = next;
      syncMeshes();
    }
    if (active && view.range < 8200) void finishes.get(active)?.detail();
    if (destination) for (const mesh of groups.get(destination) ?? []) configure(mesh, destination, view.range);
  }
  return { update, prepare, motion, setLayer, retry(next: EarthLayer) { void setLayer(next); } };
}
