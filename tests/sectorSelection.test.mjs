import assert from 'node:assert/strict';
import test from 'node:test';
import { unzipSync } from 'fflate';
import ExcelJS from 'exceljs';
import { sectorMarkets } from '../src/features/cities/sectorMarkets.ts';
import { sectorCityChoice, sectorFileStem } from '../src/features/cities/sectorSelection.ts';
import { sectorFile } from '../src/features/cities/sectorFiles.ts';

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
