import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { releasedCities } from '../src/data/cityReleases.ts';
import { businessLabel } from '../src/features/cities/businessCatalog.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { screeningBenchmark } from '../src/features/cities/marketSignals/newYorkInvesting.ts';
import { marketSignals } from '../src/features/cities/marketSignals/index.ts';
import { buildShortlistWorkbook } from '../src/features/entry/shortlistWorkbook.ts';

const open = async ids => {
  const bytes = await buildShortlistWorkbook(ids);
  assert.ok(bytes instanceof Uint8Array);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(bytes);
  assert.deepEqual(workbook.worksheets.map(sheet => sheet.name), ['Tracker', 'Progress', 'Opportunities', 'Market data', 'Competitors', 'Sources']);
  return workbook.worksheets;
};

test('shortlist tracker follows the saved order, supports a single city and counts only the selected rows', async () => {
  for (const ids of [['tokyo'], ['sydney', 'new-york', 'lagos']]) {
    const [tracker, progress, opportunities, figures, competitors, sources] = await open(ids);
    const cities = ids.map(id => releasedCities.find(city => city.id === id));
    const statuses = ['Not started', 'In progress', 'Blocked', 'Done'];
    const last = ids.length + 5;
    assert.equal(tracker.autoFilter, 'A5:H' + last);
    for (const [index, city] of cities.entries()) {
      const row = tracker.getRow(6 + index);
      assert.equal(row.getCell(1).text, city.name);
      assert.equal(row.getCell(1).hyperlink, 'https://flowworkshop.vercel.app/cities/' + city.id);
      assert.equal(row.getCell(2).text, marketSignals[city.id].focus);
      assert.equal(row.getCell(3).text, marketSignals[city.id].opportunity.test);
      assert.equal(row.getCell(4).text, 'Not started');
      assert.equal(row.getCell(4).dataValidation.type, 'list');
      assert.deepEqual(row.getCell(4).dataValidation.formulae, ['"' + statuses.join(',') + '"']);
      assert.equal(row.getCell(6).numFmt, 'dd mmm yyyy');
      for (let i = 4; i <= 8; i++) assert.equal(row.getCell(i).fill.fgColor.argb, 'FFFFF1CC');
    }
    const states = 'Tracker!$D$6:$D$' + last;
    for (const [i, label] of [...statuses, 'Check status'].entries()) {
      const n = 6 + i, row = progress.getRow(n);
      assert.equal(row.getCell(1).text, label);
      assert.equal(row.getCell(2).result, i ? 0 : ids.length);
      assert.equal(row.getCell(3).result, i ? 0 : 1);
      assert.ok(row.getCell(3).formula.includes(`B${n}/ROWS(${states})`));
      if (i < 4) assert.ok(row.getCell(2).formula.includes(`COUNTIF(${states},A${n})`));
      else for (const value of statuses) assert.ok(row.getCell(2).formula.includes(`-COUNTIF(${states},"${value}")`));
    }
    const bars = progress.conditionalFormattings[0];
    assert.equal(bars.ref, 'C6:C10');
    assert.deepEqual(bars.rules[0].cfvo.map(stop => stop.value), [0, 1]);
    assert.deepEqual(opportunities.getColumn(1).values.slice(6), cities.flatMap(city => [city.name, city.name, city.name]));
    for (const sheet of [figures, competitors, sources]) {
      assert.deepEqual([...new Set(sheet.getColumn(1).values.slice(6))], cities.map(city => city.name));
    }
  }
});

test('all 24 cities keep the original figures, units, geography, dates and evidence links without cross-market totals', async () => {
  const [tracker, , opportunities, figures, competitors, sources] = await open(releasedCities.map(city => city.id));
  assert.equal(tracker.rowCount, 29);
  assert.equal(opportunities.autoFilter, 'A5:H77');
  assert.equal(figures.conditionalFormattings.length, 0);
  let opportunity = 6, observation = 6, offer = 6, source = 6;
  for (const { id, name, country } of releasedCities) {
    const guideUrl = 'https://flowworkshop.vercel.app/cities/' + id;
    for (const item of cityHubContent[id].priorities) {
      const row = opportunities.getRow(opportunity++);
      const download = guideUrl + '/flow-' + id + '-' + item.id;
      assert.deepEqual(row.values.slice(1, 7), [
        name, businessLabel(item.id), { text: item.title, hyperlink: guideUrl + '#business-' + item.id },
        item.test.split(/(?<=[.!?])\s+/)[0], { text: 'PDF', hyperlink: download + '.pdf' }, { text: 'Excel', hyperlink: download + '.xlsx' },
      ]);
      assert.deepEqual(row.getCell(7).dataValidation.formulae, ['"Review,Run test,Hold,Pass"']);
      for (const column of [7, 8]) {
        assert.equal(row.getCell(column).value, null);
        assert.equal(row.getCell(column).fill.fgColor.argb, 'FFFFF1CC');
      }
    }
    const data = marketSignals[id];
    for (const [key, topic] of [['demand', 'Demand'], ['spending', 'Spending'], ['competition', 'Competition']]) {
      const series = data[key];
      for (const point of series.points) {
        const row = figures.getRow(observation++);
        assert.deepEqual(row.values.slice(1), [name, topic, series.title, point.label, point.value, series.unit, series.scope, series.period]);
        assert.equal(typeof row.getCell(5).value, 'number');
        assert.match(row.getCell(5).numFmt, /^#,##0(\.0+)?$/);
      }
      for (const reference of series.sources) {
        assert.deepEqual(sources.getRow(source++).values.slice(1), [
          name, country, topic, series.title, { text: reference.title, hyperlink: reference.url }, series.note,
        ]);
      }
    }
    if (id === 'new-york') {
      for (const point of screeningBenchmark.points) {
        const row = figures.getRow(observation++);
        assert.deepEqual(row.values.slice(1), [
          name, 'Stock screening', screeningBenchmark.title, point.label, point.value, 'US$ per month',
          screeningBenchmark.scope, screeningBenchmark.period,
        ]);
        assert.equal(row.getCell(5).numFmt, '#,##0.00');
      }
      for (const ref of screeningBenchmark.sources) {
        assert.deepEqual(sources.getRow(source++).values.slice(1), [
          name, country, 'Stock screening', screeningBenchmark.title, { text: ref.title, hyperlink: ref.url }, screeningBenchmark.note,
        ]);
      }
    }
    for (const rival of data.rivals) {
      assert.deepEqual(competitors.getRow(offer++).values.slice(1, 6), [
        name, { text: rival.name, hyperlink: rival.source.url }, rival.offer, rival.channel, rival.scope,
      ]);
    }
  }
  assert.equal(figures.rowCount, observation - 1);
  assert.equal(sources.rowCount, source - 1);
  assert.equal(competitors.rowCount, offer - 1);
});

test('empty, duplicate and unknown city selections cannot produce a workbook', async () => {
  for (const ids of [[], ['paris', 'paris'], ['missing']]) await assert.rejects(buildShortlistWorkbook(ids), RangeError);
});
