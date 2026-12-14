/** Synthetic one-month assumptions only. No real microphone or customer records. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import ExcelJS from 'exceljs';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const url = new URL('/nyc/investing#fi-pilot-expenses', process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173');
const button = (root, name) => root.getByRole('button', { name, exact: true });
const keys = ['price', 'subscribers', 'fees', 'data', 'infrastructure', 'acquisition'];

async function checkExcel(bytes, inputs, totals) {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Pilot expenses']);
  const cell = row => book.worksheets[0].getCell('B' + row);
  assert.deepEqual(keys.map((_, i) => cell(6 + i).value), inputs);
  for (const [i, amount] of totals.entries()) {
    const output = cell(16 + i);
    assert.ok(output.formula, 'Expected a calculation in ' + output.address);
    assert.equal(output.result, amount, output.address);
  }
}

function checkPdf(bytes) {
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  assert.ok(bytes.includes('%%EOF'));
  if (!process.env.FLOW_PDF_PYTHON) return;
  const extract = 'import io,sys; from pypdf import PdfReader; ' +
    'print(" ".join(p.extract_text() for p in PdfReader(io.BytesIO(sys.stdin.buffer.read())).pages))';
  const result = spawnSync(process.env.FLOW_PDF_PYTHON, ['-X', 'utf8', '-c', extract], { input: bytes });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr.toString());
  const text = result.stdout.toString().replace(/\s+/g, ' ');
  assert.match(text, /shortfall/i);
  for (const value of ['12 paying subscribers', '$5.00', '$2.75', '$33.25', '$4.00', '$25.50', '$60.00', '$65.50', '$5.50'])
    assert.ok(text.includes(value), 'Missing PDF assumption or total ' + value);
}

const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
try {
  for (const mobile of [true, false]) {
    const context = await browser.newContext({
      viewport: mobile ? { width: 320, height: 844 } : { width: 1280, height: 900 },
      isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', acceptDownloads: true, serviceWorkers: 'block',
    });
    context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 45_000);
    await context.route('**/*', route => new URL(route.request().url()).origin === url.origin &&
      ['GET', 'HEAD'].includes(route.request().method()) ? route.continue() : route.abort());
    await context.addInitScript(() => {
      window.SpeechRecognition = class {
        processLocally = false;
        static async available() { return 'available'; }
        start() { if (!this.processLocally) throw Error('Expected local speech'); }
        stop() { this.onresult({ results: [[{ transcript: 'four' }]] }); this.onend(); }
        abort() {}
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const activate = control => mobile ? control.tap() : control.press('Enter');
    const panel = page.locator('details.fi-expenses');
    const pdf = button(panel, 'Save estimate (PDF)');
    const excel = button(panel, 'Edit in Excel');
    const output = panel.locator('.fi-expense-result');
    const trigger = key => panel.locator('#fi-expense-' + key);
    const tiles = key => panel.locator('.answer-tiles').filter({ has: page.locator('#fi-expense-' + key) });
    const value = key => tiles(key).getAttribute('data-value');

    async function availability(canSave, canEdit) {
      assert.equal(await pdf.isEnabled(), canSave, 'PDF availability');
      assert.equal(await excel.isEnabled(), canEdit, 'Excel availability');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Page overflow');
    }
    async function edit(key, digits = '') {
      await activate(trigger(key));
      const field = tiles(key);
      const pad = field.locator('.answer-keypad');
      await pad.waitFor();
      await availability(false, false);
      if (key === 'subscribers') assert.equal(await button(pad, '.').count(), 0);
      for (const digit of digits) await activate(button(pad, digit));
      return field;
    }
    async function enter(key, digits) {
      const field = await edit(key, digits);
      await activate(button(field, 'Use amount'));
      assert.equal(await value(key), key === 'subscribers' ? digits : '$' + Number(digits).toFixed(2));
    }
    async function file(control, ext) {
      const [download] = await Promise.all([page.waitForEvent('download'), activate(control)]);
      assert.equal(download.suggestedFilename(), 'flow-nyc-pilot-expenses.' + ext);
      assert.equal(await download.failure(), null);
      return readFile(await download.path());
    }

    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    await panel.locator('summary#fi-pilot-expenses').waitFor();
    await panel.and(page.locator('[open]')).waitFor();
    await pdf.waitFor();
    assert.deepEqual(await Promise.all(keys.map(value)), ['$5.00', '', '', '', '', '']);
    assert.match(await output.innerText(), /5 amounts left/i);
    await availability(false, true);
    await checkExcel(await file(excel, 'xlsx'), [5, null, null, null, null, null], ['Unknown', 'Unknown', 'Unknown']);

    const price = await edit('price', '9');
    await activate(button(price, 'Cancel amount'));
    assert.equal(await value('price'), '$5.00');
    await enter('subscribers', '12');
    await enter('fees', '2.75');
    await enter('data', '33.25');
    const spoken = await edit('infrastructure');
    await activate(button(spoken, 'Say amount'));
    await activate(button(spoken, 'Finish speaking'));
    const review = spoken.getByRole('textbox', { name: 'Review your spoken answer', exact: true });
    assert.equal(await review.inputValue(), 'four');
    assert.equal(await value('infrastructure'), '');
    await availability(false, false);
    await activate(button(spoken, 'Use $4.00'));
    assert.equal(await value('infrastructure'), '$4.00');
    await availability(false, true);

    await enter('acquisition', '25.50');
    await availability(true, true);
    const shortfall = await output.innerText();
    assert.match(shortfall, /shortfall/i);
    for (const amount of ['$60.00', '$65.50', '$5.50']) assert.ok(shortfall.includes(amount), shortfall);
    await checkExcel(await file(excel, 'xlsx'), [5, 12, 2.75, 33.25, 4, 25.5], [60, 65.5, -5.5]);
    checkPdf(await file(pdf, 'pdf'));

    await enter('acquisition', '20');
    await availability(true, true);
    assert.match(await output.innerText(), /Billings match expenses\s*\$0\.00\b/i);
    await enter('acquisition', '0');
    await availability(true, true);
    assert.match(await output.innerText(), /Amount remaining\s*\$20\.00\b/i);
    await activate(button(await edit('acquisition'), 'Clear'));
    assert.equal(await value('acquisition'), '');
    await availability(false, true);
    assert.match(await output.innerText(), /1 amount left/i);
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('NYC pilot expense keypad, voice, missing inputs, shortfall, zero and exports passed on phone and desktop.');
} finally {
  await browser.close();
}
