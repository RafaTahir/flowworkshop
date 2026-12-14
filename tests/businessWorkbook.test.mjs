import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';
import { buildBusinessWorkbook } from '../src/features/cities/businessWorkbook.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { cityReportOrigin } from '../src/features/cities/cityReportSections.ts';

async function open(city, priority) {
  const bytes = await buildBusinessWorkbook(city, priority);
  assert.ok(bytes instanceof Uint8Array);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Field test', 'Local evidence', 'Sources',
    ...(priority === 'finance' ? ['Screening prices'] : [])]);
  return book.worksheets;
}

test('each of the 72 selections exports only its own test, evidence, qualifications and links', async () => {
  let selections = 0;
  for (const { id } of releasedCities) {
    const guide = cityHubContent[id];
    for (const priority of guide.priorities) {
      const [tracker, evidence, sources] = await open(id, priority.id);
      selections++;
      assert.equal(tracker.getCell('A1').text, `Flow  /  ${guide.name}  /  ${priority.title}`);
      assert.ok(tracker.getCell('A3').text.startsWith(priority.test));
      assert.equal(evidence.getCell('A3').text, priority.scope);
      assert.equal(evidence.rowCount, 9);
      assert.equal(sources.getCell('C6').hyperlink, cityReportOrigin + cityHubPath(id) + '#business-' + priority.id);
      let sourceRow = 7;
      for (const link of priority.links ?? []) {
        assert.deepEqual(sources.getCell('C' + sourceRow++).value, { text: link.title, hyperlink: new URL(link.url, cityReportOrigin).href });
      }
      let row = 6;
      for (const [label, key] of [['Demand', 'demand'], ['Competition', 'competition'], ['Costs', 'cost'], ['Rules', 'rules']]) {
        const item = priority[key];
        assert.deepEqual(evidence.getRow(row).values.slice(1, 5), [
          label + '\n' + item.title, item.reading, item.scope + '\n' + item.period, item.limit,
        ]);
        assert.equal(evidence.getCell('E' + row++).fill.fgColor.argb, 'FFFFF1CC');
        for (const source of item.sources) {
          assert.deepEqual(sources.getRow(sourceRow).values.slice(1, 5), [
            label, source.publisher, { text: source.title, hyperlink: source.url }, item.period,
          ]);
          assert.equal(sources.getCell('E' + sourceRow++).fill.fgColor.argb, 'FFFFF1CC');
        }
      }
      assert.equal(sources.rowCount, sourceRow - 1);
    }
  }
  assert.equal(selections, 72);
});

test('four sortable rounds guard incomplete, pasted, impossible and zero counts before calculating rates', async () => {
  const [tracker] = await open('new-york', 'finance');
  assert.equal(tracker.autoFilter, 'A5:H9');
  const [bars] = tracker.conditionalFormattings;
  assert.equal(bars.ref, 'F6:F9');
  assert.deepEqual(bars.rules[0].cfvo.map(stop => stop.value), [0, 1]);
  for (let n = 6; n <= 9; n++) {
    for (const col of 'BCDEGH') {
      const cell = tracker.getCell(col + n);
      assert.equal(cell.value, null);
      assert.equal(cell.fill.fgColor.argb, 'FFFFF1CC');
    }
    for (const col of 'DE') {
      const validation = tracker.getCell(col + n).dataValidation;
      assert.equal(validation.type, 'whole');
      assert.equal(validation.operator, 'greaterThanOrEqual');
      assert.deepEqual(validation.formulae, [0]);
    }
    assert.deepEqual(tracker.getCell('G' + n).dataValidation.formulae, ['"Review,Repeat,Revise,Stop"']);
    const rate = tracker.getCell('F' + n);
    assert.equal(rate.result, 'Enter counts');
    assert.equal(rate.numFmt, '0.0%');
    const range = `D${n}:E${n}`;
    for (const guard of [`COUNT(${range})<>COUNTA(${range})`, `MIN(${range})<0`, `INT(D${n})<>D${n}`, `INT(E${n})<>E${n}`,
      `COUNT(${range})<2,"Enter counts"`, `E${n}>D${n},"Check counts"`, `D${n}=0,"No attempts"`, `LEN(TRIM(C${n}))=0,"Add goal",E${n}/D${n}`]) {
      assert.ok(rate.formula.includes(guard), guard);
    }
  }
});

test('unknown cities and opportunities cannot fall back to another market', async () => {
  for (const [city, priority] of [['constructor', 'finance'], ['nairobi', 'finance'], ['new-york', ''], ['new-york', 'digital-services']]) {
    await assert.rejects(buildBusinessWorkbook(city, priority), RangeError);
  }
});
