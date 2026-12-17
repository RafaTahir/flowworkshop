import type { CesiumWidget, CustomShader, Model } from 'cesium';
import type { Engine } from './earthCamera';
import type { earthLighting } from './earthLighting';
import { earthAsset } from '../lib/earthAssets';

type Block = {
  content: { uri: string };
  boundingVolume: { region?: number[] };
  viewerRequestVolume?: { sphere: number[] };
};
type Inventory = {
  root: { transform: number[]; content?: { uri: string }; children: Block[] };
};

// All downtown tilesets use an independent additive skyline. When the
// bounding region skims the edge of the view, normal culling can repeatedly
// abort and restart that request. Own one skyline per selected or visible
// city. Leave the remaining blocks to Cesium's tile traversal and cache.
export function citySkyline(C: Engine, widget: CesiumWidget, path: string,
  lighting: ReturnType<typeof earthLighting>, shader: CustomShader, blockReach: number, onError: () => void) {
  const { scene } = widget;
  const stop = new AbortController();
  const { signal } = stop;
  const origin = new URL(path, location.origin);
  const asset = (name: string) => earthAsset(new URL(name, origin).pathname);
  let model: Model | undefined;
  let visible = false;
  async function download(url: string) {
    const response = await fetch(url, { signal });
    if (!response.ok) throw Error('Unavailable city tile');
    return response;
  }
  const inventory: Promise<Inventory> = download(earthAsset(path)).then(r => r.json());
  async function load() {
    const [data, blob] = await Promise.all([inventory, download(asset('skyline.glb')).then(r => r.blob())]);
    if (signal.aborted) return;
    const url = URL.createObjectURL(blob);
    try {
      const skyline = await C.Model.fromGltfAsync({
        ...lighting, url, customShader: shader, show: visible, allowPicking: false,
        releaseGltfJson: true, enableShowOutline: false, incrementallyLoadTextures: true,
        upAxis: C.Axis.Y, forwardAxis: C.Axis.X, modelMatrix: C.Matrix4.fromArray(data.root.transform),
      });
      if (signal.aborted) { skyline.destroy(); return; }
      skyline.show = visible;
      skyline.readyEvent.addEventListener(() => { if (!signal.aborted) scene.requestRender(); });
      skyline.texturesReadyEvent.addEventListener(() => { if (!signal.aborted) scene.requestRender(); });
      skyline.errorEvent.addEventListener(() => { if (!signal.aborted) onError(); });
      model = scene.primitives.add(skyline);
      scene.requestRender();
    } finally { URL.revokeObjectURL(url); }
  }
  void load().catch(() => { if (!signal.aborted) onError(); });

  async function blocks() {
    const data = await inventory;
    if (signal.aborted) return;
    // The original transform and child volumes still drive normal Cesium
    // refinement. Give the in-memory index absolute, same-origin child URLs.
    delete data.root.content;
    const local = C.Matrix4.inverseTransformation(C.Matrix4.fromArray(data.root.transform), new C.Matrix4());
    for (const block of data.root.children) {
      const { content, boundingVolume: { region } } = block;
      content.uri = new URL(asset(content.uri), origin).href;
      if (!region || !Number.isFinite(blockReach)) continue;
      // Use 3D Tiles' native viewer request volumes. Enlarge each block by
      // its half diagonal so the visible point can be near a corner, even
      // with a tilted camera. The separate skyline and bridges stay visible.
      const [west, south, east, north] = region;
      const lat = (north + south) / 2;
      const half = 3200000 * Math.hypot(north - south, (east - west) * Math.cos(lat));
      const p = C.Cartesian3.fromRadians((east + west) / 2, lat);
      C.Matrix4.multiplyByPoint(local, p, p);
      block.viewerRequestVolume = { sphere: [p.x, p.y, p.z, blockReach + half] };
    }
    return 'data:application/json,' + encodeURIComponent(JSON.stringify(data));
  }
  function show(value: boolean) {
    visible = value;
    if (model) model.show = value;
  }
  function destroy() {
    stop.abort();
    if (model) scene.primitives.remove(model);
  }
  return { blocks, show, destroy, ready: () => model?.ready };
}
