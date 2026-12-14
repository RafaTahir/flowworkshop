import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { unzipSync } from 'fflate';
import ExcelJS from 'exceljs';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL || 'chrome' });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const pages = bytes => Buffer.from(bytes).toString('latin1').match(/\/Type \/Page\b/g).length;
try {
  for (const width of [320, 1280]) {
    const mobile = width === 320;
    const context = await browser.newContext({ viewport: { width, height: 820 }, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' });
    context.setDefaultTimeout(40_000);
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: undefined });
      window.SpeechRecognition = class {
        processLocally = false;
        static async available() { return 'available'; }
        start() {}
        stop() { this.onresult({ results: [[{ transcript: window.requestedTopics }]] }); this.onend(); }
        abort() {}
      };
    });
    await context.route('**/api/market-workbook**', route => route.fulfill({ json: { available: false } }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const activate = item => mobile ? item.tap() : item.press('Enter');
    const say = async text => {
      await page.evaluate(words => { window.requestedTopics = words; }, text);
      await activate(button(page, 'Say topics'));
      await activate(button(page, 'Finish speaking'));
      assert.ok(await button(page, 'Download PDF').isDisabled());
      await activate(button(page, 'Use this answer'));
    };
    const download = async (name, filename) => {
      const [file] = await Promise.all([page.waitForEvent('download'), activate(button(page, name))]);
      assert.equal(file.suggestedFilename(), 'flow-nairobi-lagos-' + filename);
      return readFile(await file.path());
    };
    const selected = () => page.locator('.export-topics [aria-pressed="true"]').allTextContents();
    const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 &&
      [...document.querySelectorAll('.export-topics button')].every(b => b.scrollWidth <= b.clientWidth + 1)));
    await page.goto(origin + '/pricing?city=nairobi&compare=lagos&topic=spending', { waitUntil: 'domcontentloaded' });
    const opener = page.locator('#comparison-downloads');
    await activate(opener);
    assert.deepEqual(await selected(), ['Spending']);
    await activate(button(page, 'Include Spending'));
    assert.ok(await button(page, 'Both files (ZIP)').isDisabled());
    await activate(button(page, 'Include Local demand'));
    await say('Local demand and unknown');
    assert.deepEqual(await selected(), ['Local demand']);
    await say('Local demand and competition');
    assert.deepEqual(await selected(), ['Local demand', 'Competitors']);
    await fits();
    const zip = unzipSync(await download('Both files (ZIP)', 'demand-competitors.zip'));
    assert.deepEqual(Object.keys(zip), ['flow-nairobi-lagos-demand-competitors.pdf', 'flow-nairobi-lagos-demand-competitors.xlsx']);
    assert.equal(pages(Object.values(zip)[0]), 4);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(Buffer.from(Object.values(zip)[1]));
    assert.ok(book.getWorksheet('Lagos basket') && book.getWorksheet('Nairobi basket'));
    assert.ok(!book.getWorksheet('Regulations') && !book.getWorksheet('Spending · Lagos'));
    await activate(button(page, 'Copy link'));
    const link = page.locator('.comparison-actions a');
    const url = new URL(await link.getAttribute('href'));
    assert.equal(url.searchParams.get('include'), 'demand,competitors');
    assert.equal(url.searchParams.get('topic'), 'spending');
    await page.goto(origin + '/', { waitUntil: 'commit' });
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.activeElement?.id === 'comparison-downloads');
    assert.deepEqual(await selected(), ['Local demand', 'Competitors']);
    await activate(button(page, 'Select all'));
    assert.equal(await selected().then(items => items.length), 6);
    await fits();
    assert.equal(pages(await download('Download PDF', 'all-topics.pdf')), 8);
    await activate(button(page, 'Current topic only'));
    assert.deepEqual(await selected(), ['Spending']);
    assert.equal(pages(await download('Download PDF', 'spending.pdf')), 1);
    assert.deepEqual(errors, []);
    await context.close();
    console.log(width + 'px, tap, reviewed speech, shared topic link, selected ZIP, PDF, workbook and single-topic reset passed.');
  }
} finally { await browser.close(); }
