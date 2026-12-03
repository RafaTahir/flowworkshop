import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import test from 'node:test';
import { extractNYCBusinessDynamics } from '../scripts/extract-nyc-business-dynamics.mjs';
import { getBusinessDynamics, NYC_BDS_FLAGS } from '../src/features/nyc/businessDynamics.ts';
import { businessDynamicsSnapshot } from '../src/features/nyc/businessDynamicsSnapshot.ts';
import { NYC_SECTOR_CODES } from '../src/features/nyc/sectorNames.ts';

const countyFips = ['36005', '36047', '36061', '36081', '36085'];
const coveredSectors = NYC_SECTOR_CODES.filter(code => code !== '92');

test('the model covers the five boroughs for all sectors and identifies excluded industries', () => {
  assert.deepEqual(Object.keys(businessDynamicsSnapshot).sort(), [...coveredSectors].sort());
  for (const code of NYC_SECTOR_CODES) {
    const result = getBusinessDynamics(code);
    assert.equal(result.sectorCode, code);
    assert.equal(result.year, 2023);
    assert.equal(result.period, 'March 2022 to March 2023');
    assert.equal(result.status, code === '92' ? 'outside scope' : 'published');
    assert.deepEqual(result.rows.map(row => row.countyFips), countyFips);
    assert.deepEqual(result.rows.map(row => row.borough.name), ['Bronx', 'Brooklyn', 'Manhattan', 'Queens', 'Staten Island']);
    for (const row of result.rows) assert.equal(row.borough.fips, row.countyFips);
  }

  const publicAdministration = getBusinessDynamics('92');
  assert.ok(publicAdministration.rows.every(row => [row.openings, row.closings, row.openingFlag, row.closingFlag].every(value => value === null)));
  assert.deepEqual(publicAdministration.totals, { openings: null, closings: null });
  assert.match(publicAdministration.scope, /Public Administration is outside/);
  assert.match(getBusinessDynamics('11').scope, /113–115.*Crop production \(111\).*aquaculture \(112\)/);
});

test('all 95 borough-sector rows reconcile to the Census projection', () => {
  const rows = coveredSectors.flatMap(code => getBusinessDynamics(code).rows.map(row =>
    [row.countyFips, code, row.openingFlag ?? row.openings, row.closingFlag ?? row.closings].join('|'))).sort();
  // Independently matched with Python csv.DictReader on the full official download and byte-range slice.
  assert.equal(rows.length, 95);
  assert.equal(createHash('sha256').update(rows.join('\n')).digest('hex'), '3ad1e94b930d49937b94fe35bec7267a72608c171747fa359e5003f04985591c');
  assert.equal(rows.filter(row => row.includes('|D')).length, 12);
  assert.equal(rows.flatMap(row => row.split('|')).filter(value => value === 'D').length, 21);
});

test('numeric zero, withholding and complete totals remain distinct', () => {
  const food = getBusinessDynamics('72');
  assert.deepEqual(food.rows.map(row => [row.openings, row.closings]), [[215, 206], [793, 631], [1136, 899], [759, 581], [129, 94]]);
  assert.deepEqual(food.totals, { openings: 3032, closings: 2411 });

  const agriculture = getBusinessDynamics('11');
  const queens = agriculture.rows.find(row => row.countyFips === '36081');
  assert.equal(queens.openings, 0);
  assert.equal(queens.openingFlag, null);
  assert.equal(queens.closings, null);
  assert.equal(queens.closingFlag, 'D');
  assert.equal(NYC_BDS_FLAGS[queens.closingFlag], 'Withheld for confidentiality');
  assert.deepEqual(agriculture.totals, { openings: null, closings: null });

  assert.deepEqual(agriculture.sources.map(source => source.url), [
    'https://www.census.gov/programs-surveys/bds/data.Datasets.html',
    'https://www.census.gov/programs-surveys/bds/documentation/methodology.html',
    'https://www2.census.gov/programs-surveys/bds/tables/time-series/2023/bds2023_st_cty_sec.csv',
  ]);
  assert.match(agriculture.sources.at(-1).title, /CSV \(275 MB\)$/);
});

test('the extractor rejects partial or duplicated county-sector data', async () => {
  const header = 'year,st,cty,sector,estabs_entry,estabs_exit\n';
  const sourceRow = '2023,36,005,11,D,D\n';
  await assert.rejects(extractNYCBusinessDynamics(Readable.from([header, sourceRow])), /Missing source row/);
  await assert.rejects(extractNYCBusinessDynamics(Readable.from([header, sourceRow, sourceRow])), /Duplicate source row/);
});

const countyCsv = process.env.FLOW_BDS_COUNTY_CSV;
if (countyCsv) {
  test('the complete Census CSV reproduces the snapshot', async () => {
    assert.equal((await stat(countyCsv)).size, 274_770_797);
    assert.deepEqual(await extractNYCBusinessDynamics(createReadStream(countyCsv)), businessDynamicsSnapshot);
  });
}
