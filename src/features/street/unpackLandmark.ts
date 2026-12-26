import { expandGrid, readGrid } from './landmarkGrid';
import { gunzipSync } from 'fflate';

export async function unpackLandmark(input: ArrayBuffer, maxPoints: number) {
  const { width, height, depths, colour } = readGrid(input);
  const ratio = Math.min(1, Math.sqrt(maxPoints / (width * height)));
  const w = Math.floor(width * ratio), h = Math.floor(height * ratio);
  const field = typeof DecompressionStream === 'function' ? new Uint8Array(
    await new Response(new Blob([depths]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  ) : gunzipSync(depths);
  if (field.length !== width * height) throw Error('Missing disparity grid');
  const pixels = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) :
    Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = pixels.getContext('2d');
  if (!ctx) throw Error('Cannot decode splat colours');
  const image = await createImageBitmap(new Blob([colour], { type: 'image/webp' }));
  try {
    if (image.width !== width || image.height !== height) throw Error('Mismatched splat colours');
    ctx.drawImage(image, 0, 0, w, h);
  } finally { image.close(); }
  return expandGrid(ctx.getImageData(0, 0, w, h).data, field, width, height, maxPoints);
}
