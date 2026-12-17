import type { ImageryTypes } from 'cesium';
import type { Tile, compositor } from '../lib/earthRaster';
import type { EarthPerformanceProfile } from '../lib/earthPerformance';
import type { EarthView } from '../lib/earthView';
import type { Job } from './earthRaster.worker';

// The Lower Manhattan arrival is just 42 m west of a tile edge. If the
// landing straddles a seam, use one spare slot to warm the opposite bank.
// Prefer the wider view and never prefetch an entire ring of neighbours.
export function landingTiles(target: EarthView, capacity: number) {
  const tiles: Tile[] = [];
  let neighbour: Tile | undefined;
  for (const z of [10, 12]) {
    const rows = 2 ** z;
    const col = (180 + target.lng) * rows / 180;
    const row = (90 - target.lat) * rows / 180;
    const x = Math.floor(col) % (rows * 2), y = Math.min(rows - 1, Math.floor(row));
    tiles.push({ x, y, z });
    if (neighbour || capacity <= 2) continue;
    const dx = col - Math.round(col), dy = row - Math.round(row);
    if (Math.min(Math.abs(dx), Math.abs(dy)) > .06) continue;
    if (Math.abs(dx) <= Math.abs(dy)) {
      neighbour = { x: (x + (dx < 0 ? 1 : -1) + 2 * rows) % (2 * rows), y, z };
    } else {
      const other = y + (dy < 0 ? 1 : -1);
      if (other >= 0 && other < rows) neighbour = { x, y: other, z };
    }
  }
  if (neighbour) tiles.push(neighbour);
  return tiles;
}

// Each source is shared by many neighboring tiles. Limit work in flight so
// reversing a gesture doesn't leave a queue of stale downloads or uploads.
export function earthImagery(profile: EarthPerformanceProfile, signal: AbortSignal,
  empty: HTMLImageElement, render: () => void) {
  const pending = new Map<number, { job: Job; resolve: (image: ImageryTypes) => void }>();
  const primed = new Map<string, Promise<ImageryTypes>>();
  const address = ({ x, y, z }: Tile) => z + '/' + x + '/' + y;
  let destination: EarthView | undefined;
  let last: EarthView | undefined;
  let worker: Worker | undefined;
  let supported = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' &&
    typeof OffscreenCanvas.prototype.transferToImageBitmap === 'function';
  let fallback: ReturnType<typeof compositor> | undefined;
  let abort = new AbortController();
  let id = 0;

  function release() {
    worker?.terminate();
    worker = undefined;
    abort.abort();
    fallback = undefined;
    for (const { resolve } of pending.values()) resolve(empty);
    pending.clear();
    for (const value of primed.values()) void value.then(image => { if ('close' in image) image.close(); });
    primed.clear();
  }
  signal.addEventListener('abort', release, { once: true });

  function complete(key: number, image?: ImageryTypes) {
    const receive = pending.get(key);
    if (!receive) {
      if (image && 'close' in image) image.close();
      return;
    }
    pending.delete(key);
    receive.resolve(image ?? empty);
    if (!signal.aborted) render();
  }
  async function local(job: Job, token: AbortSignal) {
    try {
      const { compositor } = await import('../lib/earthRaster.ts');
      if (token.aborted) return;
      fallback ??= compositor(job.bytes, token);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 512;
      complete(job.id, await fallback(job.tile, job.efficient, canvas, job.bytes) ? canvas : undefined);
    } catch { complete(job.id); }
  }
  function replayOnMainThread() {
    if (signal.aborted || !supported) return;
    supported = false;
    worker?.terminate();
    worker = undefined;
    // Do not tell Cesium that in-flight tiles are permanently empty just
    // because a worker could not start. Keep their original promises.
    for (const { job } of pending.values()) void local(job, abort.signal);
  }
  function open() {
    const instance = new Worker(new URL('./earthRaster.worker.ts', import.meta.url), { type: 'module' });
    instance.onmessage = ({ data }) => {
      if (!data.unsupported) complete(data.id, data.image);
      else if (worker === instance) replayOnMainThread();
    };
    instance.onerror = event => {
      event.preventDefault();
      if (worker === instance) replayOnMainThread();
    };
    return instance;
  }
  function issue(tile: Tile) {
    if (abort.signal.aborted) abort = new AbortController();
    const job: Job = { id: id++, tile, efficient: profile.efficient, bytes: profile.rasterBytes };
    const result = new Promise<ImageryTypes>(resolve => pending.set(job.id, { job, resolve }));
    if (supported) {
      try {
        worker ??= open();
        worker.postMessage(job);
      } catch { replayOnMainThread(); }
    } else void local(job, abort.signal);
    return result;
  }
  function request(tile: Tile): Promise<ImageryTypes> | undefined {
    if (signal.aborted) return;
    const key = address(tile);
    const ready = primed.get(key);
    if (ready) {
      primed.delete(key);
      return ready;
    }
    if (pending.size < profile.jobs) return issue(tile);
  }
  function distant(a: EarthView, b: EarthView) {
    return Math.abs(a.lat - b.lat) > 2 || Math.abs(a.lng - b.lng) > 2;
  }
  function prepare(target?: EarthView) {
    destination = target;
    if (!target && last && last.range > 4000000 && (worker || fallback)) release();
    if (!target || target.range >= 19000 || !supported) return;
    if (last && last.range < 200000 && !distant(last, target)) return;
    release();
    // Landing tiles get the full flight's network time. Priming
    // starts only on an explicit selection, never on a passing city marker.
    for (const tile of landingTiles(target, profile.jobs)) primed.set(address(tile), issue(tile));
  }
  function update(view: EarthView) {
    if (!destination && (worker || fallback) &&
        (view.range > 4000000 || (last && last.range < 500000 && distant(last, view)))) release();
    last = view;
  }
  return { request, prepare, update };
}
