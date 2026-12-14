// Run against a preview containing the generated city PDF and Excel files.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import ExcelJS from 'exceljs';
import { unzipSync } from 'fflate';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const url = new URL('/cities/sydney', process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').href;
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
const guide = 'flow-sydney-market-guide.pdf', selectedGuide = 'flow-sydney-market-guide-selected.pdf';
const data = 'flow-sydney-market-data.xlsx';
const full = 'flow-sydney-market-kit.zip', selected = 'flow-sydney-market-kit-selected.zip';

async function unpack(bytes, pdf) {
  const files = unzipSync(bytes);
  assert.deepEqual(Object.keys(files).sort(), [data, pdf].sort());
  const report = Buffer.from(files[pdf]);
  assert.equal(report.subarray(0, 5).toString(), '%PDF-');
  assert.match(report.subarray(-100).toString(), /%%EOF/);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(files[data]);
  assert.equal(book.getWorksheet('Opportunity').getCell('F5').text, 'Occupied nights');
  return { files, sheets: book.worksheets.map(sheet => sheet.name) };
}

try {
  const context = await browser.newContext({
    viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', acceptDownloads: true,
  });
  context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 30_000));
  const page = await context.newPage();
  const downloads = [];
  page.on('download', file => downloads.push(file.suggestedFilename()));
  async function save(control, filename) {
    const [file] = await Promise.all([page.waitForEvent('download'), control.tap()]);
    assert.equal(file.suggestedFilename(), filename);
    assert.equal(await file.failure(), null);
    return readFile(await file.path());
  }

  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Customize PDF or Excel' }).tap();
  const dialog = page.getByRole('dialog', { name: 'Customize PDF or Excel' });
  const button = name => dialog.getByRole('button', { name, exact: true });
  const pair = button('Download both (ZIP)');
  const retry = dialog.getByRole('link', { name: 'Save ZIP again', exact: true });
  assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().width <= innerWidth));
  const complete = await unpack(await save(pair, full), guide);
  for (const name of ['Demand', 'Spending', 'Competitors', 'Local evidence', '90-day plan', 'Sources']) {
    assert.ok(complete.sheets.includes(name), name);
  }
  for (const [path, name] of [['/guide.pdf', guide], ['/data.xlsx', data]]) {
    const response = await page.request.get(url + path);
    assert.equal(response.status(), 200);
    assert.ok((await response.body()).equals(complete.files[name]), name + ' must match the published file');
  }

  await button('Clear').tap();
  assert.ok(await pair.isDisabled());
  assert.equal(await retry.count(), 0);
  const tiles = dialog.getByRole('group', { name: 'Report sections' });
  for (const name of ['Competition', 'Opportunity']) await tiles.getByRole('button', { name, exact: true }).tap();
  const bytes = await save(pair, selected);
  const partial = await unpack(bytes, selectedGuide);
  assert.deepEqual(partial.sheets, ['Benchmark', 'Family breakfast', 'Competitors', 'Opportunity', 'Sources']);
  assert.ok(partial.files[selectedGuide].length < complete.files[guide].length);
  assert.ok(bytes.equals(await save(retry, selected)), 'Repeat save must reuse the selected ZIP');
  await button('Select all').tap();
  assert.equal(await retry.count(), 0);

  await page.route(url + '/data.xlsx', route => route.fulfill({ status: 503, body: 'Unavailable' }), { times: 1 });
  const failure = page.waitForResponse(response => response.url() === url + '/data.xlsx' && response.status() === 503);
  await Promise.all([failure, pair.tap()]);
  for (const [name, path] of [['Download the full PDF', 'guide.pdf'], ['Download the full workbook', 'data.xlsx']]) {
    const link = dialog.getByRole('link', { name, exact: true });
    await link.waitFor();
    assert.equal(new URL(await link.getAttribute('href'), url).href, url + '/' + path);
  }
  assert.equal(await retry.count(), 0);
  assert.deepEqual(downloads, [full, selected, selected], 'A failed ZIP must never download a substitute automatically');
  await context.close();
  console.log('Sydney ZIP exports passed at 320px, including published files, custom sections, retry and fallback.');
} finally {
  await browser.close();
}
