import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { cityReportOrigin } from '../src/features/cities/cityReportSections.ts';
import { buildSectorWorkbook } from '../src/features/cities/sectorWorkbook.ts';

async function open(business, ids) {
  const bytes = await buildSectorWorkbook(business, ids);
  assert.ok(bytes instanceof Uint8Array);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  return book.worksheets;
}

for (const [business, size] of [['retail', 24], ['food-service', 24], ['digital-services', 23]]) {
  test(`${business} keeps the local offer, evidence and original links for all ${size} eligible cities`, async () => {
    const cities = releasedCities.filter(city => business !== 'digital-services' || city.id !== 'new-york');
    assert.equal(cities.length, size);
    const sheets = await open(business, cities.map(city => city.id));
    assert.deepEqual(sheets.map(sheet => sheet.name), ['Opportunities', 'Field test', 'Local evidence', 'Sources']);
    const [directory, tracker, evidence, sources] = sheets;
    for (const [i, sheet] of sheets.entries()) {
      assert.equal(sheet.autoFilter, 'A5:' + 'GHHF'[i] + sheet.rowCount);
      assert.equal(sheet.views[0].ySplit, 5);
      assert.equal(sheet.getRow(6).getCell(sheet.columnCount).fill.fgColor.argb, 'FFFFF1CC');
    }
    assert.equal(directory.rowCount, size + 5);
    assert.equal(tracker.rowCount, size + 5);
    let detail = 6, citation = 6;
    for (const [i, { id, name, country, region }] of cities.entries()) {
      const item = cityHubContent[id].priorities.find(priority => priority.id === business);
      assert.deepEqual(directory.getRow(6 + i).values.slice(1, 7), [
        name, country, region, { text: item.title, hyperlink: cityReportOrigin + cityHubPath(id) + '#business-' + business },
        item.scope, item.test,
      ]);
      assert.equal(tracker.getCell('A' + (6 + i)).text, name);
      for (const [label, key] of [['Demand', 'demand'], ['Competition', 'competition'], ['Costs', 'cost'], ['Rules', 'rules']]) {
        const fact = item[key];
        assert.deepEqual(evidence.getRow(detail++).values.slice(1, 8), [
          name, label, fact.title, fact.reading, fact.scope, fact.period, fact.limit,
        ]);
        for (const { title, publisher, url } of fact.sources) {
          assert.deepEqual(sources.getRow(citation++).values.slice(1, 6), [
            name, label, publisher, { text: title, hyperlink: url }, fact.period,
          ]);
        }
      }
      for (const link of item.links ?? []) {
        assert.deepEqual(sources.getRow(citation++).values.slice(1, 5), [
          name, 'Related', 'Flow', { text: link.title, hyperlink: new URL(link.url, cityReportOrigin).href },
        ]);
      }
    }
    assert.equal(evidence.rowCount, detail - 1);
    assert.equal(sources.rowCount, citation - 1);
  });
}

test('a shortlist keeps its chosen order and independently sortable, guarded city results', async () => {
  const [directory, tracker, evidence, sources] = await open('retail', ['tokyo', 'lagos', 'berlin']);
  for (const sheet of [directory, tracker, evidence, sources]) {
    assert.deepEqual([...new Set(sheet.getColumn('A').values.slice(6))], ['Tokyo', 'Lagos', 'Berlin']);
  }
  const [bars] = tracker.conditionalFormattings;
  assert.equal(bars.ref, 'F6:F8');
  assert.deepEqual(bars.rules[0].cfvo.map(stop => stop.value), [0, 1]);
  for (let n = 6; n <= 8; n++) {
    for (const col of 'BCDEGH') {
      const cell = tracker.getCell(col + n);
      assert.equal(cell.value, null);
      assert.equal(cell.fill.fgColor.argb, 'FFFFF1CC');
    }
    for (const col of 'DE') {
      const rule = tracker.getCell(col + n).dataValidation;
      assert.equal(rule.type, 'whole');
      assert.equal(rule.operator, 'greaterThanOrEqual');
      assert.deepEqual(rule.formulae, [0]);
    }
    assert.deepEqual(tracker.getCell('G' + n).dataValidation.formulae, ['"Review,Repeat,Revise,Stop"']);
    const rate = tracker.getCell('F' + n);
    assert.equal(rate.result, 'Enter counts');
    assert.equal(rate.numFmt, '0.0%');
    const counts = `D${n}:E${n}`;
    for (const guard of [`COUNT(${counts})<>COUNTA(${counts})`, `MIN(${counts})<0`, `INT(D${n})<>D${n}`, `INT(E${n})<>E${n}`,
      `COUNT(${counts})<2,"Enter counts"`, `E${n}>D${n},"Check counts"`, `D${n}=0,"No attempts"`, `LEN(TRIM(C${n}))=0,"Add goal",E${n}/D${n}`]) {
      assert.ok(rate.formula.includes(guard), guard);
    }
  }
});

test('one selected city keeps the four-round workbook and any specialty pricing sheet', async () => {
  for (const [business, id] of [['food-service', 'nairobi'], ['finance', 'new-york']]) {
    const sheets = await open(business, [id]);
    assert.deepEqual(sheets.map(sheet => sheet.name), ['Field test', 'Local evidence', 'Sources',
      ...(business === 'finance' ? ['Screening prices'] : [])]);
    assert.equal(sheets[0].getCell('A5').text, 'Round');
    assert.equal(sheets[0].autoFilter, 'A5:H9');
    assert.equal(sheets[2].getCell('C6').hyperlink, cityReportOrigin + cityHubPath(id) + '#business-' + business);
  }
});

test('invalid selections cannot silently add, drop or substitute markets', async () => {
  for (const [business, ids] of [['retail', []], ['retail', ['tokyo', 'tokyo']], ['retail', ['tokyo', 'unknown']],
    ['digital-services', ['new-york']], ['finance', ['new-york', 'paris']], ['other', ['london']]]) {
    await assert.rejects(buildSectorWorkbook(business, ids), RangeError);
  }
});
