import test from 'node:test';
import assert from 'node:assert/strict';
import { getCertifiedSupplierLookup } from '../src/features/nyc/certifiedSuppliers.ts';
import { getNYCSectorBrief, formatNYCSectorBrief, NYC_SOURCES } from '../src/features/nyc/index.ts';
import { NYC_SECTOR_CODES, NYC_SECTOR_NAMES } from '../src/features/nyc/sectorNames.ts';

test('each industry brief and download have the same official supplier links and coverage limits', () => {
  const urls = new Set();
  for (const code of NYC_SECTOR_CODES) {
    const lookup = getNYCSectorBrief(code).certifiedSuppliers;
    assert.deepEqual(lookup, getCertifiedSupplierLookup(code));
    urls.add(lookup.csv.url);
    assert.match(lookup.scope, /M\/WBE, EBE, or LBE/);
    assert.match(lookup.limit, /sparse or empty/);
    assert.equal(lookup.directory.url, 'https://sbsconnect.nyc.gov/business-directory/');
    const notes = formatNYCSectorBrief(code);
    for (const value of [lookup.title, lookup.scope, lookup.limit, lookup.csv.url, lookup.directory.url, NYC_SOURCES.sbsSuppliers.url]) {
      assert.ok(notes.includes(value));
    }
  }
  assert.equal(urls.size, 20);
});

test('SBS queries select only name, NAICS and borough and use the published sector groups for ranges', () => {
  for (const code of NYC_SECTOR_CODES) {
    const url = new URL(getCertifiedSupplierLookup(code).csv.url);
    assert.equal(url.origin, 'https://data.cityofnewyork.us');
    assert.equal(url.pathname, '/resource/ci93-uc8s.csv');
    assert.equal(url.searchParams.get('$select'), 'vendor_formal_name,id6_digit_naics_code,naics_sector,borough');
    const where = url.searchParams.get('$where');
    assert.ok(where.startsWith(`naics_sector = '${NYC_SECTOR_NAMES[code]}' AND `));
    assert.match(where, /upper\(borough\) IN \('BRONX', 'BROOKLYN', 'MANHATTAN', 'QUEENS', 'STATEN ISLAND'\)$/);
    assert.doesNotMatch(where, /id6_digit_naics_code\s*(=|like)/i);
    assert.ok(Number(url.searchParams.get('$limit')) > 2_115);
  }
  for (const [code, publishedSector] of [
    ['31-33', 'Manufacturing'],
    ['44-45', 'Retail Trade'],
    ['48-49', 'Transportation and Warehousing'],
  ]) {
    const where = new URL(getCertifiedSupplierLookup(code).csv.url).searchParams.get('$where');
    assert.ok(where.startsWith(`naics_sector = '${publishedSector}' AND `));
  }
});
