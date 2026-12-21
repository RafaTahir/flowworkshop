// Weekly OpenFreeMap edition · © OpenMapTiles · © OpenStreetMap contributors (ODbL).
// See docs/local-markets.md. The client receives aggregates only, never vector tiles.
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import { cityFeed } from '../server/marketFeeds/cityFeed.js';

const root = 'https://tiles.openfreemap.org/planet';
const n = 2 ** 14;
const rad = Math.PI / 180;
const radius = 350;
const radiusDegrees = (radius + 2) / 111195;
const tileX = lon => Math.floor((lon + 180) / 360 * n);
const tileY = lat => Math.floor((1 - Math.asinh(Math.tan(lat * rad)) / Math.PI) * n / 2);
const classes = new Map([
  ['restaurant', 'cafe', 'bar', 'fast_food', 'beer', 'ice_cream', 'bakery'],
  ['shop', 'grocery', 'clothing_store', 'alcohol_shop', 'pharmacy'],
  ['lodging'],
  ['bank', 'money_transfer', 'bureau_de_change'],
].flatMap((group, index) => group.map(key => [key, index])));

export function tileKeys(lat, lon) {
  const delta = radiusDegrees / Math.cos((Math.abs(lat) + radiusDegrees) * rad);
  const keys = [];
  for (let x = tileX(lon - delta); x <= tileX(lon + delta); x++) {
    for (let y = tileY(lat + radiusDegrees); y <= tileY(lat - radiusDegrees); y++) keys.push([x, y]);
  }
  return keys;
}

function metres(a, b, lat, lon) {
  const h = Math.sin((lat - a) * rad / 2) ** 2 + Math.cos(lat * rad) * Math.cos(a * rad) * Math.sin((lon - b) * rad / 2) ** 2;
  return 12742017.6 * Math.asin(Math.sqrt(h));
}

export function aggregate([area, lat, lon], points) {
  const seen = new Map();
  for (const p of points) {
    const distance = metres(lat, lon, p.lat, p.lon);
    if (distance <= radius && !seen.has(p.id)) seen.set(p.id, { ...p, distance });
  }
  // An empty map crop is not evidence of zero businesses.
  if (!seen.size) return { area, values: null };
  const groups = [[], [], [], []];
  for (const p of seen.values()) {
    const index = classes.get(p.category);
    if (index !== undefined) groups[index].push(p);
  }
  const values = groups.map(group => {
    const names = new Set();
    for (const p of group.sort((a, b) => a.distance - b.distance)) {
      if (p.name) names.add(p.name);
      if (names.size === 3) break;
    }
    return { count: group.length, names: [...names] };
  });
  return { area, values };
}

async function readTile(url, [x, y], signal) {
  const response = await fetch(url + '/14/' + x + '/' + y + '.pbf', { signal, redirect: 'error' });
  if (!response.ok) throw Error('Tile unavailable');
  const raw = new Uint8Array(await response.arrayBuffer());
  if (raw.length > 5500000) throw Error('Large tile');
  const layer = new VectorTile(new Pbf(raw)).layers.poi;
  if (!layer) return [];
  const points = [];
  for (let i = 0; i < layer.length; i++) {
    const f = layer.feature(i);
    if (f.type !== 1 || !Number.isSafeInteger(f.id)) continue;
    const p = f.loadGeometry()[0]?.[0];
    if (!p) continue;
    const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + p.y / f.extent) / n))) / rad;
    const lon = (x + p.x / f.extent) / n * 360 - 180;
    const name = f.properties.name || f.properties['name:en'];
    points.push({ id: f.id, category: f.properties.class, lat, lon,
      name: typeof name === 'string' ? name.trim().slice(0, 76) : '' });
  }
  return points;
}

export async function competition({ places, now, signal }, getTile = readTile) {
  const meta = await fetch(root, { signal, redirect: 'error' });
  if (!meta.ok) throw Error('No edition');
  const template = (await meta.json()).tiles?.[0];
  const path = typeof template === 'string' && /^https:\/\/tiles\.openfreemap\.org\/planet\/((\d{4})(\d\d)(\d\d)_[\w-]+)\/\{z\}\/\{x\}\/\{y\}\.pbf$/.exec(template);
  if (!path) throw Error('Unrecognised tile URL');
  const edition = [path[2], path[3], path[4]].join('-');
  const age = now - Date.parse(edition);
  if (!(age >= 0 && age < 35 * 86400000) || new Date(edition).toISOString().slice(0, 10) !== edition) throw Error('Stale map');

  const tiles = new Map();
  const footprints = places.map(([, lat, lon]) => tileKeys(lat, lon).map(tile => {
    const key = tile.join('/');
    if (!tiles.has(key)) tiles.set(key, tile);
    return key;
  }));
  const queue = [...tiles.entries()];
  const data = new Map();
  async function worker() {
    while (queue.length && !signal.aborted) {
      const [key, tile] = queue.shift();
      try {
        data.set(key, await getTile(root + '/' + path[1], tile, signal));
      } catch { /* Exclude every footprint depending on this tile. */ }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, queue.length) }, worker));
  const areas = footprints.map((keys, index) => keys.every(key => data.has(key)) ?
    aggregate(places[index], keys.flatMap(key => data.get(key))) : { area: places[index][0], values: null });
  if (!data.size) throw Error('Map unavailable');
  return { edition, areas, partial: data.size < tiles.size, attribution: 'OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors',
    license: 'https://opendatacommons.org/licenses/odbl/1-0/' };
}

export default cityFeed(competition, 86400);
