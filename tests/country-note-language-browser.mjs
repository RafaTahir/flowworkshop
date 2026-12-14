import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import ExcelJS from 'exceljs';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const pdfDir = process.env.FLOW_COUNTRY_PDF_DIR;
const notes = {
  malaysia: 'مراجعة الأسعار مع ثلاثة متاجر محلية\nপরের ধাপে স্থানীয় দোকানে দাম যাচাই করুন।',
  thailand: 'สอบถามราคาจากร้านค้าในพื้นที่สามแห่ง\n比较三家本地商店的价格。',
};
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });

try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, acceptDownloads: true, serviceWorkers: 'block' });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 45000));
  await page.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  await page.addInitScript(notes => {
    localStorage.setItem('flow-market-shortlist-v1', JSON.stringify({ version: 1, countries: Object.keys(notes) }));
    localStorage.setItem('flow-market-plans-v1', JSON.stringify({
      version: 1, notes: Object.fromEntries(Object.entries(notes).map(([id, nextStep]) =>
        [id, { nextStep, updatedAt: '2026-04-20T12:00:00.000Z' }])),
    }));
  }, notes);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const button = name => page.getByRole('button', { name, exact: true });
  await page.goto(base + '/#/plan', { waitUntil: 'domcontentloaded' });
  const file = async name => {
    const [download] = await Promise.all([page.waitForEvent('download'), button(name).click()]);
    return readFile(await download.path());
  };
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await file('Download Excel workbook'));
  const values = book.getWorksheet('Next steps').getColumn(3).values;
  for (const text of Object.values(notes)) assert.ok(values.includes(text));

  const pdf = button('Download market plan PDF');
  const status = page.locator('.country-files small');
  const result = Promise.race([
    page.waitForEvent('download'),
    status.filter({ hasText: 'Excel or JSON' }).waitFor().then(() => null),
  ]);
  await pdf.click();
  const output = await result;
  if (output) {
    const bytes = await readFile(await output.path());
    assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
    assert.ok(bytes.toString('latin1').split('/Subtype /Image').length >= 5);
    if (pdfDir) {
      await mkdir(pdfDir, { recursive: true });
      await output.saveAs(join(pdfDir, 'multilingual-plan.pdf'));
    }
    console.log('Arabic, Bengali, Thai and Chinese note rows included in PDF.');
  } else {
    assert.ok(!process.env.FLOW_REQUIRE_NOTE_FONTS, 'Device missing a font for the test notes');
    console.log('Device font unavailable. Excel preserves all four note scripts.');
  }
  // Exercise the no-font path regardless of the machine fonts.
  await page.evaluate(() => {
    const old = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === '2d' ? null : old.call(this, type, ...args);
    };
  });
  await pdf.click();
  await status.filter({ hasText: 'Excel or JSON' }).waitFor();
  assert.ok(await button('Download Excel workbook').isEnabled());
  assert.deepEqual(errors, []);
  console.log('Original text in Excel and explicit no-font guidance passed.');
} finally { await browser.close(); }
