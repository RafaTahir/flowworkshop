import assert from 'node:assert/strict';
import test from 'node:test';
import { unzipSync } from 'fflate';
import ExcelJS from 'exceljs';
import { sectorMarkets } from '../src/features/cities/sectorMarkets.ts';
import { sectorCities, sectorCityChoice, sectorFileStem } from '../src/features/cities/sectorSelection.ts';
import { sectorFile } from '../src/features/cities/sectorFiles.ts';
import { spokenSector, spokenSectorFile } from '../src/features/cities/spokenSector.ts';

test('globe file review preserves the spoken or saved order and names missing coverage', () => {
  const saved = ['tokyo', 'new-york', 'london'];
  for (const [input, business, format, ids] of [
    ['Retail PDF for London and Paris', 'retail', 'pdf', ['london', 'paris']],
    ['Prepare an Excel workbook for food service in Europe', 'food-service', 'xlsx', ['london', 'paris', 'berlin']],
    ['Food service in KL as a PDF', 'food-service', 'pdf', ['kuala-lumpur']],
    ['Digital services Excel for saved cities', 'digital-services', 'xlsx', ['tokyo', 'london']],
    ['Finance ZIP', 'finance', 'zip', ['new-york']],
    ['Retail PDF and Excel for Dubai', 'retail', 'zip', ['dubai']],
  ]) {
    const file = spokenSectorFile(input, saved);
    assert.equal(file?.business, business, input);
    assert.equal(file.format, format);
    assert.deepEqual(file.ids, ids);
    assert.deepEqual(spokenSectorFile(file.label, saved), file);
  }
  const subset = sectorCityChoice('saved cities', 'digital-services', saved);
  assert.equal(subset.label, 'Saved cities (2 of 3)');
  assert.deepEqual(sectorCityChoice(subset.label, 'digital-services', saved), subset);
  assert.equal(sectorCityChoice('Saved cities (3 of 3)', 'digital-services', saved), null);
  for (const invalid of ['retail in Dubai', 'finance PDF for Berlin', 'digital Excel for NYC and London',
    'not a retail PDF', 'Retail Excel or PDF', 'Finance PDF for Queens', 'digital services PDF for saved cities (3 of 3)']) {
    assert.equal(spokenSectorFile(invalid, saved), null, invalid);
  }
  for (const label of ['Retail', 'Food service', 'Digital services', 'Finance']) {
    const sector = spokenSector(label);
    assert.deepEqual(spokenSector(sector.label), sector);
  }
});

test('filenames identify the actual custom selection without exceeding a portable length', () => {
  const custom = ids => sectorFileStem('retail', ids);
  assert.notEqual(custom(['london', 'paris', 'tokyo', 'sydney']), custom(['berlin', 'lagos', 'mumbai', 'singapore']));
  const all = sectorCities().map(city => city.id);
  const names = all.map(id => custom(all.filter(saved => saved !== id)));
  assert.equal(new Set(names).size, all.length);
  assert.ok(names.every(name => name.length < 115 && /^[a-z0-9-]+$/.test(name)));
});

test('spoken sector cities review only complete supported choices and preserve the selected order', () => {
  const review = words => sectorCityChoice(words, 'digital-services', ['new-york', 'seoul']);
  for (const [request, ids] of [
    ['KL and SF', ['kuala-lumpur', 'san-francisco']],
    ['Choose Mexico City, Paris, and Toronto please.', ['mexico-city', 'paris', 'toronto']],
    ['Take me to São Paulo', ['sao-paulo']],
    ['London plus London', ['london']],
    ['Saved cities', ['seoul']],
    ['Middle East', ['dubai']],
    ['Europe', ['london', 'paris', 'berlin']],
  ]) {
    const match = review(request);
    assert.deepEqual(match?.ids, ids, request);
    assert.deepEqual(review(match.label), match);
  }
  assert.equal(review('all cities').ids.length, 23);
  for (const words of ['New York and London', 'SF and Paris and Madrid', 'Paris or London', '', 'all but Dubai']) {
    assert.equal(review(words), null);
  }
  assert.equal(sectorCityChoice('Saved cities', 'digital-services', ['new-york']), null);
});

test('incompatible, missing, repeated or invalid cities cannot produce a partial sector file', () => {
  for (const ids of [[], ['paris', 'paris'], ['new-york', 'london'], ['san-francisco', 'athens'], [null], Array(1)]) {
    assert.throws(() => sectorMarkets('digital-services', ids), RangeError);
  }
  assert.throws(() => sectorMarkets('unknown', ['london']), RangeError);
  assert.equal(sectorFileStem('retail', ['berlin', 'london', 'paris']), 'flow-retail-europe');
  assert.equal(sectorFileStem('finance', ['new-york']), 'flow-new-york-finance');
});

test('a custom sector ZIP pairs the same cities in the PDF and workbook', async () => {
  const files = unzipSync(await sectorFile('food-service', ['seoul', 'london'], 'zip'));
  const stem = 'flow-food-service-seoul-london';
  assert.deepEqual(Object.keys(files), [stem + '.pdf', stem + '.xlsx']);
  const pdf = Buffer.from(files[stem + '.pdf']).toString('latin1');
  assert.equal(pdf.match(/\/Type\s*\/Page\b/g)?.length, 3);
  for (const id of ['seoul', 'london']) assert.ok(pdf.includes('/cities/' + id + '#business-food-service'));
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(files[stem + '.xlsx']);
  assert.deepEqual(book.getWorksheet('Opportunities').getColumn(1).values.slice(6), ['Seoul', 'London']);
});
