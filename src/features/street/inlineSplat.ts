import { createPassage, fetchScene, type Pose } from './passageRenderer';
import type { Lens } from './landmarkGrid';

type Scene = { data: Uint8Array; lens?: Lens };

async function loadGrid(id: string, budget: number, signal: AbortSignal): Promise<Scene> {
  const response = await fetch('/earth/scans/landmarks/' + id + '.bin?earthRev=landmarks1', { signal });
  if (!response.ok) throw Error('Missing landmark');
  const input = await response.arrayBuffer();
  signal.throwIfAborted();
  // Older Safari lacks worker-side canvas decoding. Keep that path small.
  if (!('OffscreenCanvas' in window) || typeof Worker === 'undefined') {
    const { unpackLandmark } = await import('./unpackLandmark');
    return unpackLandmark(input, 90000);
  }
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./landmark.worker.ts', import.meta.url), { type: 'module' });
    const done = (result?: Scene) => {
      signal.removeEventListener('abort', cancel);
      worker.terminate();
      if (result?.data) resolve(result);
      else reject(Error('Could not decode landmark'));
    };
    const cancel = () => done();
    signal.addEventListener('abort', cancel, { once: true });
    worker.onmessage = event => done(event.data);
    worker.onerror = event => { event.preventDefault(); cancel(); };
    worker.postMessage({ input, budget }, [input]);
  });
}

async function createScene(surface: HTMLCanvasElement, id: string, small: boolean, signal: AbortSignal) {
  if (id === 'saint-jacques') {
    const { createTower } = await import('./saintJacques');
    signal.throwIfAborted();
    return createTower(surface, small, signal);
  }
  if (id === 'shibuya') {
    const { createShibuya } = await import('./shibuya');
    signal.throwIfAborted();
    return createShibuya(surface, small, signal);
  }
  const { data, lens }: Scene = id === 'artillery' ?
    { data: await fetchScene(small, signal) } :
    await loadGrid(id, small ? 127500 : 350000, signal);
  signal.throwIfAborted();
  return createPassage(surface, data, small, lens);
}

export async function inlineSplat(host: HTMLElement, id: string, small: boolean,
  signal: AbortSignal, pose: Pose, lost: () => void) {
  signal.throwIfAborted();
  const surface = document.createElement('canvas');
  surface.className = 'earth-splats';
  surface.setAttribute('aria-hidden', 'true');
  const renderer = await createScene(surface, id, small, signal);
  if (signal.aborted) { renderer.dispose(); return; }
  host.append(surface);
  let resize = true;
  let frame = 0;
  const draw = () => {
    frame = 0;
    if (signal.aborted || document.hidden) return;
    if (!renderer.available()) { request(); return; }
    if (resize) { renderer.resize(); resize = false; }
    renderer.draw(pose);
  };
  function request() {
    if (!signal.aborted && !frame) frame = requestAnimationFrame(draw);
  }
  const observer = new ResizeObserver(() => { resize = true; request(); });
  observer.observe(host);
  document.addEventListener('visibilitychange', request, { signal });
  surface.addEventListener('webglcontextlost', lost, { signal });
  signal.addEventListener('abort', () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    surface.remove();
    renderer.dispose();
  }, { once: true });
  draw();
  return request;
}
