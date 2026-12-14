import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';
import { getNYCSectorBrief, NYC_SECTORS } from '../src/features/nyc/index.ts';
import { industryExcelFile, industryExcelFiles, industryPdfFile } from '../src/features/nyc/industryDownloads.ts';
import { industryWorkbook } from '../src/features/nyc/industryWorkbook.ts';
import { industryMeasures } from '../src/features/nyc/sectorNames.ts';

test('industry files are specific to one sector and measure, including grouped NAICS codes', () => {
  const urls = new Set();
  for (const { code } of NYC_SECTORS) {
    const brief = getNYCSectorBrief(code);
    const pdf = industryPdfFile(code);
    assert.equal(pdf.url, '/nyc/industries/' + code + '/flow-nyc-industry-' + code + '.pdf');
    const files = industryExcelFiles(brief);
    assert.equal(files.length, code === '92' ? 2 : code === '55' ? 3 : 4);
    for (const measure of Object.keys(industryMeasures)) {
      const file = industryExcelFile(brief, measure);
      if (measure === 'nonemployers' && ['55', '92'].includes(code) || measure === 'openings' && code === '92') {
        assert.equal(file, undefined);
        continue;
      }
      assert.equal(file.url, '/nyc/industries/' + code + '/' + file.download);
      assert.ok(file.download.startsWith('flow-nyc-industry-' + code + '-') && file.download.endsWith('.xlsx'));
      urls.add(file.url);
      const { title, sheets: [data, sources] } = industryWorkbook(brief, measure);
      assert.ok(title.includes(brief.title) && title.includes('NAICS ' + code));
      assert.equal(data.title, industryMeasures[measure]);
      assert.equal(data.rows.length, 6);
      assert.deepEqual(data.rows.slice(0, 5).map(row => row[0]), ['Bronx', 'Brooklyn', 'Manhattan', 'Queens', 'Staten Island']);
      assert.deepEqual(data.editableColumns, [data.columns.length - 1]);
      assert.ok(data.hasTotalRow && data.barColumn);
      assert.ok(sources.rows.length >= 4);
      for (const [link, publisher, scope] of sources.rows) {
        assert.ok(link.text && publisher && scope);
        assert.equal(new URL(link.hyperlink).protocol, 'https:');
      }
      for (const col of (measure === 'employers' ? [1, 2, 3] : [1, 2])) {
        const values = data.rows.slice(0, 5).map(row => row[col]);
        const total = data.rows[5][col];
        if (values.every(Number.isFinite)) assert.equal(total.result, values.reduce((a, b) => a + b, 0));
        else assert.equal(total, 'Incomplete');
      }
    }
  }
  assert.equal(urls.size, 77);
});

test('blank or withheld cells never masquerade as zeros or partial totals', () => {
  const rows = (code, measure) => industryWorkbook(getNYCSectorBrief(code), measure).sheets[0].rows;
  const openings = rows('11', 'openings');
  assert.equal(openings[3][1], 0);
  assert.match(openings[3][2], /Withheld/);
  assert.equal(openings[3][3], 'Unavailable');
  assert.equal(openings[5][3], 'Unavailable');
  const businesses = rows('21', 'nonemployers');
  assert.equal(businesses[4][1], 'No published row');
  assert.equal(businesses[5][1], 'Incomplete');
  assert.equal(businesses[5][3], 'Unavailable');
});

test('Excel preserves annual USD, payroll changes, source links, distributions and live formulas', async () => {
  const brief = getNYCSectorBrief('52');
  for (const { measure } of industryExcelFiles(brief)) {
    const bytes = await buildSelectionWorkbook(industryWorkbook(brief, measure));
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(bytes);
    assert.deepEqual(book.worksheets.map(s => s.name), ['Boroughs', 'Sources']);
    const sheet = book.getWorksheet('Boroughs');
    const links = book.getWorksheet('Sources').getColumn(1).values.map(v => v?.hyperlink);
    assert.equal(sheet.getCell('A2').text, industryMeasures[measure]);
    assert.equal(sheet.getCell('A12').text, 'Five boroughs');
    assert.match(sheet.getCell('B12').formula, /COUNT\(B6:B10\)=5/);
    assert.match(sheet.autoFilter, /10$/);
    assert.equal(sheet.getCell(measure === 'openings' ? 'E6' : 'F6').fill.fgColor.argb, 'FFFFF1CC');
    if (measure === 'employers') {
      assert.equal(sheet.getCell('D12').result, 154040286259);
      assert.equal(sheet.getCell('E12').result, 361337 / 12191);
      for (const { url } of brief.rows) assert.ok(links.includes(url));
    } else if (measure === 'jobsTrend') {
      assert.equal(sheet.getCell('D12').result, 12887);
      assert.equal(sheet.getCell('E12').result, 12887 / 364629);
      assert.match(sheet.getCell('E8').formula, /\(C8-B8\)\/B8/);
      assert.match(sheet.getCell('A3').text, /preliminary/);
      for (const { url } of brief.jobsTrend.sources) assert.ok(links.includes(url));
    } else if (measure === 'nonemployers') {
      assert.equal(sheet.getCell('C12').result, 4219522000);
      assert.equal(sheet.getCell('D12').result, 4219522000 / 30466);
      assert.match(sheet.getCell('E8').text, /Low noise/);
    } else {
      assert.equal(sheet.getCell('D12').result, -309);
      assert.match(sheet.getCell('D8').formula, /B8-C8/);
    }
  }
});
