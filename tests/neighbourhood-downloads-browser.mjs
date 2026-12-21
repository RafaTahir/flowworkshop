import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import ExcelJS from 'exceljs';
const api = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const webkit = process.env.FLOW_ENGINE === 'webkit';
const browser = await (webkit ? api.webkit.launch() : api.chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL }));
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const address = '/cities/new-york?areas=soho--chinatown#market-map';
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 800 }, hasTouch: true,
    isMobile: true, reducedMotion: 'reduce', acceptDownloads: true, serviceWorkers: 'block' });
  page.setDefaultTimeout(90000);
  const libraries = [];
  page.on('request', r => {
    if (/\/(?:comparisonPdf|comparisonWorkbook|exceljs\.min|jspdf\.es\.min)-/i.test(r.url())) libraries.push(r.url());
  });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(origin + address, { waitUntil: 'domcontentloaded' });
  const toggle = page.locator('.nm-buttons').first().getByRole('button', { name: 'Export' });
  await toggle.tap();
  const drawer = page.locator('.nm-downloads');
  await drawer.waitFor();
  assert.deepEqual(libraries, [], 'loading and opening the comparison should not download generator code');
  assert.ok(await drawer.evaluate(e => e.scrollWidth <= e.clientWidth + 1));
  for (const ext of ['pdf', 'xlsx']) {
    const button = drawer.getByRole('button', { name: ext === 'pdf' ? 'PDF brief' : 'Excel workbook' });
    const [file] = await Promise.all([page.waitForEvent('download'), button.tap()]);
    assert.equal(file.suggestedFilename(), 'flow-new-york-soho--chinatown.' + ext);
    const bytes = await readFile(await file.path());
    if (ext === 'pdf') {
      const pdf = bytes.toString('latin1');
      assert.ok(pdf.startsWith('%PDF-'));
      assert.equal(pdf.match(/\/Type \/Page\b/g)?.length, 2);
      assert.ok(pdf.includes('https://flowworkshop.vercel.app' + address));
    } else {
      const book = new ExcelJS.Workbook();
      await book.xlsx.load(bytes);
      assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Comparison', 'Field test', 'Sources']);
      assert.equal(book.worksheets[0].getCell('B5').value, 'SoHo');
      assert.equal(book.worksheets[0].getCell('C5').value, 'Chinatown');
      assert.equal(book.worksheets[0].getCell('B6').value, 24956);
      assert.equal(book.worksheets[0].getCell('C6').value, 8259);
      assert.ok(book.worksheets[1].getCell('G6').formula.includes('Matched'));
    }
    await drawer.getByText('Download again').waitFor();
  }
  await page.getByRole('button', { name: 'Swap locations' }).tap();
  assert.equal(await drawer.count(), 0);
  assert.deepEqual(errors, []);
  console.log('Lazy loading, PDF links and Excel data, field test formulas, small-screen download and cleared stale links passed.');
} finally { await browser.close(); }
