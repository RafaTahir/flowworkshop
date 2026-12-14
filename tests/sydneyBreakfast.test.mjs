import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { releasedCities } from '../src/data/cityReleases.ts';
import { buildCityDataWorkbook, cityDataWorkbook } from '../src/features/cities/cityDataWorkbook.ts';
import { cityDataSections } from '../src/features/cities/cityReportSections.ts';
import { marketSignals } from '../src/features/cities/marketSignals/index.ts';

const tab = 'Family breakfast';
const hotels = [
  ['Furama Darling Harbour', 'https://www.furama.com/darlingharbour/FAQ', 37, 20],
  ['Mercure Sydney', 'https://www.mercuresydney.com.au/dining/breakfast-buffet/', 38, 19],
];

test('only Sydney reports with Competition include the family breakfast calculator', () => {
  const count = (city, sections) => cityDataWorkbook(city, sections).sheets.filter(sheet => sheet.name === tab).length;
  for (const { id } of releasedCities) assert.equal(count(id, ['competition']), Number(id === 'sydney'), id);
  for (const section of cityDataSections) assert.equal(count('sydney', [section]), Number(section === 'competition'), section);
  assert.equal(count('sydney', cityDataSections), 1);
  assert.equal(count('sydney', cityDataSections.filter(section => section !== 'competition')), 0);
});

test('Sydney buffet quotes cover three age mixes and retain linked rates and editable room quotes in Excel', async () => {
  const metric = marketSignals.sydney.competition;
  assert.deepEqual(metric.points, [
    { label: 'Furama Darling Harbour', value: 94 }, { label: 'Mercure Sydney', value: 95 },
  ]);
  assert.equal(metric.unit, 'AUD per family');
  assert.match(metric.scope, /two parents.*one child under 12.*one aged 12–16/i);
  assert.match(metric.note, /free with parents.*exclude the room and barista coffee/i);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildCityDataWorkbook('sydney', ['competition']));
  const sheet = book.getWorksheet(tab);
  assert.equal(sheet.autoFilter, 'A5:I11');
  assert.ok(sheet.conditionalFormattings.some(rule => rule.ref === 'E6:E11' && rule.rules[0].type === 'dataBar'));
  const links = book.getWorksheet('Sources').getColumn('B').values.map(cell => cell?.hyperlink);
  for (const [, url] of hotels) assert.ok(links.includes(url), url);
  const mixes = new Set();
  for (const [i, total] of [74, 76, 94, 95, 114, 114].entries()) {
    const row = sheet.getRow(6 + i);
    const [name, url, adult, child] = hotels[i % 2];
    assert.equal(row.getCell('A').text, name);
    assert.equal(row.getCell('A').hyperlink, url);
    assert.ok(row.getCell('B').text);
    if (i % 2) assert.equal(row.getCell('B').text, sheet.getRow(row.number - 1).getCell('B').text);
    mixes.add(row.getCell('B').text);
    assert.equal(row.getCell('C').value, adult);
    assert.equal(row.getCell('D').value, child);
    const buffet = row.getCell('E');
    assert.equal(buffet.result, total);
    // COUNT rejects blank and text rates. MIN permits zero. Families with both children under 12 ignore D.
    const n = row.number;
    const rates = i < 2 ? `C${n}` : `C${n}:D${n}`;
    assert.ok(buffet.formula.includes(`AND(COUNT(${rates})=${i < 2 ? 1 : 2},MIN(${rates})>=0)`));
    assert.ok(buffet.formula.endsWith(',"Check rates"),"Check rates")'));
    if (i < 2) assert.ok(!buffet.formula.includes('D' + n));
    else assert.ok(buffet.formula.includes(`2*C${n}+${Math.floor(i / 2)}*D${n}`));
    for (const column of ['F', 'G', 'I']) {
      const input = row.getCell(column);
      assert.equal(input.value, null);
      assert.equal(input.fill.fgColor.argb, 'FFFFF1CC');
    }
    const savings = row.getCell('H');
    assert.equal(savings.result ?? '', '');
    assert.ok(savings.formula.startsWith(`IF(NOT(ISNUMBER(E${n})),"Check rates",`));
    for (const column of ['E', 'F', 'G']) assert.ok(savings.formula.includes(column + row.number));
    assert.ok(savings.formula.replaceAll(' ', '').includes('-G' + row.number));
  }
  assert.equal(mixes.size, 3);
  const benchmark = book.getWorksheet('Benchmark');
  assert.deepEqual(['B6', 'B7'].map(cell => benchmark.getCell(cell).value), ['E8', 'E9'].map(cell => sheet.getCell(cell).result));
});
