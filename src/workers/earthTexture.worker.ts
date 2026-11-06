// Software sphere renderer. Expensive texture sampling stays off the UI thread.
// NASA source imagery dates are exposed in the UI; this is not a live satellite feed.
type RenderInput = { type: 'render'; width: number; height: number; cx: number; cy: number; radius: number; lat: number; lng: number; layer: 'day' | 'night' };
const textures: Record<string, ImageData> = {};
let surface: OffscreenCanvas | null = null;
let context: OffscreenCanvasRenderingContext2D | null = null;
self.onmessage = (event: MessageEvent<RenderInput | { type: 'texture'; bitmap: ImageBitmap; layer: string }>) => {
  const input = event.data;
  if (input.type === 'texture') {
    const source = new OffscreenCanvas(2048, 1024);
    const ctx = source.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(input.bitmap, 0, 0, 2048, 1024);
    input.bitmap.close();
    textures[input.layer] = ctx.getImageData(0, 0, 2048, 1024);
    self.postMessage({ type: 'loaded', layer: input.layer });
    return;
  }
  const texture = textures[input.layer];
  if (!texture) { self.postMessage({ type: 'waiting' }); return; }
  if (!surface || surface.width !== input.width || surface.height !== input.height) {
    surface = new OffscreenCanvas(input.width, input.height);
    context = surface.getContext('2d');
  }
  if (!context) return;
  const { width, height, cx, cy, radius, lat, lng } = input;
  const output = context.createImageData(width, height), pixels = output.data, source = texture.data;
  const rad = Math.PI / 180, sinLat = Math.sin(lat * rad), cosLat = Math.cos(lat * rad), sinLng = Math.sin(lng * rad), cosLng = Math.cos(lng * rad);
  const minX = Math.max(0, Math.floor(cx-radius)), maxX = Math.min(width, Math.ceil(cx+radius));
  const minY = Math.max(0, Math.floor(cy-radius)), maxY = Math.min(height, Math.ceil(cy+radius));
  const night = input.layer === 'night';
  for (let y = minY; y < maxY; y++) {
    const ny = (cy-y)/radius;
    for (let x = minX; x < maxX; x++) {
      const nx = (x-cx)/radius, square = 1-nx*nx-ny*ny;
      if (square < 0) continue;
      const nz = Math.sqrt(square), forward = nz*cosLat-ny*sinLat;
      const latitude = Math.asin(Math.max(-1,Math.min(1,ny*cosLat+nz*sinLat)));
      const longitude = Math.atan2(forward*sinLng+nx*cosLng,forward*cosLng-nx*sinLng);
      const u = Math.min(2047,Math.floor((longitude+Math.PI)/(2*Math.PI)*2048));
      const v = Math.min(1023,Math.floor((Math.PI/2-latitude)/Math.PI*1024));
      const s = (v*2048+u)*4, d = (y*width+x)*4;
      // Fixed studio lighting, deliberately not a claim about the current solar terminator.
      const light = night ? .96 : .32+.68*Math.max(0,-nx*.32+ny*.24+nz*.91);
      pixels[d] = Math.min(255,source[s]*light);
      pixels[d+1] = Math.min(255,source[s+1]*light);
      pixels[d+2] = Math.min(255,source[s+2]*light+5);
      pixels[d+3] = Math.min(255,square*radius*180);
    }
  }
  context.putImageData(output,0,0);
  const bitmap = surface.transferToImageBitmap();
  (self as unknown as {postMessage: (message: unknown, transfer: Transferable[]) => void}).postMessage({ type: 'frame', bitmap, lat, lng, radius }, [bitmap]);
};
export {};
