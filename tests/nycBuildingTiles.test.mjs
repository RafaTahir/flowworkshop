import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

// Load the bundled Node distribution so one test does not parse all engine source files.
const { Cartesian3, Cartographic, Math: CesiumMath, Matrix4 } = createRequire(import.meta.url)('cesium');

const base = new URL('../public/earth/nyc/buildings/', import.meta.url);
const { root, extras } = JSON.parse(readFileSync(new URL('tileset.json', base)));
const transform = Matrix4.fromArray(root.transform);

function mesh(tile) {
  const bytes = readFileSync(new URL(tile.content.uri, base));
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(4), 2);
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  const end = 20 + bytes.readUInt32LE(12);
  const doc = JSON.parse(bytes.toString('utf8', 20, end));
  const start = end + 8;
  assert.equal(bytes.readUInt32LE(end) + start, bytes.length);
  assert.equal(doc.buffers.length, 1);
  assert.equal(doc.buffers[0].byteLength + start, bytes.length);
  assert.ok(!doc.buffers[0].uri);
  for (const image of doc.images) {
    assert.ok(doc.bufferViews[image.bufferView] && !image.uri, 'textures must be local to each tile');
  }
  assert.ok(doc.images.some(image => image.mimeType === 'image/jpeg'), 'missing aerial roofs');
  function floats(index) {
    const accessor = doc.accessors[index];
    assert.equal(accessor.componentType, 5126);
    const view = doc.bufferViews[accessor.bufferView];
    return new Float32Array(bytes.buffer, bytes.byteOffset + start + view.byteOffset, view.byteLength / 4);
  }
  return { doc, floats, size: bytes.length };
}

test('NYC additive geometry stays within its delivery budget and all roofs use the local atlas', () => {
  assert.equal(root.refine, 'ADD');
  assert.ok(extras.buildingCount > 4000);
  let bytes = 0;
  let triangles = 0;
  for (const tile of [root, ...root.children]) {
    assert.match(tile.content.uri, /^(?:skyline|district-\d+-\d+)\.glb$/);
    const { doc, size, floats } = mesh(tile);
    bytes += size;
    const parts = doc.meshes[0].primitives;
    const roof = parts.find(part => doc.materials[part.material].name.includes('roofs'));
    assert.ok(floats(roof.attributes.TEXCOORD_0).every(number => number >= 0 && number <= 1));
    for (const part of parts) triangles += doc.accessors[part.indices].count / 3;
  }
  assert.equal(triangles, extras.triangles);
  assert.ok(bytes <= 12_000_000, 'NYC building assets exceeded the pilot budget');
});

test('Cesium reconstructs the WGS84 One World Trade Center position and spire from the GLB', () => {
  const { doc, floats } = mesh(root);
  const steel = doc.meshes[0].primitives.find(part => doc.materials[part.material].name === 'Steel');
  const vertices = floats(steel.attributes.POSITION);
  let tip;
  for (let i = 0; i < vertices.length; i += 3) {
    // Cesium converts Y-up glTF to Z-up before applying the tile transform.
    const local = new Cartesian3(vertices[i], -vertices[i+2], vertices[i+1]);
    const position = Cartographic.fromCartesian(Matrix4.multiplyByPoint(transform, local, new Cartesian3()));
    if (!tip || position.height > tip.height) tip = position;
  }
  assert.ok(Math.abs(tip.height - 1776 * 0.3048) < 0.01);
  assert.ok(Math.abs(CesiumMath.toDegrees(tip.longitude) + 74.01317) < 0.00003);
  assert.ok(Math.abs(CesiumMath.toDegrees(tip.latitude) - 40.71301) < 0.00003);
});
