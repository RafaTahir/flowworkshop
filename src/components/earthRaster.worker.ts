import { compositor, type Tile } from '../lib/earthRaster';

export type Job = { id: number; tile: Tile; efficient: boolean; bytes: number };
let compose: ReturnType<typeof compositor> | undefined;
self.onmessage = async ({ data: { id, tile, efficient, bytes } }: MessageEvent<Job>) => {
  // A browser can expose OffscreenCanvas on the page while withholding
  // the required bitmap APIs in a worker. Let the page replay these jobs.
  if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas !== 'function') {
    self.postMessage({ id, unsupported: true });
    return;
  }
  let image: ImageBitmap | undefined;
  try {
    compose ??= compositor(bytes, new AbortController().signal);
    const canvas = new OffscreenCanvas(512, 512);
    if (!canvas.getContext('2d', { willReadFrequently: true })) {
      self.postMessage({ id, unsupported: true });
      return;
    }
    if (await compose(tile, efficient, canvas, bytes)) image = canvas.transferToImageBitmap();
  } catch { /* An unavailable survey leaves the parent image visible. */ }
  self.postMessage({ id, image }, { transfer: image ? [image] : [] });
};
