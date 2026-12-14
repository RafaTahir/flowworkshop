import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { unzipSync } from 'fflate';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityDataSections } from '../src/features/cities/cityReportSections.ts';
import { buildCityReportPair } from '../src/features/cities/cityReportPair.ts';
import { marketSignals, pilotSources } from '../src/features/cities/marketSignals/index.ts';

test('all city pairs match their selected PDF and workbook sections and preserve the pilot sources', async () => {
  for (const { id } of releasedCities) {
    const controller = new AbortController();
    const bytes = await buildCityReportPair(id, ['competition', 'opportunity'], controller.signal);
    const files = unzipSync(bytes);
    const pdf = 'flow-' + id + '-market-guide-selected.pdf';
    const xlsx = 'flow-' + id + '-market-data.xlsx';
    assert.deepEqual(Object.keys(files).sort(), [pdf, xlsx].sort());
    const report = Buffer.from(files[pdf]).toString('latin1');
    assert.ok(report.startsWith('%PDF-'));
    for (const item of pilotSources(id)) assert.ok(report.includes('/URI (' + item.url + ')'), item.title);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(files[xlsx]);
    const competitors = book.getWorksheet('Competitors');
    assert.equal(competitors.rowCount, marketSignals[id].rivals.length + 5);
    assert.ok(book.getWorksheet('Opportunity') && book.getWorksheet('Sources'));
    assert.ok(!book.getWorksheet('Demand') && !book.getWorksheet('Spending'));
  }
});

test('paired downloads reject empty selections, error pages and a cancelled request', async t => {
  const cancelled = new AbortController();
  cancelled.abort();
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('<html>Not found</html>'));
  await assert.rejects(buildCityReportPair('sydney', cityDataSections, cancelled.signal), { name: 'AbortError' });
  assert.equal(fetch.mock.callCount(), 0);
  const { signal } = new AbortController();
  await assert.rejects(buildCityReportPair('sydney', [], signal), RangeError);
  await assert.rejects(buildCityReportPair('sydney', cityDataSections, signal), /Invalid download/);
  assert.equal(fetch.mock.callCount(), 1);
});
