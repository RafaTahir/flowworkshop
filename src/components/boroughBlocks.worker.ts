import { gunzipSync } from 'fflate';

// One cell spans roughly 1.4 km. The browser expands each outline only once,
// off the main thread, and gives Cesium a self-contained glTF 2.0 model.
export interface BoroughCell {
  id: string;
  lng: number;
  lat: number;
  sx: number;
  sy: number;
  half: number;
  high: number;
  points: number;
  indices: number;
  polys: number;
}
type Task = { id: number; cell: BoroughCell; bytes: ArrayBuffer; facades: [string, string] };
const palette = [
  [213, 202, 180], [188, 164, 143], [172, 145, 120], [154, 130, 115],
  [196, 183, 160], [177, 164, 152], [193, 184, 176], [183, 156, 132],
];
const linear = Uint8Array.from({ length: 256 }, (_, i) => Math.round((i / 255) ** 2.2 * 255));
const align = (n: number) => (n + 3) & ~3;

export function buildBlock({ cell, bytes, facades }: Task) {
  const { sx, sy, half, points, indices, polys } = cell;
  const length = new DataView(bytes).getUint32(0, true);
  const image = new Uint8Array(bytes, 4 + length);
  // 3 words per polygon (size, number of roof indices, decimetres), then
  // x/y pairs with ring boundaries, then zero-based roof triangles.
  const meta = new Uint16Array(polys * 3 + points * 2 + indices);
  const raw = gunzipSync(new Uint8Array(bytes, 4, length), { out: new Uint8Array(meta.buffer) });
  if (raw.length !== meta.byteLength || image[0] !== 255 || image[1] !== 216) throw Error('Invalid block');

  const n = points * 5; // One roof vertex and four wall vertices per edge.
  const indexLength = (indices + points * 6) * 4;
  const geometrySize = n * 24 + indexLength;
  const textures = [image, ...facades.map(uri =>
    Uint8Array.from(atob(uri.substring(uri.indexOf(',') + 1)), ch => ch.charCodeAt(0)))];
  let size = geometrySize;
  const textureViews = textures.map(texture => {
    const byteOffset = size;
    size += align(texture.byteLength);
    return { buffer: 0, byteOffset, byteLength: texture.byteLength };
  });
  const body = new ArrayBuffer(size);
  const position = new Float32Array(body, 0, n * 3);
  const uv = new Float32Array(body, 12 * n, n * 2);
  const color = new Uint8Array(body, 20 * n, n * 4);
  const faces = new Uint32Array(body, 24 * n, indexLength / 4);
  textures.forEach((texture, i) => new Uint8Array(body, textureViews[i].byteOffset).set(texture));
  color.fill(255);
  let at = 0, roof = 0, roofFace = 0, stoneFace = indices, glassFace = faces.length;
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity, maxY = 0;

  for (let polygon = 0; polygon < polys; polygon++) {
    const count = meta[at++], countIndices = meta[at++], height = meta[at++] / 10;
    const hash = (meta[at] * 31 + meta[at + 1]) % 53;
    const glass = height >= 70 && hash % 3 !== 0;
    const [red, green, blue] = glass ? [151, 183, 206] : palette[hash % palette.length];
    const rows = Math.max(1, Math.round(height / 3.45)) / 8;
    let ring = at;
    for (let k = 0; k < count; k++) {
      const end = Boolean(meta[at] & 32768);
      const next = end ? ring : at + 2;
      const x = (meta[at] & 32767) - 16384, y = meta[at + 1] - 16384;
      const ax = x * sx, ay = y * sy;
      const bx = ((meta[next] & 32767) - 16384) * sx, by = (meta[next + 1] - 16384) * sy;
      const dx = bx - ax, dy = by - ay;
      const span = Math.sqrt(dx * dx + dy * dy) || 1;
      const columns = Math.max(1, Math.round(span / (glass ? 1.8 : 2.65))) / 8;
      const light = .88 + (.15 * dx + .11 * dy) / span;
      const v = roof + k;
      // Right-handed glTF axes are east, up, south in this local ENU frame.
      position[v * 3] = ax;
      position[v * 3 + 1] = height;
      position[v * 3 + 2] = -ay;
      minX = Math.min(minX, ax);
      maxX = Math.max(maxX, ax);
      minZ = Math.min(minZ, -ay);
      maxZ = Math.max(maxZ, -ay);
      maxY = Math.max(maxY, height);
      uv[v * 2] = .5 + x / (2 * half);
      uv[v * 2 + 1] = .5 - y / (2 * half);
      const edge = points + 4 * v;
      for (let j = 0; j < 4; j++) {
        const from = j === 0 || j === 3, top = j > 1;
        const p = edge + j;
        position[p * 3] = from ? ax : bx;
        position[p * 3 + 1] = top ? height : -1;
        position[p * 3 + 2] = from ? -ay : -by;
        uv[p * 2] = from ? 0 : columns;
        uv[p * 2 + 1] = top ? 0 : rows;
        const shade = light * (top ? 1.12 : .74);
        color[p * 4] = linear[Math.min(255, red * shade | 0)];
        color[p * 4 + 1] = linear[Math.min(255, green * shade | 0)];
        color[p * 4 + 2] = linear[Math.min(255, blue * shade | 0)];
      }
      let i = glass ? glassFace -= 6 : stoneFace;
      if (!glass) stoneFace += 6;
      faces[i++] = edge; faces[i++] = edge + 1; faces[i++] = edge + 2;
      faces[i++] = edge; faces[i++] = edge + 2; faces[i] = edge + 3;
      at += 2;
      if (end) ring = at;
    }
    for (let k = 0; k < countIndices; k++) faces[roofFace++] = roof + meta[at++];
    roof += count;
  }
  if (roof !== points || roofFace !== indices || at !== meta.length || glassFace !== stoneFace) {
    throw Error('Truncated building records');
  }

  const min = [minX, -1, minZ].map(Math.fround);
  const max = [maxX, maxY, maxZ].map(Math.fround);
  const ranges = [[0, indices], [indices, stoneFace], [glassFace, faces.length]];
  const draws = ranges.map(([first, last], material) => ({ first, count: last - first, material })).filter(d => d.count);
  const json = {
    asset: { version: '2.0', copyright: 'City of New York, NYC OTI. Orthos 2024 CC BY 4.0.' },
    extensionsUsed: ['KHR_materials_unlit'],
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: draws.map(({ material }, i) => ({
      attributes: { POSITION: 0, TEXCOORD_0: 1, COLOR_0: 2 }, material, indices: 3 + i,
    })) }],
    images: textures.map((_, i) => ({ bufferView: 4 + i, mimeType: i ? 'image/png' : 'image/jpeg' })),
    textures: [0, 1, 2].map(source => ({ source, sampler: 0 })),
    samplers: [{ minFilter: 9987, magFilter: 9729, wrapS: 10497, wrapT: 10497 }],
    materials: [0, 1, 2].map(index => ({
      pbrMetallicRoughness: { baseColorTexture: { index }, metallicFactor: 0 },
      extensions: { KHR_materials_unlit: {} },
    })),
    buffers: [{ byteLength: body.byteLength }],
    bufferViews: [
      { buffer: 0, byteLength: n * 12, target: 34962 },
      { buffer: 0, byteOffset: n * 12, byteLength: n * 8, target: 34962 },
      { buffer: 0, byteOffset: n * 20, byteLength: n * 4, target: 34962 },
      { buffer: 0, byteOffset: n * 24, byteLength: indexLength, target: 34963 },
      ...textureViews,
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, type: 'VEC3', count: n, min, max },
      { bufferView: 1, componentType: 5126, type: 'VEC2', count: n },
      { bufferView: 2, componentType: 5121, type: 'VEC4', count: n, normalized: true },
      ...draws.map(({ first, count }) => ({ bufferView: 3, byteOffset: first * 4, componentType: 5125, type: 'SCALAR', count })),
    ],
  };
  const text = new TextEncoder().encode(JSON.stringify(json));
  const len = align(text.length);
  return new Blob([
    new Uint32Array([0x46546c67, 2, 28 + len + body.byteLength, len, 0x4e4f534a]),
    text, new Uint8Array(len - text.length).fill(32),
    new Uint32Array([body.byteLength, 0x004e4942]), body,
  ], { type: 'model/gltf-binary' });
}

self.onmessage = ({ data }: MessageEvent<Task>) => {
  try { self.postMessage({ id: data.id, blob: buildBlock(data) }); }
  catch { self.postMessage({ id: data.id, blob: null }); }
};
