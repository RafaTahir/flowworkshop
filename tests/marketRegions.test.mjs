import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { releasedCities } from '../src/data/cityReleases.ts';
import { marketRegions, marketRegionPath } from '../src/data/marketRegions.ts';

test('the regional files cover every city once and keep their names on Vercel', async () => {
  const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
  const [world, ...regions] = marketRegions;
  assert.deepEqual(world.ids, releasedCities.map(city => city.id));
  assert.deepEqual(regions.flatMap(region => region.ids).sort(), [...world.ids].sort());
  const paths = new Set();
  for (const region of marketRegions) {
    for (const format of ['pdf', 'xlsx', 'zip']) {
      const path = marketRegionPath(region, format);
      assert.match(path, /^\/markets\/flow-[a-z-]+-markets\.(?:pdf|xlsx|zip)$/);
      assert.ok(!paths.has(path));
      paths.add(path);
      const rule = config.headers.find(item => item.source === '/markets/:file([a-z-]+).' + format);
      const disposition = rule.headers.find(item => item.key === 'Content-Disposition');
      const filename = path.split('/').at(-1);
      assert.equal(disposition.value.replace(':file', filename.split('.')[0]), 'attachment; filename="' + filename + '"');
    }
  }
});
