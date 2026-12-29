// Inspect the newly reviewed survey window and the municipal matches before
// refreshing this catalogue. Do not derive street names from device metadata.
// node scripts/build-berlin-counters.mjs [--check] [--from-cache <directory>]
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { simplify, rounded } from './street-map-utils.mjs';

const countersFile = new URL('../src/features/cities/localMarkets/berlinCounterSites.json', import.meta.url);
const chartFile = new URL('../src/features/cities/localMarkets/berlinAreas.json', import.meta.url);
const origin = 'https://berlin-zaehlt.de/csv/bzm_telraam_';
async function download(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'Flow City Guides (https://flowworkshop.vercel.app)' },
    signal: AbortSignal.timeout(60000), redirect: 'error',
  });
  assert.ok(response.ok, 'Source returned HTTP ' + response.status);
  return response;
}
async function query(layers, params) {
  const root = 'https://gdi.berlin.de/services/wfs/';
  const [service, layer] = layers;
  const url = root + service + '?' + new URLSearchParams({
    service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: service + ':' + layer,
    outputFormat: 'application/json', srsName: 'EPSG:4326', ...params,
  });
  const { totalFeatures, features } = await (await download(url)).json();
  assert.equal(totalFeatures, features.length, 'Incomplete municipal layer');
  return features;
}
async function nearby(points) {
  const boxes = points.map(([x,y]) => 'BBOX(geom,' +
    [x - .0017, y - .001, x + .0017, y + .001].map(n => n.toFixed(6)).join(',') + ",'EPSG:4326')");
  return query(['detailnetz', 'c_strassenabschnitte'], {
    propertyName: 'strassenname,bezirk,stadtteil,geom,gueltig_von',
    cql_filter: boxes.join(' OR '), count: '5000',
  });
}

export function reviewIds(table) {
  const [head, ...rows] = table.trim().split(/\r?\n/);
  assert.ok(head.startsWith('segment_id,date_local,uptime,ped_lft,ped_rgt,ped_total,'));
  const ids = new Set(), seen = new Set();
  for (const row of rows) {
    const [key, time, up, , , value] = row.split(',', 6);
    if (!/^2026-12-(0[1-9]|1\d|2[0-8]) 12:00$/.test(time)) continue;
    assert.ok(/^\d+$/.test(key) && !seen.has(key + time), 'Ambiguous station key');
    seen.add(key + time);
    if (/^\d+$/.test(value) && Number(up) >= .9 && Number(up) <= 1) ids.add(Number(key));
  }
  return ids;
}

export async function sources(cache) {
  const fromCache = name => readFile(join(cache, 'berlin-' + name), 'utf8');
  const table = cache ? await fromCache('2026_12.csv') : await (await download(origin + '2026_12.csv.gz')).text();
  const ids = reviewIds(table);
  const segments = cache ? JSON.parse(await fromCache('segments-clean.json')) :
    (await (await download(origin + 'segments.geojson')).json()).features.map(
      ({ properties: { segment_id: id, timezone: zone }, geometry }) => ({ id, zone, geometry }));
  const selected = segments.filter(s => ids.has(s.id));
  assert.equal(new Set(selected.map(s => s.id)).size, ids.size);
  assert.equal(selected.length, ids.size);
  if (cache) return {
    selected, streets: JSON.parse(await fromCache('detailnetz-expanded.json')),
    districts: JSON.parse(await fromCache('districts.json')),
  };
  const byId = new Map();
  const addresses = selected.flatMap(s => {
    const start = along(s.geometry, 0);
    const length = distance(start, along(s.geometry, 1));
    return length > 100 ? [start, along(s.geometry, .4), along(s.geometry, .85)] : [start];
  });
  for (let i = 0; i < addresses.length; i += 12) {
    const subset = await nearby(addresses.slice(i, i + 12));
    for (const f of subset) byId.set(f.id, f);
  }
  const districts = await query(['alkis_ortsteile', 'ortsteile'], { propertyName: 'nam,geom', count: '150' });
  return { selected, districts, streets: [...byId.values()] };
}

const kmPerLatDegree = 111.195;
const kmPerLonDegree = kmPerLatDegree * Math.cos(52.5 * Math.PI / 180);
function distance(a, b) {
  return Math.hypot((a[0] - b[0]) * kmPerLonDegree, (a[1] - b[1]) * kmPerLatDegree) * 1000;
}
function lineDistance(point, line) {
  let min = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i - 1];
    const a = (line[i][0] - x) * kmPerLonDegree;
    const b = (line[i][1] - y) * kmPerLatDegree;
    const c = (point[0] - x) * kmPerLonDegree;
    const d = (point[1] - y) * kmPerLatDegree;
    const fraction = Math.min(1, Math.max(0, (a * c + b * d) / (a * a + b * b || 1)));
    min = Math.min(min, 1000 * Math.hypot(a * fraction - c, b * fraction - d));
  }
  return min;
}
function along(geometry, fraction) {
  const edges = geometry.coordinates.flatMap(line =>
    line.slice(1).map((to, i) => ({ from: line[i], to, length: distance(line[i], to) })));
  let remaining = edges.reduce((total, { length }) => total + length, 0) * fraction;
  for (const { from, to, length } of edges) {
    if (length && remaining <= length) return from.map((n, i) => n + (to[i] - n) * remaining / length);
    remaining -= length;
  }
  return edges.at(-1).to;
}
function inRing([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) inside = !inside;
  }
  return inside;
}
function neighbourhood(point, areas) {
  return areas.find(f => f.geometry.coordinates.some(([ring,...holes]) =>
    inRing(point, ring) && holes.every(hole => !inRing(point, hole))))?.properties.nam;
}
function roadsByName(features) {
  const roads = new Map();
  for (const { geometry, properties } of features) {
    if (geometry.type !== 'LineString' || !properties.strassenname) continue;
    const key = properties.strassenname;
    if (!roads.has(key)) roads.set(key, []);
    roads.get(key).push({ line: geometry.coordinates, district: properties.bezirk, area: properties.stadtteil });
  }
  return roads;
}

function candidates(segment, roads) {
  const points = [.2,.5,.8].map(f => along(segment.geometry, f));
  return [...roads].map(([name, sections]) => {
    const score = Math.max(...points.map(p => Math.min(...sections.map(s => lineDistance(p,s.line)))));
    const closest = sections.reduce((m,s) => lineDistance(points[1], s.line) < lineDistance(points[1], m.line) ? s : m);
    return { name, score, district: closest.district, area: closest.area };
  }).sort((a,b) => a.score - b.score);
}


function project([lon, lat]) {
  return [125 + (lon - 13.41) * 390 * Math.cos(52.51 * Math.PI / 180), 130 - (lat - 52.51) * 390];
}

function outline(f) {
  assert.equal(f.geometry.type, 'MultiPolygon');
  const path = f.geometry.coordinates.flatMap(poly => poly.map(ring =>
    simplify(ring.map(project)).map(p => p.map(n => rounded(n, 1)).join(','))
  )).filter(line => line.length > 3).map(line => 'M' + line.join(' ') + 'Z').join('');
  assert.ok(path && f.properties.nam);
  return { code: f.properties.nam, path };
}

// Match the entire section, not just the intersection nearest its start.
// A conflicting name on the old Adlershof metadata is intentionally withheld.
export function compile({ selected, districts, streets }) {
  const roads = roadsByName(streets);
  const sites = [], excluded = [];
  assert.equal(selected.length, 50, 'Review changes in the December sample');
  for (const segment of selected) {
    const { id, geometry, zone } = segment;
    assert.ok(Number.isSafeInteger(id) && geometry.type === 'MultiLineString');
    if (zone !== 'Europe/Berlin') {
      excluded.push(id);
      continue;
    }
    const names = [0, .2, .5, .8, 1].map(f => neighbourhood(along(geometry, f), districts));
    const area = names[0];
    const [match, next] = candidates(segment, roads);
    // Skip segments outside city limits, straddling neighbourhood boundaries,
    // or without a close unambiguous corresponding road in the official network.
    if (!area || names.some(name => name !== area) || !match || match.area !== area ||
      match.score > 10 || next.score - match.score < 8) {
      excluded.push(id);
      continue;
    }
    const start = along(geometry, 0);
    const [lon, lat] = start;
    const uncertain = id === 9000001833;
    if (uncertain) assert.equal(match.name, 'Süßer Grund', 'Review the two conflicting street names');
    const name = uncertain ? area : match.name;
    sites.push({
      id, area, district: match.district, name,
      description: (uncertain ? 'Street name uncertain' : area) + ' · Segment ' + (id % 1_000_000),
      point: [rounded(lat, 6), rounded(lon, 6)],
      xy: project(start).map(v => rounded(v, 2)),
    });
  }
  sites.sort((a, b) => a.id - b.id);
  const areas = districts.map(outline).sort((a, b) => a.code.localeCompare(b.code, 'de'));
  assert.equal(areas.length, 97);
  assert.equal(new Set(areas.map(a => a.code)).size, 97);
  assert.equal(sites.length, 34);
  assert.equal(new Set(sites.map(s => s.area)).size, 21);
  assert.equal(new Set(sites.map(s => s.district)).size, 9);
  assert.ok(sites.every(s => s.district && s.name && s.xy[0] >= 35 && s.xy[0] <= 215));
  for (const id of [9000009135, 9000008993, 9000001833]) assert.ok(sites.some(s => s.id === id));
  return { sites, areas, excluded };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const idx = process.argv.indexOf('--from-cache');
  const { sites, areas, excluded } = compile(await sources(idx === -1 ? undefined : process.argv[idx + 1]));
  for (const [file, rows] of [[countersFile, sites], [chartFile, areas]]) {
    const output = '[\n' + rows.map(row => JSON.stringify(row)).join(',\n') + '\n]\n';
    if (process.argv.includes('--check')) {
      assert.equal(output, (await readFile(file, 'utf8')).replaceAll('\r\n', '\n'), 'Review changed Berlin sites');
    } else await writeFile(file, output);
  }
  console.log(sites.length + ' verified segments · ' + areas.length + ' areas · ' + excluded.length + ' sites excluded');
}
