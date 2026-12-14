import assert from 'node:assert/strict';
import test from 'node:test';
import { releasedCities } from '../src/data/cityReleases.ts';
import ExcelJS from 'exceljs';
import { buildCityReportPdf } from '../src/features/cities/cityReportPdf.ts';
import { buildCityDataWorkbook } from '../src/features/cities/cityDataWorkbook.ts';
import { cityDataSections, cityReportShareLink, readCityReportFragment } from '../src/features/cities/cityReportSections.ts';

test('all city report combinations round-trip using only public IDs in guide order', () => {
  for (const { id } of releasedCities) {
    for (let mask = 1; mask < 2 ** cityDataSections.length; mask++) {
      const items = cityDataSections.filter((_, i) => mask & (1 << i));
      const url = new URL(cityReportShareLink('https://example.org/client?private=1#notes', id, [...items].reverse()));
      assert.equal(url.href, 'https://example.org/cities/' + id + '#city-report-' + items.join('-'));
      assert.deepEqual(readCityReportFragment(url.hash), items);
    }
  }
});

test('ignore unrelated, malformed and duplicate report fragments', () => {
  for (const hash of ['', '#city-local-market', '#city-report-', '#city-report-title', '#city-report-plan-plan',
    '#city-report-spending-', '#city-report-plan%20', '#city-report-demand-note', '#city-report-' + 'x'.repeat(500)]) {
    assert.equal(readCityReportFragment(hash), null, hash);
  }
  assert.equal(cityReportShareLink('https://example.org', 'sydney', []), 'https://example.org/cities/sydney');
});

test('each PDF page and Excel tab reopens exactly the topics in the file', async () => {
  for (const [city, sections] of [['new-york', ['competition', 'opportunity']], ['mumbai', cityDataSections], ['sydney', ['plan']]]) {
    const url = 'https://flowworkshop.vercel.app/cities/' + city + '#city-report-' + sections.join('-');
    const pdf = Buffer.from(await buildCityReportPdf(city, sections)).toString('latin1');
    const pages = [...pdf.matchAll(/\/Type \/Page\b[\s\S]*?endobj/g)];
    assert.ok(pages.length > 0);
    for (const [page] of pages) assert.ok(page.includes('/URI (' + url + ')'), city);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await buildCityDataWorkbook(city, sections));
    for (const tab of workbook.worksheets) {
      const link = tab.getRow(1).getCell(tab.getRow(5).cellCount);
      assert.equal(link.text, 'Customize in Flow', tab.name);
      assert.equal(link.hyperlink, url, tab.name);
      assert.notEqual(tab.getCell('A1').text, link.text, tab.name);
    }
  }
});
