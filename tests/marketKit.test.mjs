import test from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync } from 'fflate';
import { cityReportPdfs } from '../scripts/city-report-pdfs.ts';
import { marketRegionPath, marketRegions } from '../src/data/marketRegions.ts';
import { cityReportDownloads } from '../src/features/cities/cityReportSections.ts';

test('a regional ZIP bundles exactly the same public PDF and XLSX served by Vite', async () => {
  let handle;
  cityReportPdfs().configureServer({ middlewares: { use(handler) { handle = handler; } } });
  const read = (url, method = 'GET') => new Promise((resolve, reject) => {
    const headers = {};
    handle({ method, url }, {
      setHeader(key, value) { headers[key] = value; },
      end(bytes) { resolve({ bytes, headers }); },
    }, error => error ? reject(error) : resolve(null));
  });
  const region = marketRegions.find(row => row.name === 'Middle East');
  const url = marketRegionPath(region, 'zip');
  assert.equal(await read(url, 'POST'), null);
  assert.equal(await read('/markets/flow-unknown-markets.zip'), null);
  const [zip, head, regionalPdf, regionalXlsx] = await Promise.all([
    read(url + '?ignored=true'), read(url, 'HEAD'),
    read(marketRegionPath(region, 'pdf')), read(marketRegionPath(region, 'xlsx')),
  ]);
  assert.equal(head.bytes, undefined);
  assert.equal(head.headers['Content-Length'], zip.bytes.length);
  assert.equal(zip.headers['Content-Type'], 'application/zip');
  assert.equal(zip.headers['Content-Disposition'], 'attachment; filename="flow-middle-east-markets.zip"');
  const files = unzipSync(zip.bytes);
  const { paths } = cityReportDownloads('dubai');
  assert.deepEqual(Object.keys(files), ['00 Start here.pdf', '01 Market brief.pdf', '02 Market tracker.xlsx',
    'Dubai/01 City guide.pdf', 'Dubai/02 City data.xlsx', 'Dubai/03 Test an offer.pdf',
    'Dubai/04 Test results.xlsx', 'Dubai/05 Launch plan.pdf', 'Dubai/06 Launch tracker.xlsx',
    ...[' brief.pdf', ' tracker.xlsx'].flatMap(suffix => ['Digital services', 'Retail', 'Food service']
      .map(label => 'Dubai/Opportunities/' + label + suffix))]);
  for (const [name, response] of [
    ['01 Market brief.pdf', regionalPdf], ['02 Market tracker.xlsx', regionalXlsx],
    ['Dubai/01 City guide.pdf', await read(paths.pdf)], ['Dubai/02 City data.xlsx', await read(paths.xlsx)],
  ]) assert.ok(Buffer.from(files[name]).equals(response.bytes), name);
  for (const [name, bytes] of Object.entries(files)) {
    if (name.endsWith('.xlsx')) assert.ok(unzipSync(bytes)['xl/workbook.xml'], name);
    else assert.equal(Buffer.from(bytes.subarray(0, 5)).toString(), '%PDF-');
  }
});
