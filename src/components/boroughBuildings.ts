import type { BoundingSphere, CesiumWidget, CustomShader, Model } from 'cesium';
import { distanceToBounds, pilotBounds, skyline, type EarthView } from '../lib/earthView.ts';
import type { EarthPerformanceProfile } from '../lib/earthPerformance';
import { earthAsset } from '../lib/earthAssets.ts';
import type { Engine } from './earthCamera';
import type { earthLighting } from './earthLighting';
import type { BoroughCell } from './boroughBlocks.worker';

interface Atlas {
  cells: BoroughCell[];
  facades: [string, string];
}
interface Active {
  abort: AbortController;
  model?: Model;
  failed?: boolean;
}
interface District {
  cell: BoroughCell;
  radius: number;
  sphere?: BoundingSphere;
}

const root = '/earth/boroughs/';

export function boroughBuildings(C: Engine, widget: CesiumWidget, profile: EarthPerformanceProfile,
  signal: AbortSignal, onDetailError: (failed: boolean) => void,
  lighting: ReturnType<typeof earthLighting>, material?: () => CustomShader) {
  const { scene } = widget;
  const { primitives, camera } = scene;
  const concurrency = () => profile.efficient ? 1 : 3;
  const active = new Map<string, Active>();
  const visible = new Map<string, BoroughCell>();
  const primed = new Map<string, BoroughCell>();
  const waiting = new Map<number, (result: Blob | null) => void>();
  let atlas: Atlas | undefined;
  let districts: District[] = [];
  let downloading: AbortController | undefined;
  let worker: Worker | undefined;
  let requestId = 0;
  let last: EarthView | undefined;
  let target: EarthView | undefined;
  let aspect = 0;
  let queue: BoroughCell[] = [];
  let reported = false;
  let indexFailed = false;
  let ready = -1;
  let busy: boolean | undefined;

  // Hidden flight preparations never affect the live view's loader or error state.
  function reportReady() {
    if (signal.aborted) return;
    let count = 0;
    let failed = !!last && indexFailed;
    for (const id of visible.keys()) {
      const block = active.get(id);
      if (block?.failed) failed = true;
      else if (block?.model?.ready) count++;
    }
    if (failed !== reported) onDetailError(reported = failed);
    if (count !== ready) scene.canvas.dataset.boroughBlocks = String(ready = count);
    const loading = visible.size > 0 && !count && !failed;
    if (busy !== loading) scene.canvas.setAttribute('aria-busy', String(busy = loading));
  }

  function release(id: string, block: Active) {
    block.abort.abort();
    active.delete(id);
    if (block.model) primitives.remove(block.model);
  }
  function shutdown() {
    worker?.terminate();
    worker = undefined;
    for (const resolve of waiting.values()) resolve(null);
    waiting.clear();
  }
  function cancel() {
    downloading?.abort();
    downloading = undefined;
    indexFailed = false;
    for (const [id, block] of active) release(id, block);
    shutdown();
    queue = [];
    reportReady();
  }
  signal.addEventListener('abort', cancel, { once: true });

  function fail(block: Active) {
    if (signal.aborted || block.abort.signal.aborted) return;
    block.failed = true;
    pump();
  }

  function decoder() {
    if (!worker) {
      const instance = new Worker(new URL('./boroughBlocks.worker.ts', import.meta.url), { type: 'module' });
      instance.onmessage = ({ data }: MessageEvent<{ id: number; blob: Blob | null }>) => {
        waiting.get(data.id)?.(data.blob);
        waiting.delete(data.id);
      };
      instance.onerror = () => { if (worker === instance) shutdown(); };
      worker = instance;
    }
    return worker;
  }
  function expand(cell: BoroughCell, bytes: ArrayBuffer) {
    const instance = decoder();
    const id = requestId++;
    const pending = new Promise<Blob | null>(resolve => waiting.set(id, resolve));
    instance.postMessage({ id, cell, bytes, facades: atlas!.facades }, [bytes]);
    return pending;
  }

  async function load(cell: BoroughCell, block: Active) {
    const live = block.abort.signal;
    const path = root + cell.id + '.bin';
    const response = await fetch(earthAsset(path), { signal: live });
    if (!response.ok) throw Error(path);
    const bytes = await response.arrayBuffer();
    if (live.aborted) return;
    const blob = await expand(cell, bytes);
    if (live.aborted) return;
    if (!blob) throw Error(path);
    const url = URL.createObjectURL(blob);
    try {
      const model = await C.Model.fromGltfAsync({
        ...lighting,
        customShader: material?.(),
        url, id: 'borough-' + cell.id, show: visible.has(cell.id), allowPicking: false,
        releaseGltfJson: true, enableShowOutline: false, incrementallyLoadTextures: true,
        upAxis: C.Axis.Y, forwardAxis: C.Axis.X,
        modelMatrix: C.Transforms.eastNorthUpToFixedFrame(C.Cartesian3.fromDegrees(cell.lng, cell.lat)),
      });
      if (live.aborted) { model.destroy(); return; }
      model.show = visible.has(cell.id);
      model.errorEvent.addEventListener(() => fail(block));
      model.readyEvent.addEventListener(() => {
        if (!live.aborted) { pump(); scene.requestRender(); }
      });
      model.texturesReadyEvent.addEventListener(() => { if (!live.aborted) scene.requestRender(); });
      block.model = primitives.add(model);
      scene.requestRender();
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function pump() {
    // Include GPU work in the cap. fromGltfAsync resolves before the geometry
    // buffers have been uploaded, so opening a slot there can flood one frame.
    let pending = 0;
    for (const block of active.values()) if (!block.failed && !block.model?.ready) pending++;
    while (pending < concurrency() && queue.length) {
      const cell = queue.shift()!;
      if (active.has(cell.id)) continue;
      const block: Active = { abort: new AbortController() };
      active.set(cell.id, block);
      pending++;
      void load(cell, block).catch(() => fail(block));
    }
    reportReady();
  }

  function reconcile() {
    if (!last && !target) { cancel(); return; }
    const needed = (id: string) => visible.has(id) || primed.has(id);
    if (active.size && !Array.from(active.keys()).some(needed)) shutdown();
    for (const [id, block] of active) {
      if (!needed(id)) release(id, block);
      else if (block.model) block.model.show = visible.has(id);
    }
    queue = [...primed.values(), ...visible.values()].filter(cell => !active.has(cell.id));
    pump();
  }

  function select(view: EarthView, preparing: boolean) {
    const volume = preparing ? undefined :
      camera.frustum.computeCullingVolume(camera.positionWC, camera.directionWC, camera.upWC);
    const candidates: { cell: BoroughCell; rank: number }[] = [];
    for (const district of districts) {
      const { cell, radius } = district;
      const dx = (cell.lng - view.lng) * 84500;
      const dy = (cell.lat - view.lat) * 111000;
      const squared = dx * dx + dy * dy;
      const reach = radius + view.range * 1.6;
      if (squared > reach * reach) continue;
      if (volume) {
        district.sphere ??= new C.BoundingSphere(C.Cartesian3.fromDegrees(cell.lng, cell.lat, cell.high / 2), radius);
        if (volume.computeVisibility(district.sphere) === C.Intersect.OUTSIDE) continue;
      }
      const rank = Math.sqrt(squared) - Math.min(500, cell.high * 2) - (active.has(cell.id) ? 200 : 0);
      candidates.push({ cell, rank });
    }
    candidates.sort((a, b) => a.rank - b.rank);
    const selected = preparing ? primed : visible;
    selected.clear();
    const pilot = distanceToBounds(view, pilotBounds) === 0;
    const limit = preparing ? concurrency() : pilot ? 4 : profile.cells;
    let budget: number = profile.settings.points;
    for (const { cell } of candidates) {
      if (selected.size >= limit) break;
      if (cell.points > budget) continue;
      selected.set(cell.id, cell);
      budget -= cell.points;
    }
  }

  async function open(abort: AbortController) {
    try {
      const response = await fetch(earthAsset(root + 'index.json'), { signal: abort.signal });
      if (!response.ok) throw Error('NYC building index unavailable');
      const data: Atlas = await response.json();
      if (abort.signal.aborted) return;
      districts = data.cells.map(cell => ({
        cell, radius: Math.hypot(cell.sx * cell.half, cell.sy * cell.half, cell.high),
      }));
      atlas = data;
      if (target) select(target, true);
      if (last) select(last, false);
      reconcile();
    } catch {
      if (!abort.signal.aborted) { indexFailed = true; reportReady(); }
    }
  }

  function ensureIndex() {
    if (downloading) { if (indexFailed) reportReady(); return; }
    downloading = new AbortController();
    void open(downloading);
    // Start the worker in parallel with the first network request.
    try { decoder(); } catch { /* A visible block will report unavailable decoding. */ }
  }

  function update(view: EarthView) {
    if (signal.aborted) return;
    // The pilot contains all 4,171 downtown buildings. Nearby borough tiles
    // are independent models and add nothing to a close-up inside the pilot.
    const inPilot = distanceToBounds(view, pilotBounds) === 0;
    if ((inPilot && (profile.efficient || view.range < 2100)) ||
        view.range > (last ? 11000 : 8500) || distanceToBounds(view, skyline.bounds) > 4500) {
      if (last) {
        last = undefined;
        visible.clear();
        reconcile();
      }
      return;
    }
    // A block spans ~1.4 km. Reuse the selection over sub-block motion while
    // the camera continues to move at the display's full refresh rate.
    const ratio = scene.canvas.width / scene.canvas.height;
    if (last && last.flat === view.flat && ratio === aspect &&
        Math.abs(view.range - last.range) < last.range * .035 &&
        Math.abs(view.bearing - last.bearing) < 2 &&
        Math.abs(view.lng - last.lng) < .00036 && Math.abs(view.lat - last.lat) < .00027) return;
    last = { ...view };
    aspect = ratio;
    if (!atlas) { ensureIndex(); return; }
    select(view, false);
    reconcile();
  }

  // Only an explicit flight warms the landing. Process a single wave of
  // hidden models during transit. Visible cells adopt those exact primitives.
  function prepare(view?: EarthView) {
    if (signal.aborted) return;
    const local = view && view.range <= 8500 && distanceToBounds(view, skyline.bounds) <= 4500 &&
      distanceToBounds(view, pilotBounds) > 0;
    if (!local && !target) return;
    target = local ? { ...view } : undefined;
    primed.clear();
    if (target && !atlas) { ensureIndex(); return; }
    if (target) select(target, true);
    reconcile();
  }

  return Object.assign(update, { prepare, local: () => !!last || !!target });
}
