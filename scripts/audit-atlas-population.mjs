import assert from 'node:assert/strict';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import XLSX from 'xlsx';
import {
  atlasDensitySource, atlasPopulationByCity, atlasPopulationSource, populationYears,
} from '../src/features/cities/atlasPopulation.ts';
import { releasedCities } from '../src/data/cityReleases.ts';

const [populationFile, densityFile, ...extra] = process.argv.slice(2);
if (!populationFile || !densityFile || extra.length) {
  console.error('Usage: node scripts/audit-atlas-population.mjs path/to/F21.xlsx path/to/F34.xlsx');
  process.exit(2);
}

const releasedIds = releasedCities.map(market => market.id).sort();
assert.deepEqual(Object.keys(atlasPopulationByCity).sort(), releasedIds, 'Every released city has a source row');
const citiesBySource = new Map(Object.entries(atlasPopulationByCity).map(([id, record]) => [record.sourceId, { id, ...record }]));
assert.equal(citiesBySource.size, releasedIds.length, 'The workbook city codes are unique');

async function sha256(file) {
  const hash = createHash('sha256');
  for await (const data of createReadStream(file)) hash.update(data);
  return hash.digest('hex');
}

async function verify(file, measure, source) {
  const digest = await sha256(file);
  assert.equal(digest, source.sha256, source.workbook + ' file checksum');
  const workbook = XLSX.readFile(file, {
    sheets: 'Data', dense: true, cellFormula: false, cellText: false, cellHTML: false,
  });
  const sheet = workbook.Sheets.Data;
  assert.ok(Array.isArray(sheet), 'Expected the named Data worksheet');
  const fields = ['City_Code', 'City_Name', 'ISO3_Code', ...populationYears.map(String)];
  const header = sheet[0].map(cell => cell?.v);
  const indexes = Object.fromEntries(fields.map(field => [field, header.indexOf(field)]));
  for (const field of fields) assert.ok(indexes[field] >= 0, 'Source missing column ' + field);

  const seen = new Set();
  for (let index = 1; index < sheet.length; index++) {
    const row = sheet[index];
    const record = citiesBySource.get(row?.[indexes.City_Code]?.v);
    if (!record) continue;
    assert.ok(!seen.has(record.id), 'Duplicate source row for ' + record.id);
    seen.add(record.id);
    assert.equal(index + 1, record.sourceRow, record.id + ' row number');
    assert.equal(row[indexes.City_Name]?.v, record.sourceCity, record.id + ' source name');
    assert.equal(row[indexes.ISO3_Code]?.v, record.sourceIso3, record.id + ' source geography');
    const values = populationYears.map(year => {
      const value = row[indexes[year]]?.v;
      assert.ok(typeof value === 'number' && Number.isFinite(value) && value > 0, record.id + ' invalid ' + year);
      return measure === 'population' ? Math.round(value * 1000) : value;
    });
    assert.deepEqual(values, record[measure], record.id + ' ' + measure);
  }
  assert.deepEqual([...seen].sort(), releasedIds, 'All checked-in rows match ' + source.workbook);
  console.log(source.workbook + ': ' + seen.size + ' matched cities, ' + seen.size * populationYears.length + ' figures, SHA-256 ' + digest);
}

await verify(populationFile, 'population', atlasPopulationSource);
await verify(densityFile, 'density', atlasDensitySource);
