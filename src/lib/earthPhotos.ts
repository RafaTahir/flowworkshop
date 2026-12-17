import { gunzipSync } from 'fflate';

export type PhotoJob = { name: 'u_local' | 'u_district' | 'u_relief'; blob: Blob; efficient: boolean };
export type Pixels = { width: number; height: number; typedArray: Uint8Array };

export function smallerRoof(field: Uint8Array, size: number) {
  const output = new Uint8Array(size * size / 4);
  let target = 0;
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const i = y * size + x;
      output[target++] = (field[i] + field[i + 1] + field[i + size] + field[i + size + 1] + 2) >> 2;
    }
  }
  return output;
}

// Decode a top-first sheet so UVs are identical in WebGL on iOS and desktop.
// The worker and the compatibility path use the same size checks and filters.
export async function pixels({ blob, name, efficient }: PhotoJob): Promise<Pixels | undefined> {
  if (name === 'u_relief') {
    const field = typeof DecompressionStream === 'function' ?
      new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) :
      gunzipSync(new Uint8Array(await blob.arrayBuffer()));
    if (field.length !== 2048 * 2048) return;
    if (efficient) return { width: 1024, height: 1024, typedArray: smallerRoof(field, 2048) };
    return { width: 2048, height: 2048, typedArray: field };
  }
  const image = await createImageBitmap(blob);
  try {
    const { width, height } = image;
    if (width !== height * 2 || height !== (name === 'u_district' ? 512 : 256)) return;
    const canvas = typeof document === 'undefined' ? new OffscreenCanvas(width, height) :
      Object.assign(document.createElement('canvas'), { width, height });
    const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
    ctx.drawImage(image, 0, 0);
    const typedArray = new Uint8Array(ctx.getImageData(0, 0, width, height).data.buffer);
    canvas.width = 0;
    return { width, height, typedArray };
  } finally { image.close(); }
}
