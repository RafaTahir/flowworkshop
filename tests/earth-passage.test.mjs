import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { fetchScene, routeLength, stride } from '../src/features/street/passageRenderer.ts';

const root = new URL('../public/earth/scans/', import.meta.url);

for (const [quality, count, budget] of [['mobile', 148969, 3200000], ['detail', 355965, 7500000]]) {
  test(quality + ' Artillery Passage scan fits the transfer budget and walking camera', async t => {
    const controller = new AbortController();
    t.mock.method(globalThis, 'fetch', async (path, { signal }) => {
      assert.equal(signal, controller.signal);
      assert.match(path, /^\/earth\/scans\/artillery-(mobile|detail)-v1\.bin\?earthRev=artillery1$/);
      const packed = readFileSync(new URL(path.split('/').pop(), root));
      assert.ok(packed.length <= budget);
      return new Response(packed);
    });
    const bytes = await fetchScene(quality === 'mobile', controller.signal);
    assert.equal(stride, 22);
    assert.equal(bytes.length, stride * count);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    let previous = Infinity;
    let beyond = 0;
    for (let i = 0; i < bytes.length; i += stride) {
      const z = view.getInt16(i + 4, true) / 512;
      assert.ok(z > 0 && z <= previous, 'Depth must be positive and sorted for back-to-front blending');
      previous = z;
      if (z > routeLength) beyond++;
      for (let j = 6; j < 18; j += 2) {
        const bits = view.getUint16(i + j, true);
        assert.ok((bits & 0x7c00) !== 0x7c00, 'Nonfinite half-float');
        if (j === 6 || j === 12 || j === 16) assert.ok(bits < 0x8000, 'Negative variance');
      }
      assert.ok(bytes[i + 21] > 0, 'Fully transparent splat');
    }
    assert.ok(beyond > count * .1 && beyond < count * .99);
  });
}

test('Failed and truncated downloads never reach the renderer', async t => {
  const signal = new AbortController().signal;
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  await assert.rejects(fetchScene(true, signal), /Scan unavailable/);
  fetch.mock.mockImplementation(async () => new Response(gzipSync(new Uint8Array(stride))));
  await assert.rejects(fetchScene(true, signal), /Incomplete scan/);
});

test('Both the app and the standalone data carry attribution', () => {
  for (const file of ['LICENSE.txt', '../credits.html']) {
    const text = readFileSync(new URL(file, root), 'utf8');
    assert.match(text, /David Fletcher/);
    assert.match(text, /superspl\.at\/scene\/f4897475/);
    assert.match(text, /creativecommons\.org\/licenses\/by\/4\.0/);
  }
});
