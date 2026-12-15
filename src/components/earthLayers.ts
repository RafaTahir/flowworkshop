import type { Cesium3DTileset, CesiumWidget, ImageryLayer } from 'cesium';
import { EARTH_TEXTURES, type EarthLayer } from '../lib/globeProjection';
import { distanceToPilot, skyline, type EarthView } from '../lib/earthView';
import type { Engine } from './earthCamera';

interface Layer {
  id: string; tileSize: number; geographic: boolean; bounds: [number,number,number,number];
  url: string; min: number; max: number;
}
export function earthLayers(C: Engine, widget: CesiumWidget, mobile: boolean, signal: AbortSignal,
  onError: (mode: EarthLayer | null) => void, onDetailError: (status: boolean) => void) {
  const { scene } = widget;
  const { imageryLayers, primitives } = scene;
  const layers: { layer: ImageryLayer; spec: Layer }[] = [];
  let base: ImageryLayer | undefined;
  const meshes = new Set<Cesium3DTileset>();
  let buildingRequest = false;
  let failed = false;
  let epoch = 0;
  let previous: EarthView | undefined;
  let mode: EarthLayer = 'day';
  let generation = 0;
  async function setLayer(next: EarthLayer) {
    mode = next;
    const id = ++generation;
    onError(null);
    try {
      const image = await C.SingleTileImageryProvider.fromUrl(EARTH_TEXTURES[next]);
      if (signal.aborted || id !== generation) return;
      const old = base;
      base = imageryLayers.addImageryProvider(image, 0);
      if (old) imageryLayers.remove(old);
      if (previous) update(previous);
      scene.requestRender();
    } catch {
      if (!signal.aborted && id === generation) onError(next);
    }
  }
  async function loadManifest(path: string) {
    try {
      const response = await fetch(path + '/layers.json', { signal });
      if (!response.ok) return [];
      return await response.json() as Layer[];
    } catch { return []; }
  }
  function add(spec: Layer) {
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
    imageryLayers.add(layer);
    layers.push({ spec, layer });
  }
  void Promise.all([loadManifest('/earth/regional'), loadManifest('/earth/nyc/aerial')]).then(groups => {
    if (signal.aborted) return;
    groups.flat().forEach(add);
    if (previous) update(previous);
  });
  async function loadMesh(path: string, request: number) {
    try {
      const mesh = await C.Cesium3DTileset.fromUrl(path, {
        maximumScreenSpaceError: mobile ? 20 : 12, cacheBytes: (mobile ? 38 : 110) * 1024 ** 2,
        maximumCacheOverflowBytes: (mobile ? 18 : 48) * 1024 ** 2,
        cullRequestsWhileMoving: true, preloadWhenHidden: false, dynamicScreenSpaceError: true,
      });
      if (signal.aborted || request !== epoch) { mesh.destroy(); return; }
      mesh.tileFailed.addEventListener(() => { if (!signal.aborted) onDetailError(true); });
      mesh.initialTilesLoaded.addEventListener(() => scene.requestRender());
      meshes.add(primitives.add(mesh));
      scene.requestRender();
    } catch {
      if (!signal.aborted && request === epoch) { failed = true; onDetailError(true); }
    }
  }
  function update(view: EarthView) {
    previous = { ...view };
    const d = distanceToPilot(view);
    for (const { spec, layer } of layers) {
      const range = spec.min < 5 ? Infinity : spec.min < 8 ? 7000000 : spec.min < 11 ? 1400000 :
        spec.min < 13 ? 290000 : 65000;
      // Night lights cover the planet. Closer views use real colour photography.
      const visible = view.range < range && (mode === 'day' || view.range < 1200000) &&
        (spec.min === 0 || d < range);
      if (layer.show !== visible) layer.show = visible;
    }
    if (view.range < 19000 && d < 8000 && !buildingRequest) {
      buildingRequest = true;
      ++epoch;
      for (const path of skyline.models!) void loadMesh(path, epoch);
    } else if ((view.range > 30000 || d > 15000) && (buildingRequest || failed)) {
      ++epoch;
      for (const mesh of meshes) primitives.remove(mesh);
      meshes.clear();
      buildingRequest = failed = false;
      onDetailError(false);
    }
  }
  return { update, setLayer, retry() { void setLayer(mode); } };
}
