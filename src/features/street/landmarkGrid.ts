// A perspective grid stores the mean ray and footprint of each Gaussian
// implicitly. Expanding in a worker also lets phones use the same compact
// download at a smaller point budget. No depth estimation runs on the device.
export type Lens = { width: number; height: number; focal: number };
export const stride = 22;

export function readGrid(input: ArrayBuffer) {
  const data = new DataView(input);
  if (input.byteLength < 32 || data.getUint32(0) !== 0x46475331) throw Error('Invalid FGS1 header');
  const width = data.getUint16(4, true), height = data.getUint16(6, true);
  const end = 12 + data.getUint32(8, true);
  if (width < 64 || height < 64 || width * height > 530000 || end < 28 || end >= input.byteLength ||
      data.getUint32(12) !== 0x52494646 || data.getUint32(20) !== 0x57454250 ||
      data.getUint16(end) !== 0x1f8b) throw Error('Invalid splat buffers');
  return { width, height, colour: new Uint8Array(input, 12, end - 12), depths: new Uint8Array(input, end) };
}

// Positive half precision for the three principal variances. Only 256
// possible disparity levels are quantized, independent of the point count.
function half(value: number) {
  const power = Math.max(-14, Math.floor(Math.log2(value)));
  return ((power + 14) << 10) + Math.round(value * 2 ** (10 - power));
}

export function expandGrid(colours: Uint8ClampedArray, depths: Uint8Array, width: number, height: number,
  maxPoints: number) {
  const scale = Math.min(1, Math.sqrt(maxPoints / (width * height)));
  const w = Math.floor(width * scale), h = Math.floor(height * scale);
  if (depths.length !== width * height || colours.length !== w*h*4) throw Error('Incomplete Gaussian grid');
  const focal = Math.max(w, h) * .8;
  const means = new Float32Array(256), radius = new Uint16Array(256), thickness = new Uint16Array(256);
  for (let level = 0; level < 256; level++) {
    // Relative scene units are strictly local to this view. A narrower
    // third axis preserves fine silhouettes during the short camera move.
    const z = 9 / (1 + 2 * level / 255);
    means[level] = z;
    const variance = (z * .755 / focal) ** 2 * 256;
    radius[level] = half(variance);
    thickness[level] = half(variance * .11);
  }
  // Counting sort once by disparity. Camera travel is bounded and never
  // crosses the nearest Gaussian, so depth order is stable at every zoom.
  const levels = new Uint8Array(w * h), offsets = new Uint32Array(256);
  for (let y = 0, j = 0; y < h; y++) {
    const row = Math.floor((y + .5) * height / h) * width;
    for (let x = 0; x < w; x++, j++) {
      const level = depths[row + Math.floor((x + .5) * width / w)];
      levels[j] = level;
      offsets[level]++;
    }
  }
  for (let level = 0, start = 0; level < 256; level++) {
    const count = offsets[level];
    offsets[level] = start;
    start += count;
  }
  const data = new Uint8Array(w*h*stride);
  const packed = new Uint16Array(data.buffer);
  for (let y = 0, j = 0; y < h; y++) {
    for (let x = 0; x < w; x++, j++) {
      const level = levels[j], z = means[level];
      const i = offsets[level]++ * 11;
      packed[i] = Math.round((x + .5 - w*.5) * z / focal * 1024);
      packed[i+1] = Math.round((y + .5 - h*.5) * z / focal * 1024);
      packed[i+2] = Math.round(z * 512);
      packed[i+3] = packed[i+6] = radius[level];
      packed[i+8] = thickness[level];
      packed[i+9] = colours[j*4] | colours[j*4+1] << 8;
      packed[i+10] = colours[j*4+2] | 0xff00;
    }
  }
  return { data, lens: { width: w, height: h, focal } };
}
