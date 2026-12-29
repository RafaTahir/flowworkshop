// Quarter panel for San Francisco. Only aggregate public rows enter this process.
// node scripts/build-sf-commerce.mjs [--check] [--from-cache <directory>]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import XLSX from 'xlsx';
import { rounded, simplify } from './street-map-utils.mjs';

const output = new URL('../src/features/cities/localMarkets/sfCommerce.json', import.meta.url);
const business = 'g8m3-pdis';
const tax = 'w6qv-daq5';
const shapes = 'j2bu-swwd';
const field = 'neighborhoods_analysis_boundaries';
const code = 'self_reported_naics_code';
const workbook = 'https://www.census.gov/naics/2022NAICS/2022_NAICS_Structure.xlsx';
const firstQuarter = '2024Q3';
const lastQuarter = '2026Q2';
const endExclusive = '2026-07-01';

async function download(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(60000), redirect: 'error' });
  assert.ok(r.ok, 'Download failed ' + r.status);
  return r;
}
async function read(id, options) {
  const query = new URLSearchParams(Object.entries(options).map(([k, v]) => ['$' + k, v]));
  const rows = await (await download('https://data.sf.gov/resource/' + id + '.json?' + query)).json();
  assert.ok(Array.isArray(rows) && rows.length > 0 && rows.length < options.limit);
  return rows;
}
export async function sources(cache) {
  if (cache) return {
    rows: JSON.parse(await readFile(join(cache, 'sf-quarter-source.json'), 'utf8')),
    structure: await readFile(join(cache, 'sf-2022-NAICS.xlsx')),
  };
  const time = "'" + endExclusive + "'";
  const where = field + " IS NOT NULL AND location_start_date < " + time +
    " AND (location_end_date IS NULL OR location_end_date >= " + time + ")" +
    " AND (dba_end_date IS NULL OR dba_end_date >= " + time + ")";
  const aggregate = fields => read(business, {
    select: fields + ', count(distinct ttxid) as n, count(*) as rows, max(data_as_of) as checked',
    group: fields, where, order: fields, limit: 50000,
  });
  const totals = await aggregate(field);
  const detailed = await aggregate(field + ',' + code);
  const quarters = await read(tax, {
    where: "quarter >= '" + firstQuarter + "' AND quarter <= '" + lastQuarter + "'",
    order: 'quarter DESC,area ASC', limit: 5000,
  });
  const map = await read(shapes, { limit: 100 });
  const structure = Buffer.from(await (await download(workbook)).arrayBuffer());
  return { rows: { totals, detailed, quarters, map }, structure };
}

export function validCodes(structure) {
  assert.equal(createHash('sha256').update(structure).digest('hex'),
    '217c9e0d4d74e7517bc288f5f308b73aa0de5ee787976a6dd222412be28ada22',
    'Review the Census classification file before updating codes');
  const book = XLSX.read(structure);
  const table = XLSX.utils.sheet_to_json(book.Sheets['2022 NAICS Structure'], { header: 1 });
  assert.equal(table[2][1], '2022 NAICS Code');
  const codes = new Set();
  for (const [, raw] of table.slice(3)) {
    if (raw === undefined) continue;
    const value = String(raw);
    if (['31-33', '44-45', '48-49'].includes(value)) {
      const [a, b] = value.split('-').map(Number);
      for (let n = a; n <= b; n++) codes.add(String(n));
    } else {
      assert.match(value, /^\d{2,6}$/);
      codes.add(value);
    }
  }
  assert.equal(codes.size, 2129);
  return codes;
}

// Values are cents throughout the generated file. Preserve unpublished figures.
export function cents(value) {
  if (value == null) return null;
  assert.match(value, /^\d+(?:\.\d{1,2})?$/);
  const [whole, decimal = ''] = value.split('.');
  const amount = Number(whole + decimal.padEnd(2, '0'));
  assert.ok(Number.isSafeInteger(amount));
  return amount;
}

function registrations(entry, breakdown, codes) {
  const total = Number(entry.n);
  assert.ok(Number.isSafeInteger(total) && total > 0 && total === Number(entry.rows));
  assert.equal(new Set(breakdown.map(r => r[code])).size, breakdown.length);
  assert.equal(breakdown.reduce((sum, r) => sum + Number(r.n), 0), total, 'Aggregate disagrees with sector rows');
  let missing = 0, unmatched = 0;
  const groups = new Map();
  for (const row of breakdown) {
    const n = Number(row.n);
    assert.ok(Number.isSafeInteger(n) && n > 0 && n === Number(row.rows));
    const value = row[code];
    if (!value) { missing += n; continue; }
    // Do not turn a malformed or deprecated code into a sector by taking
    // just its first two digits. Exact 2022 code or reviewed sector only.
    if (!codes.has(value)) { unmatched += n; continue; }
    const prefix = value.slice(0, 2);
    const group = ['31','32','33'].includes(prefix) ? '31-33' : ['44','45'].includes(prefix) ? '44-45' :
      ['48','49'].includes(prefix) ? '48-49' : prefix;
    groups.set(group, (groups.get(group) || 0) + n);
    // These two subgroups are already in sector 72. Do not add them again.
    if (prefix === '72' && value.length >= 3) {
      const sub = value.slice(0, 3);
      groups.set(sub, (groups.get(sub) || 0) + n);
    }
  }
  const sum = [...groups].filter(([id]) => id !== '721' && id !== '722').reduce((v, [, n]) => v + n, 0);
  assert.equal(total, sum + missing + unmatched);
  assert.ok((groups.get('721') || 0) + (groups.get('722') || 0) <= (groups.get('72') || 0));
  return { total, missing, unmatched, groups: Object.fromEntries([...groups].sort(([a], [b]) => a.localeCompare(b))) };
}

// Compact, locally projected outlines for display. The label point is inside
// the largest rendered part. It is not a business pin, a centroid or a reading.
function project([lon, lat]) {
  return [125 + (lon + 122.436) * 1550 * Math.cos(37.77 * Math.PI / 180), 130 - (lat - 37.77) * 1550];
}
function area(ring) {
  return Math.abs(ring.slice(1).reduce((sum, [x, y], i) => sum + x * ring[i][1] - y * ring[i][0], 0));
}
function interior(poly) {
  const ys = poly[0].map(p => p[1]);
  const bottom = Math.min(...ys), top = Math.max(...ys);
  // Scanline intervals alternate land and gaps, including holes.
  let best = 0, label = null;
  for (let i = 1; i < 50; i++) {
    const y = bottom + (top - bottom) * i / 50;
    const crossings = poly.flatMap(ring => ring.slice(1).flatMap(([x, b], j) => {
      const [start, a] = ring[j];
      return (b > y) === (a > y) ? [] : [start + (x - start) * (y - a) / (b - a)];
    })).sort((a, b) => a - b);
    assert.equal(crossings.length % 2, 0);
    for (let j = 1; j < crossings.length; j += 2) {
      const quality = Math.min(crossings[j] - crossings[j - 1], 2 * (y - bottom), 2 * (top - y));
      if (quality > best) {
        best = quality;
        label = [(crossings[j - 1] + crossings[j]) / 2, y];
      }
    }
  }
  assert.ok(label && label[0] >= 35 && label[0] <= 215 && label[1] > 20 && label[1] < 234);
  return label.map(v => rounded(v, 1));
}

function draw(geometry) {
  assert.equal(geometry.type, 'MultiPolygon');
  const polys = geometry.coordinates.map(p => p.map(ring =>
    simplify(ring.map(project)).map(point => point.map(n => rounded(n, 1))))
    .filter(r => r.length >= 4 && area(r) > 0)).filter(p => p.length)
    .sort((a, b) => area(b[0]) - area(a[0]));
  const path = polys.flatMap(p => p.map(r => 'M' + r.map(pt => pt.join(',')).join(' ') + 'Z')).join('');
  assert.ok(path);
  return { path, xy: interior(polys[0]) };
}

// Verify each guide's example parking coordinate independently of the
// wider sales-tax reporting name. Columbus Avenue runs along a boundary.
function insideRing([x, y], ring) {
  let inside = false;
  for (let i = 1; i < ring.length; i++) {
    const [a, b] = ring[i - 1], [c, d] = ring[i];
    if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) inside = !inside;
  }
  return inside;
}

export function guideCheck(guide, map) {
  const byArea = map.map(f => f.nhood);
  const exceptions = { Castro: 'Castro/Upper Market', 'Cow Hollow': 'Marina' };
  return Object.fromEntries(guide.places.map(([name, lat, lon]) => {
    const point = [lon, lat];
    const matched = map.filter(f => f.the_geom.coordinates.some(([outer, ...holes]) =>
      insideRing(point, outer) && !holes.some(h => insideRing(point, h))));
    const reporting = exceptions[name] ?? name;
    assert.ok(byArea.includes(reporting));
    assert.equal(matched.length, 1, 'Review guide point for ' + name);
    const pin = matched[0].nhood;
    assert.equal(pin, name === 'North Beach' ? 'Chinatown' : reporting, 'Review guide vs reporting area for ' + name);
    return [name, { reporting, pin }];
  }));
}

const sourceDay = stamps => {
  const dates = new Set(stamps);
  assert.equal(dates.size, 1, 'Data refreshed mid-download. Try again.');
  const [stamp] = dates;
  assert.match(stamp, /^\d{4}-\d\d-\d\dT/);
  return stamp.slice(0, 10);
};

export function compile({ rows: { totals, detailed, quarters, map }, structure }) {
  const codes = validCodes(structure);
  const taxDate = sourceDay(quarters.map(t => t.data_as_of));
  const registrationDate = sourceDay([...totals, ...detailed].map(t => t.checked));
  const labels = [...new Set(quarters.map(q => q.quarter))].sort();
  assert.equal(labels.length, 8);
  assert.equal(labels[0], firstQuarter);
  assert.equal(labels.at(-1), lastQuarter);
  assert.equal(quarters.length, 8 * 41);
  assert.equal(totals.length, 41);
  assert.equal(map.length, 41);
  const names = totals.map(t => t[field]);
  assert.equal(new Set(names).size, 41);
  assert.ok(detailed.every(row => names.includes(row[field])));
  assert.ok(quarters.every(q => q.area_type === 'Neighborhood' && names.includes(q.area.replaceAll('-', '/'))));
  const areas = totals.map(entry => {
    const name = entry[field];
    const shape = map.find(f => f.nhood === name);
    assert.ok(shape, 'Missing DataSF outline for ' + name);
    const history = labels.map(label => {
      const found = quarters.filter(q => q.area === name.replaceAll('/', '-') && q.quarter === label);
      assert.equal(found.length, 1, 'Duplicate or missing quarter for ' + name);
      return cents(found[0].amount);
    });
    const inventory = registrations(entry, detailed.filter(r => r[field] === name), codes);
    return { name, ...draw(shape.the_geom), history, ...inventory };
  }).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return { taxDate, registrationDate, labels, areas };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const idx = process.argv.indexOf('--from-cache');
  const source = await sources(idx === -1 ? undefined : process.argv[idx + 1]);
  const data = compile(source);
  const guide = JSON.parse(await readFile(new URL('../src/features/cities/localMarkets/us.json', import.meta.url), 'utf8'));
  const { areas, ...info } = data;
  info.guide = guideCheck(guide['san-francisco'], source.rows.map);
  const body = JSON.stringify(info).slice(0, -1) + ',"areas":[\n' + areas.map(a => JSON.stringify(a)).join(',\n') + '\n]}\n';
  if (process.argv.includes('--check')) {
    assert.equal(body, (await readFile(output, 'utf8')).replaceAll('\r\n', '\n'), 'Review revised DataSF rows and dates');
  } else await writeFile(output, body);
  console.log(info.taxDate, 'tax ·', info.registrationDate, 'registration release ·',
    areas.length, 'areas ·', areas.reduce((n, area) => n + area.total, 0), 'registered locations');
}
