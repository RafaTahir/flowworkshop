import test from 'node:test';
import assert from 'node:assert/strict';
import { getCertifiedSupplierLookup } from '../src/features/nyc/certifiedSuppliers.ts';
import { getNYCSectorBrief, formatNYCSectorBrief, NYC_SOURCES } from '../src/features/nyc/index.ts';
import { NYC_SECTOR_CODES, NYC_SECTOR_NAMES } from '../src/features/nyc/sectorNames.ts';

const searchCounties = 'bronx,kings,manhattan,queens,staten-island';

test('each industry shows the same certified supplier coverage and official search links in its download', () => {
  const examples = new Set();
  for (const code of NYC_SECTOR_CODES) {
    const lookup = getNYCSectorBrief(code).certifiedSuppliers;
    assert.deepEqual(lookup, getCertifiedSupplierLookup(code));
    examples.add(lookup.example.url);
    assert.equal(lookup.title, 'Find potential competitors for City contracts');
    assert.match(lookup.coverage, /^[\d,]+ certified vendor accounts.*November 10, 2026 SBS Open Data snapshot/);
    assert.match(lookup.scope, /M\/WBE, EBE, or LBE/);
    assert.match(lookup.limit, /sparse or empty/);
    assert.ok(lookup.instructions.includes(NYC_SECTOR_NAMES[code]));
    const notes = formatNYCSectorBrief(code);
    for (const value of [lookup.title, lookup.coverage, lookup.scope, lookup.instructions, lookup.limit,
      lookup.example.title, lookup.example.url, lookup.directory.url, NYC_SOURCES.sbsSuppliers.url]) {
      assert.ok(notes.includes(value));
    }
  }
  assert.equal(examples.size, 20);
});

test('sector examples use supported six-digit codes and the full SBS directory stays available', () => {
  for (const code of NYC_SECTOR_CODES) {
    const lookup = getCertifiedSupplierLookup(code);
    const directory = new URL(lookup.directory.url);
    const example = new URL(lookup.example.url);
    for (const url of [directory, example]) {
      assert.equal(url.origin, 'https://sbsconnect.nyc.gov');
      assert.equal(url.pathname, '/business-directory/');
      assert.equal(url.searchParams.get('county'), searchCounties);
    }
    assert.equal(directory.searchParams.has('naics'), false);
    assert.deepEqual([...example.searchParams.keys()], ['naics', 'county']);
    assert.equal(example.searchParams.get('naics'), lookup.example.code);
    assert.match(lookup.example.code, /^\d{6}$/);
    const [first, last = first] = code.split('-').map(Number);
    const prefix = Number(lookup.example.code.slice(0, 2));
    assert.ok(prefix >= first && prefix <= last);
  }
  for (const [code, example, accounts] of [
    ['31-33', '311999', 239],
    ['44-45', '445110', 217],
    ['48-49', '492110', 121],
  ]) {
    const lookup = getCertifiedSupplierLookup(code);
    assert.equal(lookup.example.code, example);
    assert.ok(lookup.coverage.startsWith(accounts + ' certified vendor accounts'));
  }
});
