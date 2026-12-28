// node scripts/verify-auckland-counters.mjs [--from-cache <download directory>]
// Recheck three reporting days against the independently published monthly file.
// Never use a label-only or volume-only match to assign a real-world location.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { counters } from '../server/marketFeeds/aucklandCounters.js';

const XLSX = createRequire(import.meta.url)('xlsx');
const root = 'https://www.hotcity.co.nz/sites/20180201.prod.hotcity.co.nz/files/';
const geo = root + '2023-12/Pedestrian%20Geodata%20%28updated%20Apr%202026%29.xlsx';
const nov = root + '2026-12/All%20pedestrian%20data%20day%20by%20hour%202026%20-%20November.xlsx';
const cache = process.argv[2] === '--from-cache' ? process.argv[3] : null;

async function bytes(file, url) {
  if (cache) return readFile(join(cache, 'akl-' + file));
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
  assert.ok(response.ok, file + ' HTTP ' + response.status);
  return Buffer.from(await response.arrayBuffer());
}

function rows(buffer, name) {
  const book = XLSX.read(buffer, { type: 'buffer', cellHTML: false, cellFormula: false, dense: true });
  assert.ok(book.Sheets[name]);
  return XLSX.utils.sheet_to_json(book.Sheets[name], { header: 1, defval: null });
}

const normalize = text => String(text).replace(/\s+/g, ' ').replace(/\bSt\b/g, 'Street').replace(/[()]/g, '').trim();
const locations = rows(await bytes('geo.xlsx', geo), 'Lat and Long');
assert.ok(locations.some(row => row.join(' ').includes('https://creativecommons.org/licenses/by/4.0/')));
assert.equal(new Set(counters.map(c => c.code)).size, 30);
assert.equal(counters.filter(c => c.lat != null).length, 23);
for (const c of counters) {
  const matched = locations.filter(([name]) => normalize(name) === normalize(c.name));
  if (c.lat == null) assert.equal(matched.length, 0, 'Review new point for ' + c.name);
  else {
    assert.equal(matched.length, 1);
    assert.deepEqual(matched[0].slice(1, 3), [c.lat, c.lon], c.name);
  }
}

const workbook = rows(await bytes('nov.xlsx', nov), 'Sheet1');
const header = workbook.find(r => r[0] === 'Date' && r[1] === 'Time');
// Only these recorded spelling and direction differences were matched. The
// publisher's dashboard code, title and every reported hour must still agree.
const headings = {
  CL2: '59 High Stret', L1NS: '171 Queen St', L8: 'Commercial Bay Hugo Boss (NS)', L9: 'Commercial Bay Quay St (EW)',
};
const format = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});
let checked = 0, missing = 0;
const exceptions = [];
for (const day of [16, 19, 24]) {
  const start = Date.UTC(2026, 10, day);
  // Both the monthly file and the dashboard group 06:00 through the next 05:00.
  const hours = workbook.filter(row => row[0] === start / 86400000 + 25569);
  assert.equal(hours.length, 24);
  const endpoint = 'https://heartofthecity.co.nz/pedestrian-count/api/reveal?method=day&date=11%2F' + day + '%2F2026';
  const live = JSON.parse((await bytes('nov' + day + '.json', endpoint)).toString('utf8'));
  for (const c of counters) {
    const match = live.filter(r => r.code === c.code);
    assert.equal(match.length, 1);
    assert.equal(match[0].title, c.name);
    const col = header.flatMap((s, i) => normalize(s) === normalize(headings[c.code] ?? c.name) ? [i] : []);
    assert.equal(col.length, 1, c.name);
    const observations = match[0].periodValues;
    assert.ok(observations.length >= 18 && observations.length <= 24);
    const expected = new Set();
    for (const [offset, row] of hours.entries()) {
      const h = (6 + offset) % 24;
      assert.equal(row[1], h + ':00-' + h + ':59');
      const stamp = format.format(start + (6 + offset) * 3600000) + ' ' + (h % 12 || 12) + ':00 ' + (h < 12 ? 'AM' : 'PM');
      expected.add(stamp);
      const records = observations.filter(p => p.label === stamp);
      if (records.length === 0) { missing++; continue; }
      assert.equal(records.length, 1);
      assert.equal(records[0].total, row[col[0]], c.code + ' · ' + stamp);
      checked++;
    }
    for (const row of observations) if (!expected.has(row.label)) exceptions.push(c.code + ' · ' + row.label);
  }
}
// When the midnight entry was missing, the dashboard labeled the five later
// readings with the prior calendar date. Neither this check nor Flow shifts them.
assert.deepEqual(exceptions, [1, 2, 3, 4, 5].map(h => 'L2NS · Monday, 16 November 2026 ' + h + ':00 AM'));
console.log('30 channels · 23 location matches · ' + checked + ' hourly totals verified, ' + missing + ' expected hours without a date-matched value.');
