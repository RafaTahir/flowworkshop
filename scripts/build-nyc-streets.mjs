// The separate DOT Excel link currently ends in October 2024. Use the
// agency's newer NYC Open Data release and verify locations independently.
// node scripts/build-nyc-streets.mjs [--check] [--from-cache <source directory>]
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { simplify, rounded } from './street-map-utils.mjs';

const output = new URL('../src/features/cities/localMarkets/nycStreets.json', import.meta.url);
const host = 'https://data.cityofnewyork.us/';
const endpoints = {
  counts: host + 'Transportation/Bi-Annual-Pedestrian-Counts/cqsj-cfgu/about_data',
  method: 'https://www.nyc.gov/html/dot/downloads/pdf/bi-annual-ped-count-readme.pdf',
  locations: host + 'City-Government/NYC-Street-Centerline-CSCL-/inkn-q76z',
  boroughs: host + 'City-Government/Borough-Boundaries/gthc-hcne',
  bridge: 'https://www.nyc.gov/html/dot/html/infrastructure/bridges-harlem.shtml',
};
const fields = ['may26_am', 'may26_pm', 'may26_md', 'sept26_am', 'sept26_pm', 'sept26_md'];

async function request(path) {
  const response = await fetch(host + path, { signal: AbortSignal.timeout(60000) });
  assert.ok(response.ok, 'NYC Open Data HTTP ' + response.status);
  return response.json();
}

export async function sources(cache) {
  const read = (name, path) => cache ? readFile(join(cache, 'nyc-' + name + '.json'), 'utf8').then(JSON.parse) : request(path);
  const metadata = await read('dataset', 'api/views/cqsj-cfgu.json');
  const survey = await read('screens', 'resource/cqsj-cfgu.json?$limit=1000');
  const boundaries = await read('boro', 'resource/gthc-hcne.geojson?$limit=10');
  if (cache) return { metadata, survey, boundaries, streets: await read('centerline') };
  // Restrict the query to the immediate surroundings of published screenlines.
  const segments = new Map();
  for (let i = 0; i < survey.length; i += 12) {
    const where = survey.slice(i, i + 12).map(site => {
      const [x, y] = site.the_geom.coordinates;
      const box = [y + .0036, x - .0048, y - .0036, x + .0048].map(n => n.toFixed(6));
      return 'within_box(the_geom,' + box.join(',') + ')';
    }).join(' OR ');
    const rows = await request('resource/inkn-q76z.json?' + new URLSearchParams({
      $select: 'full_street_name,the_geom,physicalid', $where: where, $limit: '10000',
    }));
    assert.ok(rows.length > 0 && rows.length < 10000, 'Check CSCL pagination');
    for (const row of rows) segments.set(row.physicalid, row);
  }
  return { metadata, survey, boundaries, streets: [...segments.values()] };
}

function project([lon, lat]) {
  assert.ok(lon > -74.28 && lon < -73.65 && lat > 40.47 && lat < 40.94, 'Unexpected NYC coordinates');
  return [125 + (lon + 73.977) * 510 * Math.cos(40.707 * Math.PI / 180), 130 - (lat - 40.707) * 510];
}

function boundary(feature) {
  assert.equal(feature.geometry.type, 'MultiPolygon');
  const paths = feature.geometry.coordinates.flatMap(poly => poly.map(ring =>
    simplify(ring.map(project)).map(p => p.map(n => rounded(n, 1)).join(','))
  )).filter(path => path.length > 3).map(path => 'M' + path.join(' ') + 'Z');
  assert.ok(paths.length);
  return { code: feature.properties.boroname, name: feature.properties.boroname, path: paths.join('') };
}

// A number of published names have lost the letters "nd". Only expand a
// label after checking the specific site and the corresponding CSCL segment.
const corrections = {
  2: ['from_stree', 'Gra Concourse', 'Grand Concourse', 'GRAND CONC'],
  6: ['street_nam', 'Gra Concourse', 'Grand Concourse', 'GRAND CONC'],
  16: ['from_stree', 'Nostra Avenue', 'Nostrand Avenue', 'NOSTRAND AVE'],
  19: ['to_street', 'Uerhill Avenue', 'Underhill Avenue', 'UNDERHILL AVE'],
  25: ['street_nam', 'Gra Street', 'Grand Street', 'GRAND ST'],
  29: ['from_stree', 'Vaerbilt Avenue', 'Vanderbilt Avenue', 'VANDERBILT AVE'],
  30: ['to_street', 'Everit Place', 'Everit Street', 'EVERIT ST'],
  33: ['to_street', 'Vaike Street', 'Van Dyke Street', 'VAN DYKE ST'],
  60: ['street_nam', 'Seco Avenue', 'Second Avenue', '2 AVE'],
  76: ['street_nam', 'Fresh Po Road', 'Fresh Pond Road', 'FRESH POND RD'],
  98: ['from_stree', "50' north of Richmo Terrace", 'Near Richmond Terrace', 'RICHMOND TER'],
  99: ['street_nam', 'Richmo Hill Road', 'Richmond Hill Road', 'RICHMOND HILL RD'],
  114: ['street_nam', 'Wards Isla Bridge', 'Wards Island Bridge', 'E 103 STREET FOOTBRIDGE'],
};

function near([lon, lat], lines, max) {
  return lines?.some(line => line.some(([x, y], i) => {
    if (!i) return false;
    const a = (line[i - 1][0] - lon) * 84300, b = (line[i - 1][1] - lat) * 111195;
    const dx = (x - lon) * 84300 - a, dy = (y - lat) * 111195 - b;
    const t = Math.min(1, Math.max(0, -(a * dx + b * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(a + t * dx, b + t * dy) < max;
  }));
}

// DOT's data dictionary defines 0 as no survey. Do not chart it as zero foot traffic.
export function value(v) {
  if (v == null || v === '0' || v === 0) return null;
  assert.ok(/^\d+$/.test(String(v)) && Number.isSafeInteger(Number(v)) && Number(v) > 0, 'Invalid count');
  return Number(v);
}

function location(source, streets) {
  const { loc, the_geom: { type, coordinates } } = source;
  assert.equal(type, 'Point');
  const id = Number(loc), [lon, lat] = coordinates;
  assert.ok(Number.isSafeInteger(id) && id > 0 && id <= 114);
  const row = { ...source };
  const correct = (field, raw, replacement, road) => {
    assert.equal(row[field], raw, 'Recheck DOT spelling for ' + id);
    assert.ok(near(coordinates, streets.get(road), 135), 'CSCL did not confirm ' + road + ' at ' + id);
    row[field] = replacement;
  };
  if (corrections[id]) correct(...corrections[id]);
  if (id === 33) correct('street_nam', 'VanBrunt Street', 'Van Brunt Street', 'VAN BRUNT ST');
  let description = row.to_street ? row.from_stree + ' to ' + row.to_street : row.from_stree;
  if (id === 31) description = 'Near Bristol Street';
  if (id === 99) {
    // The published cross street cannot be reconciled with the map point.
    assert.equal(row.from_stree, "400' west of Richmo Terrace");
    description = 'Site 99 · Cross street unverified';
  }
  if (description === 'midpoint') description = 'Bridge midpoint';
  const counts = fields.map(field => value(row[field]));
  assert.ok(counts.every(n => id === 26 ? n === null : n !== null), 'Review coverage at ' + id);
  return {
    id, area: row.borough === 'Staten Isla' ? 'Staten Island' : row.borough,
    name: row.street_nam.replace(/\s+/g, ' ').trim(), description, counts,
    ...(id === 99 ? {} : {
      point: [rounded(lat, 7), rounded(lon, 7)], xy: project(coordinates).map(n => rounded(n, 2)),
    }),
  };
}

export function compile({ metadata, survey, boundaries, streets }) {
  assert.equal(metadata.id, 'cqsj-cfgu');
  assert.equal(metadata.attribution, 'Department of Transportation (DOT)');
  assert.equal(survey.length, 114);
  assert.equal(new Set(survey.map(row => Number(row.loc))).size, 114);
  const version = new Date(metadata.rowsUpdatedAt * 1000).toISOString().slice(0, 10);
  assert.equal(version, '2026-11-17', 'Review the new DOT edition');
  const byName = new Map();
  for (const { full_street_name, the_geom } of streets) {
    if (!full_street_name) continue;
    const name = full_street_name.trim().replace(/\s+/g, ' ');
    if (!byName.has(name)) byName.set(name, []);
    byName.get(name).push(...the_geom.coordinates);
  }
  const sites = survey.map(row => location(row, byName)).sort((a, b) => a.id - b.id);
  const areas = boundaries.features.map(boundary).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  assert.deepEqual(areas.map(a => a.name), ['Bronx', 'Brooklyn', 'Manhattan', 'Queens', 'Staten Island']);
  const groups = [...areas.map(area => area.name), 'East River Bridges', 'Harlem River Bridges'];
  assert.deepEqual(groups.map(g => sites.filter(s => s.area === g).length), [8, 26, 36, 25, 5, 5, 9]);
  return { version, links: endpoints, groups, areas, sites };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const idx = process.argv.indexOf('--from-cache');
  const { sites, areas, ...header } = compile(await sources(idx === -1 ? undefined : process.argv[idx + 1]));
  const list = rows => '[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]';
  const content = JSON.stringify(header).slice(0, -1) + ',\n"areas":' + list(areas) + ',\n"sites":' + list(sites) + '}\n';
  if (process.argv.includes('--check')) assert.equal(content, (await readFile(output, 'utf8')).replaceAll('\r\n', '\n'), 'Snapshot changed');
  else await writeFile(output, content);
  console.log(sites.length + ' DOT sites · ' + sites.flatMap(s => s.counts).filter(n => n !== null).length +
    ' counts · ' + Buffer.byteLength(content) + ' bytes');
}
