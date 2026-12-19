/** A reviewed city request opens the report dialog. Only an explicit file choice can download. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const all = ['Demand', 'Customer reach', 'Spending', 'Competition', 'Opportunity', 'City atlas', 'Local evidence', '90-day plan'];
const button = (root, name) => root.getByRole('button', { name, exact: true });
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });

async function checkReports(mobile) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 320, height: 844 } : { width: 1280, height: 900 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: true,
  });
  try {
    context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 45_000);
    await context.addInitScript(() => {
      const actual = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.includes('webgl') ? null : actual.call(this, type, ...args);
      };
      window.SpeechRecognition = class {
        processLocally = false;
        static async available() { return 'available'; }
        start() {}
        stop() { this.onresult({ results: [[{ transcript: window.fixtureCity }]] }); this.onend(); }
        abort() {}
      };
    });

    const page = await context.newPage();
    const errors = [], downloads = [], expected = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('download', file => downloads.push(file.suggestedFilename()));
    const activate = control => mobile ? control.tap() : control.press('Enter');
    const quick = button(page, 'Say a city');
    const review = page.getByRole('textbox', { name: 'Review your spoken answer', exact: true });
    const title = 'Customize PDF or Excel';
    const dialog = page.getByRole('dialog', { name: /^Customize (PDF or Excel|PDF|Excel)$/ });
    const close = button(dialog, 'Close download options');
    const focused = control => control.and(page.locator(':focus')).waitFor();

    async function visit(words, suggestion, path, sections, format) {
      await page.evaluate(text => { window.fixtureCity = text; }, words);
      await activate(quick);
      await activate(button(page, 'Finish speaking'));
      assert.equal(await review.inputValue(), words);
      const use = button(page, 'Use ' + suggestion);
      await use.waitFor();
      assert.equal(page.url(), origin + '/');
      assert.ok(await use.evaluate(el => {
        const r = el.getBoundingClientRect();
        return r.x >= -1 && r.y >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 &&
          r.height >= 44 && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }), 'The confirmation should fit and be reachable for ' + words);
      await activate(use);
      await page.waitForURL(origin + path, { waitUntil: 'domcontentloaded' });
      await focused(close);
      const tiles = dialog.getByRole('group', { name: 'Report sections', exact: true });
      assert.deepEqual(await tiles.getByRole('button', { pressed: true }).allInnerTexts(), sections);
      assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
      if (format) {
        const primary = dialog.locator('.city-report-save');
        assert.equal(await primary.count(), 1);
        assert.equal(await primary.getAttribute('aria-label'), 'Download ' + format);
      }
      assert.deepEqual(downloads, expected, 'Reviewing a selection must not download anything');
      if (format === 'Excel') {
        const [file] = await Promise.all([
          page.waitForEvent('download'), activate(button(dialog, 'Download Excel')),
        ]);
        assert.equal(await file.failure(), null);
        expected.push('flow-lagos-market-data.xlsx');
        assert.equal(file.suggestedFilename(), expected.at(-1));
        assert.equal((await readFile(await file.path())).subarray(0, 4).toString('latin1'), 'PK\x03\x04');
        await activate(button(tiles, 'Spending'));
        assert.equal(await button(tiles, 'Spending').getAttribute('aria-pressed'), 'false');
        assert.equal(await dialog.locator('.city-report-save').getAttribute('aria-label'), 'Download Excel');
        assert.deepEqual(downloads, expected);
      }
      if (mobile) await close.tap();
      else await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await focused(button(page, title));
      assert.equal(page.url(), origin + path.split('#')[0]);
      await page.goBack({ waitUntil: 'domcontentloaded' });
      await focused(quick);
      assert.equal(page.url(), origin + '/');
      assert.equal(await review.isVisible(), false);
      assert.deepEqual(downloads, expected);
    }

    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.locator('.canvas-globe a.globe-pin[data-show-label]').first().waitFor();
    if (mobile) {
      await visit('Excel for Lagos', 'Excel for Lagos', '/cities/lagos#city-report-excel', all, 'Excel');
      await visit('Demand and spending in Dubai', 'Demand and spending in Dubai',
        '/cities/dubai#city-report-demand-spending', ['Demand', 'Spending']);
      await visit('Download a PDF of demand and spending in Dubai', 'PDF demand and spending for Dubai',
        '/cities/dubai#city-report-pdf-demand-spending', ['Demand', 'Spending'], 'PDF');
    } else {
      await visit('PDF for NYC', 'PDF for New York City', '/cities/new-york#city-report-pdf', all, 'PDF');
      await visit('Demand and spending in London as a PDF', 'PDF demand and spending for London',
        '/cities/london#city-report-pdf-demand-spending', ['Demand', 'Spending'], 'PDF');
      await visit('Pilot kit in London', 'Pilot kit in London',
        '/cities/london#city-report-competition-opportunity', ['Competition', 'Opportunity']);
    }
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}

try {
  await checkReports(true);
  await checkReports(false);
  console.log('Globe voice report previews, selected sections, requested format, explicit Excel download and Back focus passed.');
} finally { await browser.close(); }
