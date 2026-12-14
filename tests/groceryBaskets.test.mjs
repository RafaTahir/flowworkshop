import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityDataWorkbook } from '../src/features/cities/cityDataWorkbook.ts';
import { buildCityReportPdf } from '../src/features/cities/cityReportPdf.ts';
import { marketSignals, pilotSources } from '../src/features/cities/marketSignals/index.ts';
import { comparisonResearch } from '../src/features/commerce/comparisonResearch.ts';
import { comparisonWorkbook } from '../src/features/commerce/comparisonWorkbook.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

test('single and paired competition exports use quoted prices, quantities and separate currencies', async () => {
  const pair = { first: 'lagos', second: 'nairobi' };
  const report = comparisonWorkbook(comparisonResearch(pair, 'competitors'));
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook(report));
  for (const [id, name, currency, figures, totals, links] of [
    ['nairobi', 'Nairobi', 'KES', [99, 489, 179], [278, 668], ['banana-long', 'apples-cripps-red', 'peanuts-30gm']],
    ['lagos', 'Lagos', 'NGN', [2071, 5000, 1500], [7071, 8571], ['plantain-unripe', 'fresh-tomatoes', '/help/delivery']],
  ]) {
    const sheet = book.getWorksheet(name + ' basket');
    const metric = marketSignals[id].competition;
    assert.equal(sheet.autoFilter, 'A5:G8');
    assert.equal(sheet.getCell('B10').text, currency);
    assert.deepEqual(metric.points.map(point => point.value), totals);
    assert.deepEqual(metric.points.map(point => point.label), [sheet.getCell('E5').text, sheet.getCell('F5').text]);
    assert.deepEqual([sheet.getCell('E10').result, sheet.getCell('F10').result], totals);
    for (const column of ['E', 'F']) {
      const range = `${column}6:${column}8`;
      const total = sheet.getCell(column + 10).formula;
      assert.ok(total.includes(`AND(COUNT(${range})=3,MIN(${range})>=0),SUM(${range})`));
      assert.ok(total.endsWith(',"Check prices"),"Check prices")'));
    }
    const excluded = id === 'nairobi' ? ['F', 'E', null] : [null, null, 'E'];
    for (const [i, expected] of figures.entries()) {
      const row = sheet.getRow(6 + i);
      assert.equal(row.getCell(3).value, expected);
      assert.equal(row.getCell(4).value, null);
      assert.equal(row.getCell(4).fill.fgColor.argb, 'FFFFF1CC');
      // The excluded option stays zero. Every other line checks only the selected price, including a valid zero.
      for (const column of ['E', 'F']) {
        const line = row.getCell(column);
        if (column === excluded[i]) {
          assert.equal(line.value, 0);
          continue;
        }
        const n = row.number;
        assert.equal(line.result, expected);
        assert.ok(line.formula.startsWith(`IFERROR(IF(ISBLANK(D${n}),IF(AND(ISNUMBER(C${n}),C${n}>=0),C${n},"Check price"),`));
        assert.ok(line.formula.endsWith(`IF(AND(ISNUMBER(D${n}),D${n}>=0),D${n},"Check price")),"Check price")`));
      }
      assert.equal(row.getCell(1).hyperlink, metric.sources[i].url);
      assert.ok(row.getCell(1).hyperlink.includes(links[i]));
      assert.ok(metric.sources[i].title.includes(currency + ' ' + expected.toLocaleString('en-US')));
    }
    const local = cityDataWorkbook(id, ['competition']);
    assert.deepEqual(local.sheets.find(s => s.name === sheet.name), report.sheets.find(s => s.name === sheet.name));
    assert.ok(!cityDataWorkbook(id, ['spending']).sheets.some(s => s.name === sheet.name));
    assert.doesNotMatch(marketSignals[id].spending.period, /December 2026/);
  }
  assert.match(marketSignals.lagos.competition.scope, /Lekki/);
  assert.match(marketSignals.lagos.competition.note, /estimated Victoria Island fee/);
  assert.match(marketSignals.nairobi.competition.note, /excluding delivery/);
});

test('all 24 opportunity reports link the price benchmarks and named offers used by the pilot', async () => {
  for (const { id } of releasedCities) {
    const { demand, spending, competition, rivals } = marketSignals[id];
    const urls = [...new Set([...demand.sources, ...spending.sources, ...competition.sources, ...rivals.map(r => r.source)].map(s => s.url))];
    const pilot = pilotSources(id);
    assert.deepEqual(pilot.map(s => s.url), urls, id);
    const [ , sources] = cityDataWorkbook(id, ['opportunity']).sheets;
    assert.deepEqual(sources.rows.map(row => row[1].hyperlink), urls, id);
    const pair = comparisonResearch({ first: id, second: id === 'tokyo' ? 'london' : 'tokyo' }, 'opportunity');
    assert.deepEqual(pair.cities[0].sources, pilot, id);
    const pdf = Buffer.from(await buildCityReportPdf(id, ['opportunity'])).toString('latin1');
    assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 1, id + ' printable pilot stays together');
    for (const url of urls) {
      const escaped = url.replace(/[()]/g, match => '\\' + match);
      assert.ok(pdf.includes('/URI (' + escaped + ')'), id + ' · ' + url);
    }
  }
});
