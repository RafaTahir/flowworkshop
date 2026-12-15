import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

globalThis.self = globalThis;
const { buildBlock } = await import('../../../src/components/boroughBlocks.worker.ts');
const dir = fileURLToPath(new URL('../../../public/earth/boroughs/', import.meta.url));
const data = JSON.parse(readFileSync(dir + 'index.json'));
const targets = JSON.parse(readFileSync(new URL('../../../src/data/earthDestinations.json', import.meta.url)));
const { facades, cells, records, skipped, buildings, boroughs } = data;
assert.equal(cells.length, new Set(cells.map(cell => cell.id)).size);
assert.equal(buildings + skipped.pilot, records);
assert.equal(buildings, Object.values(boroughs).reduce((a, b) => a + b));
assert.equal(Object.keys(boroughs).length, 5);
for (const count of Object.values(boroughs)) assert.ok(count > 40000);
const validator = process.env.FLOW_GLTF_VALIDATOR && createRequire(import.meta.url)(process.env.FLOW_GLTF_VALIDATOR);
const samples = new Set();
for (const key of ['midtown', 'brooklyn', 'bronx', 'queens', 'staten-island']) {
  const { lat, lng } = targets[key];
  const distance = c => Math.hypot((lat - c.lat) * 111000, (lng - c.lng) * 84500);
  const nearest = cells.reduce((a, b) => distance(a) < distance(b) ? a : b);
  assert.ok(distance(nearest) < 1100, key + ' covered');
  samples.add(nearest);
}
samples.add(cells.reduce((a, b) => a.points > b.points ? a : b));
samples.add(cells.reduce((a, b) => a.high > b.high ? a : b));

let total = 0;
let triangles = 0;
for (const cell of cells) {
  assert.ok(/^\d+-\d+$/.test(cell.id));
  assert.ok(cell.lng > -74.28 && cell.lng < -73.68 && cell.lat > 40.48 && cell.lat < 40.93);
  assert.ok(cell.points > 0 && cell.high > 0 && cell.high < 550);
  const file = readFileSync(dir + cell.id + '.bin');
  total += file.length;
  const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
  const glb = await buildBlock({ cell, bytes, facades }).arrayBuffer();
  const header = new Uint32Array(glb, 0, 5);
  assert.equal(header[0], 0x46546c67);
  assert.equal(header[2], glb.byteLength);
  const model = JSON.parse(new TextDecoder().decode(new Uint8Array(glb, 20, header[3])));
  const base = 28 + header[3];
  assert.equal(model.buffers[0].byteLength + base, glb.byteLength);
  assert.equal(model.accessors[0].max[1], Math.fround(cell.high));
  const vertexCount = model.accessors[0].count;
  const indexData = new Uint32Array(glb, base + model.bufferViews[3].byteOffset, cell.indices + 6 * cell.points);
  for (const index of indexData) if (index >= vertexCount) throw Error('Bad triangle in ' + cell.id);
  triangles += indexData.length / 3;
  if (validator && samples.has(cell)) {
    const report = await validator.validateBytes(new Uint8Array(glb));
    const issues = report.issues.messages.filter(item => item.severity <= 1);
    assert.deepEqual(issues, [], cell.id + ' ' + JSON.stringify(issues.slice(0, 3)));
    console.log('Khronos glTF validation passed', cell.id, 'vertices', vertexCount);
  }
}
assert.ok(total < 75_000_000);
console.log({ cells: cells.length, buildings, total, triangles });
