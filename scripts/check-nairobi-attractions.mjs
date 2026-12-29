// Manual audit only. The guide never waits for an Excel download. Use a
// versioned release and stop for review if KNBS revises it.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';
import { strFromU8, unzipSync } from 'fflate';
import { attractions, tourism } from '../src/features/cities/localMarkets/venueHistory.ts';

async function download() {
  const response = await fetch(tourism, { redirect: 'error', signal: AbortSignal.timeout(45_000) });
  if (!response.ok || Number(response.headers.get('content-length')) > 500_000)
    throw Error('KNBS tourism workbook unavailable');
  return new Uint8Array(await response.arrayBuffer());
}

const path = process.argv[2];
const data = path ? await readFile(path) : await download();
assert.equal(createHash('sha256').update(data).digest('hex'),
  '1084faae3f98eea034164e5b2815926efe00f4b5710d0bfab87cf3d532601e4b', 'Review the new KNBS edition before replacing 2026');
const book = unzipSync(data, { filter: file =>
  /^xl\/(?:sharedStrings|worksheets\/sheet(?:11|14))\.xml$/.test(file.name) });
const file = key => strFromU8(book['xl/' + key + '.xml']);
const strings = Array.from(file('sharedStrings').matchAll(/<si>(.*?)<\/si>/gs),
  m => m[1].replace(/<[^>]*>/g, '').replaceAll('&amp;', '&').trim());
let checked = 0, gaps = 0;
for (const [tab, table, column, rows] of [[11, '12.11', 'C', [4, 5, 6]], [14, '12.13', 'B', [4, 5, 16]]]) {
  const xml = file('worksheets/sheet' + tab);
  const values = new Map();
  for (const [, address, attrs, content] of xml.matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?<!\/)>(.*?)<\/c>/gs)) {
    const raw = content.match(/^<v>([^<]+)<\/v>$/)?.[1];
    if (raw) values.set(address, attrs.includes('t="s"') ? strings[raw] : raw);
  }
  assert.ok(values.get('A1')?.startsWith('Table ' + table + ': Number of Visitors'));
  const col = i => String.fromCharCode(column.charCodeAt(0) + i);
  assert.equal(values.get(col(10) + '2'), '‘000');
  for (let i = 0; i <= 10; i++) {
    assert.equal(values.get(col(i) + '3'), (2015 + i) + (i === 10 ? '*' : ''));
    for (const r of rows) {
      const sourceKey = values.get('A' + r).replace(/[.\s…]+$/g, '');
      const site = attractions.find(a => a.row === sourceKey);
      assert.ok(site, 'Missing site ' + sourceKey);
      const cell = col(i) + r;
      const raw = values.get(cell);
      const shown = site.visits[i];
      if (raw === undefined) {
        assert.ok(sourceKey === 'Nairobi Gallery' && i < 3 && shown === null, 'Unexpected gap at ' + cell);
        gaps++;
      } else {
        assert.ok(Number.isFinite(shown) && Math.abs(Number(raw) - shown) < 1e-8, 'Table ' + table + ' ' + cell);
        checked++;
      }
    }
  }
}
assert.equal(checked, 63);
assert.equal(gaps, 3);
console.log('KNBS tourism tables 12.11 and 12.13 · 63 figures matched · 3 absent');
