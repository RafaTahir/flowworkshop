import type { CesiumWidget, Model } from 'cesium';
import { distanceToBounds, skyline, type EarthView } from '../lib/earthView';
import type { Engine } from './earthCamera';
import type { BoroughCell } from './boroughBlocks.worker';

interface Atlas {
  cells: BoroughCell[];
  facades: [string, string];
}
interface Active {
  abort: AbortController;
  pending: boolean;
  model?: Model;
  failed?: boolean;
}

const root = '/earth/boroughs/';

export function boroughBuildings(C: Engine, widget: CesiumWidget, mobile: boolean,
  signal: AbortSignal, onDetailError: (failed: boolean) => void) {
  const { scene } = widget;
  const { primitives, camera } = scene;
  const active = new Map<string, Active>();
  const waiting = new Map<number, (result: Blob | null) => void>();
  let atlas: Atlas | undefined;
  let downloading: AbortController | undefined;
  let worker: Worker | undefined;
  let requestId = 0;
  let last: EarthView | undefined;
  let queue: BoroughCell[] = [];
  let reported = false;
  function reportReady() {
    if (signal.aborted) return;
    const cells = Array.from(active.values()).filter(block => block.model?.ready);
    scene.canvas.dataset.boroughBlocks = String(cells.length);
    scene.canvas.setAttribute('aria-busy', String(active.size > 0 && !cells.length && !reported));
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
  function reset() {
    downloading?.abort();
    downloading = undefined;
    for (const [id, block] of active) release(id, block);
    shutdown();
    queue = [];
    last = undefined;
    reportReady();
    if (reported && !signal.aborted) onDetailError(false);
    reported = false;
  }
  signal.addEventListener('abort', reset, { once: true });

  function fail(block?: Active) {
    if (signal.aborted || block?.abort.signal.aborted) return;
    if (block) block.failed = true;
    if (!reported) onDetailError(true);
    reported = true;
    reportReady();
  }

  function expand(cell: BoroughCell, bytes: ArrayBuffer) {
    if (!worker) {
      worker = new Worker(new URL('./boroughBlocks.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<{ id: number; blob: Blob | null }>) => {
        waiting.get(data.id)?.(data.blob);
        waiting.delete(data.id);
      };
      worker.onerror = shutdown;
    }
    const id = requestId++;
    const pending = new Promise<Blob | null>(resolve => waiting.set(id, resolve));
    worker.postMessage({ id, cell, bytes, facades: atlas!.facades }, [bytes]);
    return pending;
  }

  async function load(cell: BoroughCell, block: Active) {
    const live = block.abort.signal;
    const path = root + cell.id + '.bin';
    const response = await fetch(path, { signal: live });
    if (!response.ok) throw Error(path);
    const bytes = await response.arrayBuffer();
    if (live.aborted) return;
    const blob = await expand(cell, bytes);
    if (live.aborted) return;
    if (!blob) throw Error(path);
    const url = URL.createObjectURL(blob);
    try {
      const model = await C.Model.fromGltfAsync({
        url, id: 'borough-' + cell.id, incrementallyLoadTextures: false, allowPicking: false,
        upAxis: C.Axis.Y, forwardAxis: C.Axis.X,
        modelMatrix: C.Transforms.eastNorthUpToFixedFrame(C.Cartesian3.fromDegrees(cell.lng, cell.lat)),
      });
      if (live.aborted) { model.destroy(); return; }
      model.errorEvent.addEventListener(() => fail(block));
      model.readyEvent.addEventListener(() => {
        if (!live.aborted) { reportReady(); scene.requestRender(); }
      });
      block.model = primitives.add(model);
      scene.requestRender();
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function pump() {
    // Cancelled decodes from another borough must not occupy the new queue.
    let pending = Array.from(active.values()).filter(block => block.pending).length;
    while (pending < (mobile ? 2 : 3) && queue.length) {
      const cell = queue.shift()!;
      if (active.has(cell.id)) continue;
      const block: Active = { abort: new AbortController(), pending: true };
      active.set(cell.id, block);
      pending++;
      void load(cell, block).catch(() => fail(block)).finally(() => {
        block.pending = false;
        if (!signal.aborted) pump();
      });
    }
    reportReady();
  }

  function select(view: EarthView) {
    const volume = camera.frustum.computeCullingVolume(camera.positionWC, camera.directionWC, camera.upWC);
    const visible: { cell: BoroughCell; rank: number }[] = [];
    for (const cell of atlas!.cells) {
      const dx = (cell.lng - view.lng) * 84500;
      const dy = (cell.lat - view.lat) * 111000;
      const distance = Math.hypot(dx, dy);
      const radius = Math.hypot(cell.sx * cell.half, cell.sy * cell.half, cell.high);
      if (distance > radius + view.range * 1.6) continue;
      const center = C.Cartesian3.fromDegrees(cell.lng, cell.lat, cell.high / 2);
      if (volume.computeVisibility(new C.BoundingSphere(center, radius)) === C.Intersect.OUTSIDE) continue;
      // Give tall buildings in the distance a modest priority boost. A small
      // bias for retained blocks avoids swapping cells as the camera rotates.
      const rank = distance - Math.min(500, cell.high * 2) - (active.has(cell.id) ? 200 : 0);
      visible.push({ cell, rank });
    }
    visible.sort((a, b) => a.rank - b.rank);
    queue = [];
    let budget = mobile ? 185000 : 375000;
    for (const { cell } of visible) {
      if (queue.length >= (mobile ? 10 : 19)) break;
      if (cell.points > budget) continue;
      queue.push(cell);
      budget -= cell.points;
    }
    const keep = new Set(queue.map(cell => cell.id));
    if (active.size && !Array.from(active.keys()).some(id => keep.has(id))) shutdown();
    for (const [id, block] of active) if (!keep.has(id)) release(id, block);
    if (reported && !Array.from(active.values()).some(block => block.failed)) {
      reported = false;
      onDetailError(false);
    }
    pump();
  }

  async function open(abort: AbortController) {
    try {
      const response = await fetch(root + 'index.json', { signal: abort.signal });
      if (!response.ok) throw Error('NYC building index unavailable');
      const data: Atlas = await response.json();
      if (!abort.signal.aborted && last) {
        atlas = data;
        select(last);
      }
    } catch {
      if (!abort.signal.aborted) fail();
    }
  }

  return (view: EarthView) => {
    if (signal.aborted) return;
    if (view.range > (last ? 11000 : 8500) || distanceToBounds(view, skyline.bounds) > 4500) {
      if (last) reset();
      return;
    }
    last = { ...view };
    if (atlas) select(view);
    else if (!downloading) {
      downloading = new AbortController();
      void open(downloading);
    }
  };
}
