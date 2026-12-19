// Run against a preview containing the generated city PDF and Excel files.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import ExcelJS from 'exceljs';
import { unzipSync } from 'fflate';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const url = new URL('/cities/sydney', process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').href;
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
const guide = 'flow-sydney-market-guide.pdf', selectedGuide = 'flow-sydney-pilot-kit.pdf';
const data = 'flow-sydney-market-data.xlsx';
const full = 'flow-sydney-market-kit.zip', selected = 'flow-sydney-pilot-kit.zip';
const marketBrief = 'flow-sydney-market-brief.zip';
const brief = ['Demand', 'Spending', 'Competition'];
const pilot = ['Competition', 'Opportunity'];
const all = ['Demand', 'Customer reach', 'Spending', 'Competition', 'Opportunity', 'City atlas', 'Local evidence', '90-day plan'];

async function unpack(bytes, pdf, sections) {
  const files = unzipSync(bytes);
  const workbook = pdf === guide ? data : pdf.replace('.pdf', '.xlsx');
  assert.deepEqual(Object.keys(files).sort(), [workbook, pdf].sort());
  const report = Buffer.from(files[pdf]);
  assert.equal(report.subarray(0, 5).toString(), '%PDF-');
  assert.match(report.subarray(-100).toString(), /%%EOF/);
  const bookmarks = report.toString('latin1').matchAll(/\/Title \(([^)]*)\)\s*\/Parent \d+ 0 R/g);
  // Short guides omit the linked contents and PDF outline.
  assert.deepEqual(Array.from(bookmarks, match => match[1]), sections.length >= 3 ? sections : []);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(files[workbook]);
  if (sections.includes('Opportunity')) assert.equal(book.getWorksheet('Opportunity').getCell('F5').text, 'Occupied nights');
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
  const quick = dialog.getByRole('group', { name: 'Quick selections', exact: true });
  const preset = name => quick.getByRole('button', { name, exact: true });
  const tiles = dialog.getByRole('group', { name: 'Report sections' });
  const tile = name => tiles.getByRole('button', { name, exact: true });
  const pair = button('Download both (ZIP)');
  const retry = dialog.getByRole('link', { name: 'Save ZIP again', exact: true });
  async function expectSelection(sections, active = null) {
    const pressed = await tiles.getByRole('button', { pressed: true }).allTextContents();
    assert.deepEqual(pressed.map(text => text.trim()), sections);
    for (const name of ['Market brief', 'Pilot kit']) {
      assert.equal(await preset(name).getAttribute('aria-pressed'), String(active === name));
    }
    for (const name of ['Select all', 'Clear']) assert.equal(await preset(name).getAttribute('aria-pressed'), null);
    assert.equal(await retry.count(), 0, 'Changing sections must clear the previous ZIP');
  }
  async function choose(control, sections, active) {
    const before = downloads.length;
    await control.tap();
    await expectSelection(sections, active);
    assert.equal(downloads.length, before, 'Choosing sections cannot start a download');
  }
  assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().width <= innerWidth));
  await expectSelection(all);
  const complete = await unpack(await save(pair, full), guide, all);
  for (const name of ['Demand', 'Digital reach', 'Building footprint', 'Spending', 'Household budget', 'Competitors', 'Local evidence', '90-day plan', 'Sources']) {
    assert.ok(complete.sheets.includes(name), name);
  }
  for (const [path, name] of [['/guide.pdf', guide], ['/data.xlsx', data]]) {
    const response = await page.request.get(url + path);
    assert.equal(response.status(), 200);
    assert.ok((await response.body()).equals(complete.files[name]), name + ' must match the published file');
  }

  await retry.waitFor();
  await choose(preset('Market brief'), brief, 'Market brief');
  const market = await unpack(await save(pair, marketBrief), 'flow-sydney-market-brief.pdf', brief);
  assert.deepEqual(market.sheets, ['Demand', 'Spending', 'Household budget', 'Benchmark', 'Family breakfast', 'Competitors', 'Sources']);
  await retry.waitFor();
  await choose(preset('Pilot kit'), pilot, 'Pilot kit');
  const kit = await unpack(await save(pair, selected), selectedGuide, pilot);
  assert.deepEqual(kit.sheets, ['Benchmark', 'Family breakfast', 'Competitors', 'Opportunity', 'Sources']);
  await retry.waitFor();
  await choose(tile('Demand'), ['Demand', ...pilot]);
  await choose(preset('Clear'), []);
  assert.ok(await pair.isDisabled());
  await choose(tile('Competition'), ['Competition']);
  await choose(tile('Opportunity'), pilot, 'Pilot kit');
  const bytes = await save(pair, selected);
  const partial = await unpack(bytes, selectedGuide, pilot);
  assert.deepEqual(partial.sheets, kit.sheets);
  assert.ok(partial.files[selectedGuide].length < complete.files[guide].length);
  assert.ok(bytes.equals(await save(retry, selected)), 'Repeat save must reuse the selected ZIP');
  await choose(preset('Select all'), all);

  await page.route(url + '/data.xlsx', route => route.fulfill({ status: 503, body: 'Unavailable' }), { times: 1 });
  const failure = page.waitForResponse(response => response.url() === url + '/data.xlsx' && response.status() === 503);
  await Promise.all([failure, pair.tap()]);
  for (const [name, path] of [['Download the full PDF', 'guide.pdf'], ['Download the full workbook', 'data.xlsx']]) {
    const link = dialog.getByRole('link', { name, exact: true });
    await link.waitFor();
    assert.equal(new URL(await link.getAttribute('href'), url).href, url + '/' + path);
  }
  assert.equal(await retry.count(), 0);
  assert.deepEqual(downloads, [full, marketBrief, selected, selected, selected], 'A failed ZIP must never download a substitute automatically');
  await context.close();
  console.log('Sydney ZIP exports passed at 320px, including published files, quick selections, custom sections, retry and fallback.');
} finally {
  await browser.close();
}
