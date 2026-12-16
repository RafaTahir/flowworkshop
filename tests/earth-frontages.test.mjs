import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { cityScenes, distanceToBounds, minRange } from '../src/lib/earthView.ts';
import { featuredBuilding } from '../src/lib/featuredBuilding.ts';

const catalog = JSON.parse(readFileSync('src/data/earthFrontages.json', 'utf8'));

const sources = 'tools/earth/frontages/';
const output = 'public/earth/frontages/';
const rows = readdirSync(sources).filter(file => file.endsWith('.json'))
  .flatMap(file => JSON.parse(readFileSync(sources + file, 'utf8').replace(/^\uFEFF/, '')));
const ids = cityScenes.map(scene => scene.id).sort();
const materials = ['san-francisco', 'toronto', 'sydney', 'auckland', 'brick', 'stone', 'sao-paulo', 'tokyo'];
const credits = readFileSync(output + 'credits.html', 'utf8');
test('each building shortcut stays in its own scene and honors local orbit clearance', () => {
  for (const scene of cityScenes) {
    const { name, view } = featuredBuilding(scene.id);
    assert.equal(name, catalog.cities[scene.id].name);
    assert.ok(Number.isFinite(view.bearing) && Math.abs(view.bearing) <= 180);
    assert.ok(view.range >= minRange(view) && view.range < scene.arrival.range, scene.id);
    assert.equal(distanceToBounds(view, scene.bounds), 0, scene.id);
  }
  assert.equal(featuredBuilding('brooklyn'), undefined);
});

const escapeHtml = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');

test('all 24 cities and shared photographic samples have individual source and licence credits', () => {
  assert.equal(ids.length, 24);
  assert.deepEqual(rows.filter(row => row.city).map(row => row.city).sort(), ids);
  assert.deepEqual(rows.filter(row => !row.city).map(row => row.file).sort(), ['brick', 'stone']);
  assert.deepEqual(Object.keys(catalog.cities).sort(), ids);
  assert.equal(new Set(rows.map(row => row.source)).size, rows.length);

  const articles = credits.match(/<article>[\s\S]*?<\/article>/g);
  assert.equal(articles.length, rows.length);
  for (const row of rows) {
    const key = row.city ?? row.file;
    assert.match(row.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:.+\.jpe?g$/i, key);
    const by = /^CC (BY(?:-SA)?) (2\.0|2\.5|3\.0|4\.0)$/.exec(row.license);
    if (!by) assert.match(row.license, /^CC0(?: 1\.0)?$/, key);
    assert.equal(row.licenseUrl, 'https://creativecommons.org/' +
      (by ? 'licenses/' + by[1].toLowerCase() + '/' + by[2] : 'publicdomain/zero/1.0') + '/', key);
    const article = articles.find(html => html.includes('href="' + escapeHtml(row.source) + '"'));
    assert.ok(article, key);
    assert.ok(article.includes('href="' + row.licenseUrl + '">' + row.license + '</a>'), key);
    for (const value of [row.building, row.author, ...(row.city ? [row.note] : [])]) {
      assert.ok(value?.trim() && article.includes(escapeHtml(value)), key);
    }
    assert.ok([row.columns, row.floors].every(n => Number.isInteger(n) && n > 0), key);
    assert.equal(row.quad.length, 4, key);
    row.quad.forEach(([x, y], i, quad) => {
      assert.ok([x, y].every(n => Number.isFinite(n) && n >= 0), key);
      const [a, b] = quad[(i + 1) % 4], [c, d] = quad[(i + 2) % 4];
      assert.ok((a - x) * (d - y) > (b - y) * (c - x), key + ' needs a convex clockwise crop');
    });
  }
});

function footprint(row) {
  const { city, indices } = row;
  if (city === 'new-york') {
    // The pilot uses NYC BINs and geographic vertices instead of Overture indices.
    assert.equal(row.bin, '1088469');
    assert.equal(row.outline.length, 4);
    const origin = [-74.0035, 40.70925], scale = [84552, 111048];
    const points = row.outline.map(pair => pair.map((n, i) => (n - origin[i]) * scale[i]));
    return { origin, scale, points, bottom: 60, top: 417 };
  }
  const path = 'public/earth/world-buildings/' + city + '/outlines.json.gz';
  const { originLonLat: origin, metresPerDegree: scale, outlines } = JSON.parse(gunzipSync(readFileSync(path)));
  assert.ok(indices.length && new Set(indices).size === indices.length, city);
  const parts = indices.map(i => {
    assert.ok(Number.isInteger(i) && outlines[i], city + ' outline ' + i);
    const [rings, low, high] = outlines[i];
    assert.ok(rings[0].length >= 3 && high > low, city + ' section ' + i);
    return { points: rings[0], low, high };
  });
  return { origin, scale, points: parts.flatMap(p => p.points),
    bottom: Math.min(...parts.map(p => p.low)), top: Math.max(...parts.map(p => p.high)) };
}

test('each compiled wall mask covers its own city footprint and matches its height range', () => {
  for (const { id, bounds } of cityScenes) {
    const row = rows.find(r => r.city === id);
    const data = catalog.cities[id];
    const { origin, scale, points, bottom, top } = footprint(row);
    assert.equal(data.name, row.building, id);
    assert.equal(distanceToBounds(data, bounds), 0, id);
    assert.deepEqual(data.panel.slice(0, 2), [row.columns, row.floors], id);
    assert.ok(Math.abs(data.panel[2] - bottom) <= .051 && Math.abs(data.panel[3] - top) <= .051, id);

    // The shader uses east and south in metres. The compiler pads each side by 3 m.
    const x = points.map(p => p[0]), y = points.map(p => -p[1]);
    const west = Math.min(...x), north = Math.min(...y);
    const expected = [west - 3, north - 3, Math.max(...x) - west + 6, Math.max(...y) - north + 6];
    assert.equal(data.rect.length, 4, id);
    expected.forEach((n, i) => assert.ok(Math.abs(data.rect[i] - n) < .02, id + ' mask edge ' + i));
    const east = (data.lng - origin[0]) * scale[0], south = (origin[1] - data.lat) * scale[1];
    assert.ok(east >= west && east <= Math.max(...x) && south >= north && south <= Math.max(...y), id);
  }
});

test('shared samples and city WebPs match the shader layout and stay small for phones', () => {
  assert.deepEqual(catalog.materials, materials.map(key => {
    const row = rows.find(r => (r.city ?? r.file) === key);
    return [row.columns, row.floors];
  }));
  assert.ok(credits.includes(materials.join(', ')));
  const assets = [...ids, 'district'].map(id => id + '.webp').sort();
  assert.deepEqual(readdirSync(output).filter(name => name.endsWith('.webp')).sort(), assets);
  for (const file of assets) {
    const bytes = readFileSync(output + file);
    const shared = file === 'district.webp';
    assert.ok(bytes.length > 1024 && bytes.length <= (shared ? 192 : 64) * 1024, file);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', file);
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, file);
    assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8 ', file);
    const size = bytes.readUInt32LE(16);
    assert.equal(20 + size + size % 2, bytes.length, file);
    assert.equal(bytes.toString('hex', 23, 26), '9d012a', file);
    assert.equal(bytes.readUInt16LE(26) & 0x3fff, shared ? 1024 : 512, file);
    assert.equal(bytes.readUInt16LE(28) & 0x3fff, shared ? 512 : 256, file);
  }
});
