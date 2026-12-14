/** Open the NYC volunteer card in Chromium. Set FLOW_PDF_PYTHON to Python with pypdf. */
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const sources = [8, 33].map(n => 'https://www.spglobal.com/spdji/en/documents/methodologies/methodology-sp-shariah-indices.pdf#page=' + n);
const orders = ['summary-first', 'calculation-first'];
const button = (area, name) => area.getByRole('button', { name, exact: true });
const fit = area => area.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth + 1);

async function downloadTally(page, study, activate, scope, name) {
  const link = study.getByRole('link', { name: 'Tally choices in Excel', exact: true });
  const filename = 'flow-nyc-explanations-' + scope + '.xlsx';
  assert.equal(await link.getAttribute('href'), '/nyc/investing/examples/' + filename);
  const [file] = await Promise.all([page.waitForEvent('download'), activate(link)]);
  assert.equal(file.suggestedFilename(), filename);
  assert.equal(await file.failure(), null);
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile(await file.path());
  assert.equal(book.title, 'Flow · ' + name + ' · Investing research');
  const sheet = book.getWorksheet('Tally');
  assert.ok(sheet.getCell('B10').formula.includes('B6/B$9'));
  assert.ok(sheet.getCell('C10').formula.includes('C7/C$9'));
  for (const [index, order] of orders.entries()) {
    assert.ok(sheet.getCell(index ? 'C5' : 'B5').text.startsWith(index ? 'Card 02' : 'Card 01'));
    const cell = sheet.getCell(index ? 'C13' : 'B13');
    assert.equal(cell.hyperlink, 'https://flowworkshop.vercel.app/nyc/investing/examples/flow-screening-explanations-' + order + '.pdf');
  }
}

function checkVersions(text, order) {
  assert.doesNotMatch(text, /\$5\b|subscription|start an interview/i);
  const [, a, b] = text.replace(/\s+/g, ' ').match(/Version A\b(.*?)Version B\b(.*)/i) ?? [];
  assert.ok(a && b, 'Show Version A before Version B');
  for (const version of [a, b]) {
    assert.match(version, /Example Company fails this debt check\./);
    assert.match(version, /Pending human review/i);
  }
  const [summary, calculation] = order === orders[0] ? [a, b] : [b, a];
  assert.doesNotMatch(summary, /%/);
  assert.match(calculation, /32\.5%/);
}

async function download(page, link, activate, order) {
  const filename = 'flow-screening-explanations-' + order + '.pdf';
  assert.equal(await link.getAttribute('href'), '/nyc/investing/examples/' + filename);
  const [file] = await Promise.all([page.waitForEvent('download'), activate(link)]);
  assert.equal(file.suggestedFilename(), filename);
  assert.equal(await file.failure(), null);
  const script = [
    'import json, sys',
    'from pypdf import PdfReader',
    'pages = PdfReader(sys.argv[1]).pages',
    'links = [a.get_object() for a in pages[0].get("/Annots", [])]',
    'urls = [a["/A"]["/URI"] for a in links if a.get("/Subtype") == "/Link" and "/A" in a and "/URI" in a["/A"]]',
    'print(json.dumps([len(pages), pages[0].extract_text(), urls]))',
  ].join('\n');
  const result = spawnSync(process.env.FLOW_PDF_PYTHON || 'python', ['-c', script, await file.path()], { encoding: 'utf8' });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  const [count, text, urls] = JSON.parse(result.stdout);
  assert.equal(count, 1);
  assert.deepEqual(text.match(/Card 0[12]/g), [order === orders[0] ? 'Card 01' : 'Card 02']);
  checkVersions(text, order);
  assert.deepEqual([...new Set(urls)].sort(), [...sources].sort());
}

const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL || undefined });
try {
  for (const [width, js] of [[320, true], [1280, true], [320, false]]) {
    const activate = node => width === 320 ? node.tap() : node.press('Enter');
    const page = await browser.newPage({ viewport: { width, height: 844 }, isMobile: width === 320, hasTouch: width === 320,
      javaScriptEnabled: js, acceptDownloads: true, serviceWorkers: 'block', reducedMotion: 'reduce' });
    page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 45_000));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      if (!['GET', 'HEAD'].includes(route.request().method())) { errors.push(route.request().method()); return route.abort(); }
      return new URL(route.request().url()).origin === origin ? route.continue() : route.abort();
    });
    if (js) await page.addInitScript(() => {
      if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => { window.usedMic = true; throw new Error('Mic'); };
    });
    await page.goto(origin + '/nyc/investing#fi-demand', { waitUntil: 'domcontentloaded' });
    const study = page.locator(js ? '.fi-preferences' : '.flow-preferences');
    await activate(study.locator(':scope > summary'));
    await downloadTally(page, study, activate, 'citywide', 'New York City');
    if (js) {
      const open = button(study, 'Show both explanations');
      const dialog = page.getByRole('dialog', { name: 'Two explanations of one result', exact: true });
      const storage = () => page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
      const before = await storage();
      await activate(open);
      await dialog.waitFor();
      const close = button(dialog, 'Close');
      assert.ok(await close.evaluate(el => el.offsetHeight < 55 && el.scrollWidth <= el.clientWidth));
      assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)));
      assert.equal(await dialog.locator('input, textarea, [contenteditable], a[href*="/pilot"], button[aria-label*="record" i]').count(), 0);
      for (const href of sources) await dialog.locator('a[href="' + href + '"]').waitFor();
      for (const order of orders) {
        if (order === orders[1]) {
          await activate(button(dialog, 'Switch order'));
          if (width === 320) assert.equal(await dialog.evaluate(el => el.scrollTop), 0);
        }
        assert.deepEqual(await dialog.locator('section h4').allTextContents(), ['Version A', 'Version B']);
        checkVersions(await dialog.innerText(), order);
        assert.ok(await fit(dialog));
        await download(page, dialog.getByRole('link', { name: 'Download both versions (PDF)', exact: true }), activate, order);
      }
      if (width === 320) await activate(button(dialog, 'Close'));
      else await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      assert.ok(await open.evaluate(el => el === document.activeElement));
      assert.equal(await storage(), before);
      assert.equal(await page.evaluate(() => !!window.usedMic), false);
      await page.goto(origin + '/nyc/muslim-markets?borough=queens&layer=affiliation', { waitUntil: 'domcontentloaded' });
      await activate(page.getByRole('link', { name: 'Open the investing guide', exact: true }));
      await activate(study.locator(':scope > summary'));
      await downloadTally(page, study, activate, 'queens', 'Queens');
    } else {
      for (const order of orders) await download(page, study.locator('a[download$="' + order + '.pdf"]'), activate, order);
    }
    assert.ok(await fit(page.locator('html')));
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('NYC volunteer cards and scoped Excel tallies passed on 320px touch, desktop keyboard and native downloads.');
} finally { await browser.close(); }
