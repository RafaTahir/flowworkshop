import { sampleEarthSphere } from '../lib/earthTexture';
import { canvasTextureSize } from '../lib/globeProjection';
import type { GlobeFramePose } from '../lib/globeGesture';
// Software sphere renderer. Expensive texture sampling stays off the UI thread.
// NASA source imagery dates are exposed in the UI; this is not a live satellite feed.
type RenderInput = { type: 'render'; pose: GlobeFramePose; width: number; height: number; cx: number; cy: number; radius: number; lat: number; lng: number; layer: 'day' | 'night' };
const textures: Record<string, ImageData> = {};
let surface: OffscreenCanvas | null = null;
let context: OffscreenCanvasRenderingContext2D | null = null;
self.onmessage = (event: MessageEvent<RenderInput | { type: 'texture'; bitmap: ImageBitmap; layer: string }>) => {
  const input = event.data;
  if (input.type === 'texture') {
    const { width, height } = canvasTextureSize;
    const source = new OffscreenCanvas(width, height);
    const ctx = source.getContext('2d', { willReadFrequently: true });
    if (!ctx) { input.bitmap.close(); self.postMessage({ type: 'failed', layer: input.layer }); return; }
    ctx.drawImage(input.bitmap, 0, 0, width, height);
    input.bitmap.close();
    textures[input.layer] = ctx.getImageData(0, 0, width, height);
    self.postMessage({ type: 'loaded', layer: input.layer });
    return;
  }
  const texture = textures[input.layer];
  if (!texture) { self.postMessage({ type: 'waiting' }); return; }
  if (!surface || surface.width !== input.width || surface.height !== input.height) {
    surface = new OffscreenCanvas(input.width, input.height);
    context = surface.getContext('2d');
  }
  if (!context) { self.postMessage({ type: 'failed', layer: input.layer }); return; }
  const { width, height, radius, lat, lng } = input;
  const output = context.createImageData(width, height);
  output.data.set(sampleEarthSphere(input, texture));
  context.putImageData(output,0,0);
  const bitmap = surface.transferToImageBitmap();
  (self as unknown as {postMessage: (message: unknown, transfer: Transferable[]) => void}).postMessage({ type: 'frame', bitmap, lat, lng, radius, layer: input.layer, pose: input.pose }, [bitmap]);
};
export {};
