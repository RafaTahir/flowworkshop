import { earthAsset } from './earthAssets.ts';
import regional from '../../public/earth/regional/layers.json' with { type: 'json' };
import boroughs from '../../public/earth/nyc/citywide/layers.json' with { type: 'json' };
import aerial from '../../public/earth/nyc/aerial/layers.json' with { type: 'json' };
import approach from '../../public/earth/approaches/layers.json' with { type: 'json' };
import photos from '../../public/earth/world-imagery/layers.json' with { type: 'json' };
import streets from '../../public/earth/streets/layers.json' with { type: 'json' };

// The globe always sees one geographic tile, even where several aerial
// surveys, Web Mercator tiles and a street overlay meet at different scales.
export type Bounds = [west: number, south: number, east: number, north: number];
export type Raster = {
  id?: string; url: string; bounds: Bounds; tier?: 'approach' | 'metro' | 'core' | 'streets';
  tileSize?: number; geographic?: boolean; min?: number; max?: number;
};
export type Tile = { x: number; y: number; z: number };
export type Piece = { url: string; bounds: Bounds; mercator: boolean };
export type Patch = { clip: Bounds; pieces: Piece[] };

export function extent({ x, y, z }: Tile): Bounds {
  const step = 180 / 2 ** z;
  return [x * step - 180, 90 - (y + 1) * step, (x + 1) * step - 180, 90 - y * step];
}
const intersects = (a: Bounds, b: Bounds) => a[2] > b[0] && a[0] < b[2] && a[3] > b[1] && a[1] < b[3];
const contains = (a: Bounds, b: Bounds) => a[0] <= b[0] && a[1] <= b[1] && a[2] >= b[2] && a[3] >= b[3];
const overlap = (a: Bounds, b: Bounds): Bounds =>
  [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
const latitude = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - y * 2))) * 180 / Math.PI;
const northing = (lat: number) => (.5 - Math.asinh(Math.tan(lat * Math.PI / 180)) / (2 * Math.PI));

function region(row: Raster, tile: Bounds, level: number): Patch {
  const clip = overlap(row.bounds, tile);
  if (!row.tileSize) return { clip, pieces: [{ url: row.url, bounds: row.bounds, mercator: false }] };
  const z = Math.min(level, row.max!);
  const count = 2 ** z;
  const span = (row.geographic ? 180 : 360) / count;
  const [w, s, e, n] = clip;
  const yOf = (lat: number) => row.geographic ? (90 - lat) / span : northing(lat) * count;
  const latOf = (y: number) => row.geographic ? 90 - y * span : latitude(y / count);
  const pieces: Piece[] = [];
  for (let y = Math.floor(yOf(n)); y < Math.ceil(yOf(s)); y++) {
    for (let x = Math.floor((w + 180) / span); x < Math.ceil((e + 180) / span); x++) {
      pieces.push({
        url: row.url.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y)),
        bounds: [x * span - 180, latOf(y + 1), (x + 1) * span - 180, latOf(y)],
        mercator: !row.geographic,
      });
    }
  }
  return { clip, pieces };
}

const zoom = { approach: 5, metro: 8, core: 10, streets: 12 };
export function patches(rows: Raster[], tile: Tile, efficient: boolean): Patch[] {
  const box = extent(tile);
  const { z } = tile;
  const active = rows.filter(r => intersects(box, r.bounds) && (r.tier ? z >= zoom[r.tier] :
    z + (r.geographic ? 0 : 1) >= r.min!));
  // Only JPEG surveys are guaranteed opaque. Feathered WebP cutlines
  // need their parent available even inside the coverage rectangle.
  const result: Patch[] = [];
  for (let i = active.length - 1; i >= 0; --i) {
    const row = active[i];
    if (!result.length && (row.id === 'world' || (row.geographic && z > row.max!) ||
        (row.tier === 'approach' && z > 7) || (row.tier === 'metro' && z > 11) ||
        (row.tier === 'core' && z > 13) || (row.tileSize && !row.geographic && z > row.max!))) return [];
    // 512px XYZ tiles cover twice the longitude of a geographic tile. The
    // 256px downtown photos need an extra level at street scale.
    const level = z + (row.geographic ? 0 : row.tileSize === 256 && (!efficient || z >= 15) ? 2 : 1);
    result.push(region(row, box, level));
    if (row.url.endsWith('.jpg') && contains(row.bounds, box)) break;
  }
  return result;
}

// Ship the small survey index inside the lazy compositor. No work on the
// home screen, and no six-request dependency before fetching the first tile.
export function rasterCatalog(): Raster[] {
  return [...regional, ...boroughs, ...aerial.filter(r => r.id !== 'nyc-context' || !boroughs.length),
    ...approach, ...photos.filter(r => r.tier === 'metro'), ...photos.filter(r => r.tier === 'core'), ...streets,
    // Feathered, north-up projection of PASCO's mesh, 180 m each side of
    // the crossing. Use the existing imagery worker only at local scale.
    { id: 'shibuya-2014', url: '/earth/scans/shibuya/approach-v1.webp', min: 13, geographic: true, max: 16,
      bounds: [139.698572, 35.657878, 139.702548, 35.661122] },
  ] as Raster[];
}

type Photo = ImageBitmap | HTMLImageElement;
type Entry = { promise: Promise<Photo>; users: number; bytes: number };
type Surface = OffscreenCanvas | HTMLCanvasElement;
export function compositor(maxBytes: number, signal: AbortSignal, catalog = rasterCatalog()) {
  const cache = new Map<string, Entry>();
  let bytes = 0;
  function trim() {
    for (const [path, item] of cache) {
      if (bytes <= maxBytes && !signal.aborted) break;
      if (item.users) continue;
      bytes -= item.bytes;
      cache.delete(path);
      void item.promise.then(image => { if ('close' in image) image.close(); }, () => {});
    }
  }
  signal.addEventListener('abort', trim, { once: true });

  async function decode(path: string) {
    const response = await fetch(earthAsset(path), { signal });
    if (!response.ok) throw Error(path);
    const blob = await response.blob();
    if (typeof createImageBitmap !== 'undefined') {
      if (path.startsWith('/earth/streets/') && maxBytes < 32 * 1024 ** 2) {
        try { return await createImageBitmap(blob, { resizeWidth: 1280, resizeHeight: 1280 }); }
        catch { /* Older WebKit versions only support the base overload. */ }
      }
      return createImageBitmap(blob);
    }
    const image = new Image();
    const url = URL.createObjectURL(blob);
    try {
      image.src = url;
      await image.decode();
      return image;
    } finally { URL.revokeObjectURL(url); }
  }

  async function draw(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    piece: Piece, pixelX: (lng: number) => number, pixelY: (lat: number) => number) {
    const { url, bounds: [w, s, e, n] } = piece;
    let item = cache.get(url);
    if (item) cache.delete(url);
    else item = { promise: decode(url), users: 0, bytes: 0 };
    cache.set(url, item);
    item.users++;
    try {
      const image = await item.promise;
      if (!item.bytes) bytes += item.bytes = image.width * image.height * 4;
      const x = pixelX(w), width = pixelX(e) - x;
      // Reproject larger Mercator images in strips. At building scale a
      // single strip is subpixel accurate. Shared edges use identical rounding.
      const strips = piece.mercator ? Math.max(1, Math.ceil((n - s) * 8)) : 1;
      let y = pixelY(n);
      const h = image.height / strips;
      for (let i = 1; i <= strips; i++) {
        const bottom = pixelY(i === strips ? s : latitude(northing(n) + (northing(s) - northing(n)) * i / strips));
        if (bottom > y) ctx.drawImage(image, 0, (i - 1) * h, image.width, h, x, y, width, bottom - y);
        y = bottom;
      }
    } catch (error) {
      cache.delete(url);
      throw error;
    } finally { item.users--; trim(); }
  }

  return async (tile: Tile, efficient: boolean, canvas: Surface, budget = maxBytes) => {
    if (budget !== maxBytes) { maxBytes = budget; trim(); }
    const layers = patches(catalog, tile, efficient);
    if (!layers.length || signal.aborted) return false;
    const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
    const [w, s, e, n] = extent(tile);
    const x = (lng: number) => Math.round((lng - w) * canvas.width / (e - w));
    const y = (lat: number) => Math.round((n - lat) * canvas.height / (n - s));
    // WebGL ignores unpack-flip for transferred ImageBitmap sources.
    if ('transferToImageBitmap' in canvas) ctx.setTransform(1, 0, 0, -1, 0, canvas.height);
    // Draw front to back, fetching a coarser image only if the cutline
    // leaves transparent pixels. Keep readbacks off the GPU and main thread.
    ctx.globalCompositeOperation = 'destination-over';
    for (const layer of layers) {
      const [left, bottom, right, top] = layer.clip;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x(left), y(top), x(right) - x(left), y(bottom) - y(top));
      ctx.clip();
      // Even if a source fails, let its siblings finish inside this clip.
      // Any remaining holes get filled by the next coarser layer below.
      await Promise.allSettled(layer.pieces.map(piece => draw(ctx, piece, x, y)));
      ctx.restore();
      if (signal.aborted) return false;
      if (layer.pieces.length && !layer.pieces[0].url.startsWith('/earth/streets/')) {
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        let i = 3;
        while (i < data.length && data[i] === 255) i += 4;
        if (i >= data.length) return true;
      }
    }
    return false;
  };
}
