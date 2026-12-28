// Refresh deliberately after reviewing changes to the survey and its methodology.
// node scripts/build-sydney-streets.mjs [--check] [--from-cache <source directory>]
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const base = 'https://services1.arcgis.com/cNVyNtjGVZybOQWZ/arcgis/rest/services/';
const output = new URL('../src/features/cities/localMarkets/sydneyStreets.json', import.meta.url);
const datasets = {
  hours: ['8300b036131d4c98b760cba20207e7fc', 'Walking_count_surveys'],
  pts: ['318c979731e54cb187349d034e1defad', 'WalkingCountSites'],
  villages: ['2f7c3a0825004a6aa07c17ded2ad0c1d', 'CityVillages'],
};
const licence = 'https://creativecommons.org/licenses/by/4.0/';
const rounds = ['March', 'October'].flatMap(month =>
  ['Weekday', 'Weekend'].map(day => ({ month, day, filter: '2026 - ' + day + ' - ' + month })));
const fields = Array.from({ length: 18 }, (_, i) => 'Time_' + String(i + 6).padStart(2, '0') + '00');

async function read(name, url, cache) {
  if (cache) return JSON.parse(await readFile(join(cache, 'sy-' + name + '.json'), 'utf8'));
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
  assert.ok(response.ok, name + ' HTTP ' + response.status);
  const data = await response.json();
  assert.ok(!data.error, name + ' ' + data.error?.message);
  return data;
}

export async function sources(cache) {
  const tables = {};
  for (const [name, [id, service]] of Object.entries(datasets)) {
    const url = base + service + '/FeatureServer';
    const item = await read(id, 'https://www.arcgis.com/sharing/rest/content/items/' + id + '?f=json', cache);
    assert.equal(item.id, id);
    assert.equal(item.owner, 'cityofsydneyspatial');
    assert.equal(item.accessInformation, 'City of Sydney');
    assert.equal(item.url, url);
    assert.ok(item.licenseInfo.includes(licence), 'Review licence of ' + name);
    const query = new URLSearchParams(name === 'hours'
      ? { f: 'json', where: 'Year=2026', outFields: '*', resultRecordCount: '1300' }
      : { f: 'json', outFields: '*', where: '1=1', outSR: '4326', returnGeometry: 'true' });
    tables[name] = await read(name, url + '/0/query?' + query, cache);
  }
  return tables;
}

// Use original WGS84 rings for membership. Only simplify afterwards for the small locator map.
function inside([x, y], ring) {
  let within = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) within = !within;
  }
  return within;
}

function project([lon, lat]) {
  assert.ok(Number.isFinite(lon) && Number.isFinite(lat) && Math.abs(lon - 151.204) < .05 &&
    Math.abs(lat + 33.889) < .05, 'Unexpected Sydney coordinates');
  return [125 + (lon - 151.204) * Math.cos(33.889 * Math.PI / 180) * 3000, 130 - (lat + 33.889) * 3000];
}

// Simplify each display ring within half a viewBox unit. Never infer locations from this path.
function simplify(points) {
  const [x, y] = points[0];
  const dx = points.at(-1)[0] - x, dy = points.at(-1)[1] - y;
  const len2 = dx * dx + dy * dy;
  let max = .5, index = -1;
  for (let i = 1; i < points.length - 1; i++) {
    const u = points[i][0] - x, v = points[i][1] - y;
    const f = len2 ? Math.max(0, Math.min(1, (u * dx + v * dy) / len2)) : 0;
    const distance = Math.hypot(u - dx * f, v - dy * f);
    if (distance > max) { index = i; max = distance; }
  }
  return index === -1 ? [points[0], points.at(-1)] :
    simplify(points.slice(0, index + 1)).slice(0, -1).concat(simplify(points.slice(index)));
}

const rounded = (n, places) => Number(n.toFixed(places));
const label = s => s.trim().replace(/\s+/g, ' ').replace(/\bSt\b/g, 'Street');

export function compile({ hours, pts, villages }) {
  for (const source of [hours, pts, villages]) {
    assert.ok(!source.exceededTransferLimit && source.features?.length, 'Incomplete source');
  }
  for (const layer of [pts, villages]) assert.equal(layer.spatialReference.wkid, 4326);
  assert.equal(villages.features.length, 10);
  const areas = villages.features.map(({ attributes: a, geometry: g }) => {
    assert.equal(g.rings.length, 1);
    const ring = g.rings[0];
    const path = simplify(ring.map(project)).map(p => p.map(n => rounded(n, 1)).join(',')).join(' ');
    return { code: a.Code, name: a.Name, path: 'M' + path + 'Z', ring };
  }).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  assert.equal(new Set(areas.map(a => a.code)).size, areas.length);
  const points = new Map(pts.features.map(p => [p.attributes.Site_ID, p]));
  assert.equal(points.size, pts.features.length, 'Duplicate location ID');
  const rows = new Map();
  for (const { attributes: a } of hours.features) {
    assert.ok(Number.isSafeInteger(a.SiteID) && a.Year === 2026 && a.Location.trim() && a.Description.trim());
    const round = rounds.findIndex(r => r.filter === a.DateFilter && r.day.toLowerCase() === a.Period);
    assert.ok(round >= 0, 'Unexpected survey date');
    const values = fields.map(field => a[field]);
    assert.ok(values.every(n => Number.isSafeInteger(n) && n >= 0), 'Missing or invalid hour');
    assert.equal(values.reduce((sum, n) => sum + n, 0), a.TotalCount, 'Hourly and day totals disagree');
    const site = rows.get(a.SiteID) ?? { id: a.SiteID, name: a.Location.trim(), description: a.Description.trim(), counts: [] };
    assert.equal(site.name, a.Location.trim(), 'Street changed between surveys');
    assert.equal(site.description, a.Description.trim(), 'Block changed between surveys');
    assert.equal(site.counts[round], undefined, 'Duplicate survey');
    site.counts[round] = values;
    rows.set(site.id, site);
  }
  assert.equal(rows.size, 125);
  const sites = [...rows.values()].sort((a, b) => a.id - b.id);
  for (const site of sites) {
    assert.ok(rounds.every((_, i) => site.counts[i]), 'Incomplete survey at site ' + site.id);
    const location = points.get(site.id);
    if (!location) continue;
    const { attributes: a, geometry: { x, y } } = location;
    assert.equal(label(site.name), label(a.Location), 'Different street at ' + site.id);
    assert.equal(label(site.description), label(a.SiteDescription), 'Different block at ' + site.id);
    site.point = [rounded(y, 7), rounded(x, 7)];
    site.xy = project([x, y]).map(n => rounded(n, 2));
    const matches = areas.filter(area => inside([x, y], area.ring));
    if (matches.length === 1) site.area = matches[0].code;
  }
  // Coverage changes call for reviewing the join, annotations and entry points.
  assert.equal(sites.filter(s => s.point).length, 115);
  assert.equal(sites.filter(s => s.area).length, 112);
  return {
    checked: '2026-12-28',
    publisher: 'City of Sydney', licence,
    method: 'https://www.cityofsydney.nsw.gov.au/public-health-safety-programs/walking-counts',
    links: Object.fromEntries(Object.entries(datasets).map(([key, [id]]) =>
      [key, 'https://www.arcgis.com/home/item.html?id=' + id])),
    rounds: rounds.map(r => r.month + ' 2026 · ' + r.day),
    areas: areas.map(({ code, name, path }) => ({ code, name, path })), sites,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const index = process.argv.indexOf('--from-cache');
  if (index !== -1) assert.ok(process.argv[index + 1], 'Specify a source directory');
  const data = compile(await sources(index < 0 ? undefined : process.argv[index + 1]));
  const { areas, sites, ...header } = data;
  const list = rows => '[\n' + rows.map(row => JSON.stringify(row)).join(',\n') + '\n]';
  const content = JSON.stringify(header).slice(0, -1) + ',\n"areas":' + list(areas) + ',\n"sites":' + list(sites) + '}\n';
  if (process.argv.includes('--check')) assert.equal(content, (await readFile(output, 'utf8')).replaceAll('\r\n', '\n'), 'Snapshot changed');
  else await writeFile(output, content);
  console.log(sites.length + ' sites · ' + areas.length + ' village areas · 9,000 published hours · ' + Buffer.byteLength(content) + ' bytes');
}
