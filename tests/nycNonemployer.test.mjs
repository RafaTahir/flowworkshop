import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { formatNYCSectorBrief, getNYCSectorBrief, NYC_BOROUGHS, NYC_SECTOR_CODES } from '../src/features/nyc/index.ts';
import { getNYCNonemployerSector, NYC_NES_SECTOR_CODES, NYC_NES_SOURCE } from '../src/features/nyc/nonemployer.ts';

const countyFips = NYC_BOROUGHS.map(row => row.fips);
const industryCodes = ['00', ...NYC_NES_SECTOR_CODES];

function publishedRows() {
  return industryCodes.flatMap(code => getNYCNonemployerSector(code).rows
    .filter(row => row.status === 'published')
    .map(row => [row.countyFips, code, row.establishments, row.annualReceiptsUsd / 1_000, row.receiptsNoise, '', ''].join('|')))
    .sort();
}

test('county and sector coverage preserve the three NAICS ranges and the absent mining row', () => {
  assert.deepEqual(NYC_NES_SECTOR_CODES, NYC_SECTOR_CODES.filter(code => !['55', '92'].includes(code)));
  assert.deepEqual(NYC_NES_SECTOR_CODES.filter(code => code.includes('-')), ['31-33', '44-45', '48-49']);
  for (const code of NYC_NES_SECTOR_CODES) {
    assert.deepEqual(getNYCNonemployerSector(code).rows.map(row => row.countyFips), countyFips);
  }
  const mining = getNYCNonemployerSector('21');
  assert.deepEqual(mining.rows.at(-1), {
    countyFips: '36085',
    status: 'not published',
    establishments: null,
    annualReceiptsUsd: null,
    receiptsNoise: null,
  });
  assert.equal(publishedRows().length, 94); // 89 sector rows and five published county totals.
  for (const code of ['55', '92']) {
    const sector = getNYCNonemployerSector(code);
    assert.match(sector.scope, /outside the 2024/);
    assert.ok(sector.rows.every(row => row.status === 'outside scope' && row.establishments === null && row.annualReceiptsUsd === null));
  }
  assert.match(getNYCNonemployerSector('11').scope, /Crop production \(111\).*animal production and aquaculture \(112\)/i);
});

test('all 94 published Census rows reconcile to the official archive projection', () => {
  // Independently computed via csv.DictReader on the Census archive. Projection order:
  // ST+CTY, NAICS, ESTAB, RCPTOT, RCPTOT_N_F, ESTAB_F, RCPTOT_F.
  const actual = createHash('sha256').update(publishedRows().join('\n')).digest('hex');
  assert.equal(actual, '4ade7099df8462dd8d664c2e39ead90ecf0dde091220c749df893e8443223a63');
  assert.deepEqual(publishedRows().filter(row => row.endsWith('|H||')).map(row => row.split('|').slice(0, 2)), [
    ['36005', '21'],
    ['36085', '22'],
  ]);
});

test('industry briefs use separate complete-only nonemployer totals and preserve the source and noise', () => {
  assert.deepEqual(getNYCSectorBrief('52').nonemployer.totals, { establishments: 30466, annualReceiptsUsd: 4219522000 });
  assert.deepEqual(getNYCSectorBrief('21').nonemployer.totals, { establishments: null, annualReceiptsUsd: null });
  assert.match(formatNYCSectorBrief('52'), /NONEMPLOYER ACTIVITY · U\.S\. Census Bureau · 2024 · Current USD/);
  assert.match(formatNYCSectorBrief('52'), /Manhattan \(36061\) · 19,358 establishments · \$3,175,511,000 annual receipts · Low noise/);
  assert.ok(formatNYCSectorBrief('52').includes(NYC_NES_SOURCE.url));
  assert.match(formatNYCSectorBrief('21'), /Bronx \(36005\) · 23 establishments · \$877,000 annual receipts · Moderate noise/);
  assert.match(formatNYCSectorBrief('21'), /Staten Island \(36085\) · No published row/);
  assert.match(formatNYCSectorBrief('55'), /Management of Companies and Enterprises is outside the 2024 Nonemployer Statistics program scope/);
});

// To rerun the full source comparison, set FLOW_NES_COUNTY_CSV to nonemp24co.txt
// extracted from NYC_NES_SOURCE.url. The standard suite uses the projection digest above.
const countyCsv = process.env.FLOW_NES_COUNTY_CSV;
if (countyCsv) {
  test('every stored value matches the extracted official county source file', async () => {
    const bytes = await readFile(countyCsv);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), '41fd4cacb00f7e830ef871eea5a3226c4ee5dd55b60d12d630452a836134ce3b');
    const [header, ...lines] = bytes.toString('utf8').split(/\r?\n/);
    assert.equal(header, '"ST","CTY","NAICS","ESTAB_F","ESTAB","RCPTOT_N_F","RCPTOT_F","RCPTOT"');
    const sourceRows = [];
    for (const line of lines) {
      const countyRow = line.match(/^"36","(\d{3})","([\d-]+)",(.+)$/);
      if (!countyRow) continue;
      const [, county, code, values] = countyRow;
      const fips = '36' + county;
      if (!countyFips.includes(fips) || !industryCodes.includes(code)) continue;
      const [establishmentFlag, establishments, noise, receiptsFlag, receipts] = values.replaceAll('"', '').split(',');
      sourceRows.push([fips, code, establishments, receipts, noise, establishmentFlag, receiptsFlag].join('|'));
    }
    assert.deepEqual(publishedRows(), sourceRows.sort());
  });
}
