import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { releasedCities } from '../src/data/cityReleases.ts';
import { comparisonResearch, comparisonTopics } from '../src/features/commerce/comparisonResearch.ts';
import { comparisonWorkbook, selectedComparisonWorkbook } from '../src/features/commerce/comparisonWorkbook.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

const all = comparisonTopics.map(topic => topic.key);
const select = (first, second, topics = all) => topics.map(topic => comparisonResearch({ first, second }, topic));

test('one topic preserves the original comparison workbook and empty selections fail', () => {
  assert.throws(() => selectedComparisonWorkbook([]), RangeError);
  for (const item of select('sydney', 'lagos')) {
    assert.deepEqual(selectedComparisonWorkbook([item]), comparisonWorkbook(item));
  }
});

test('topic order controls the worksheets and only requested local price and pilot tools appear', () => {
  const names = topics => selectedComparisonWorkbook(select('nairobi', 'lagos', topics)).sheets.map(sheet => sheet.name);
  assert.deepEqual(names(['regulations', 'opportunity']), [
    'Topics', 'Regulations', 'Pilot ideas', 'Pilot · Nairobi', 'Pilot · Lagos', 'Sources',
  ]);
  assert.deepEqual(names(['competitors', 'spending']), [
    'Topics', 'Benchmark · Nairobi', 'Benchmark · Lagos', 'Nairobi basket', 'Lagos basket', 'Offers',
    'Local competitors', 'Spending · Nairobi', 'Spending · Lagos', 'Sources',
  ]);
  assert.deepEqual(selectedComparisonWorkbook(select('sydney', 'ho-chi-minh-city', ['demographics', 'demand'])).sheets.map(sheet => sheet.name), [
    'Topics', 'Population', 'Local demographics', 'Demand · Sydney', 'Demand · Ho Chi Minh City', 'Sources',
  ]);
});

test('all 24 cities retain valid, unique sheet names and their local observations and formulas', () => {
  for (let i = 0; i < releasedCities.length; i += 2) {
    const items = select(releasedCities[i].id, releasedCities[i + 1].id);
    const { sheets } = selectedComparisonWorkbook(items);
    const names = sheets.map(sheet => sheet.name.toLowerCase());
    assert.equal(new Set(names).size, names.length);
    for (const name of names) {
      assert.ok(name.length <= 31, name);
      assert.doesNotMatch(name, /[\\/:*?\[\]]|scorecard|budget|90-day/);
    }
    const index = sheets[0];
    assert.deepEqual(index.rows.map(row => row[1].result), sheets.slice(1).map(sheet => sheet.name));
    for (const item of items) {
      const original = comparisonWorkbook(item);
      for (const city of item.cities) {
        const single = original.sheets.find(sheet => sheet.name === city.name);
        if (!single) continue;
        const row = index.rows.find(([label, link]) => label === item.label && link.result.endsWith(' · ' + city.name));
        const tab = sheets.find(sheet => sheet.name === row[1].result);
        assert.deepEqual(tab.rows, single.rows);
        assert.deepEqual(tab.summary, single.summary);
        assert.deepEqual(tab.numberFormats, single.numberFormats);
        if (city.series) {
          assert.ok(row[2].includes(city.series.unit) && row[2].includes(city.focus));
          assert.ok(row[3].includes(city.series.scope) && row[3].includes(city.series.period));
        }
      }
    }
  }
});

test('the saved XLSX links to each tab and includes the selected topic and city for every original source', async () => {
  const items = select('sydney', 'nairobi', [...all].reverse());
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook(selectedComparisonWorkbook(items)));
  const index = book.getWorksheet('Topics');
  for (const [i, sheet] of book.worksheets.slice(1).entries()) {
    const link = index.getCell('B' + (6 + i));
    assert.equal(link.result, sheet.name);
    assert.ok(link.font.underline);
    assert.equal(link.formula, `HYPERLINK("#'${sheet.name}'!A1","${sheet.name}")`);
  }
  const sources = book.getWorksheet('Sources');
  const expected = items.flatMap(item => item.cities.flatMap(city => city.sources.map(source =>
    [item.label, city.name, { text: source.title, hyperlink: source.url }])));
  assert.deepEqual(sources.getRows(6, sources.rowCount - 5).map(row => row.values.slice(1, 4)), expected);
  assert.equal(sources.getCell('D6').fill.fgColor.argb, 'FFFFF1CC');
  assert.equal(book.getWorksheet('Sydney breakfast').getCell('E8').result, 94);
  assert.equal(book.getWorksheet('Nairobi basket').getCell('F10').result, 668);
  assert.match(book.getWorksheet('Pilot · Nairobi').getCell('E6').formula, /D6\/C6/);
  assert.equal(book.getWorksheet('Pilot · Sydney').getCell('B14').value.shareType, 'array');
  for (const name of ['Spending · Nairobi', 'Demand · Sydney']) {
    const tab = book.getWorksheet(name);
    assert.equal(tab.getCell('C6').fill.fgColor.argb, 'FFFFF1CC');
    assert.ok(tab.getColumn('D').values.some(cell => cell?.formula?.includes('SUMPRODUCT')));
  }
  assert.equal(book.getWorksheet('Local demographics').getCell('B6').text, items.find(item => item.topic === 'demographics').cities[0].finding.title);
});

test('print height accounts for line breaks followed by wrapped text in the index', async () => {
  const items = select('new-york', 'kuala-lumpur', ['demand', 'spending']);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook(selectedComparisonWorkbook(items)));
  const sheet = book.getWorksheet('Topics');
  for (let row = 6; row < 10; row++) {
    assert.ok(sheet.getCell('C' + row).text.includes('\n'));
    assert.ok(sheet.getRow(row).height >= 3 * 15 + 9);
  }
});
