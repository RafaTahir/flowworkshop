/** Voice selects a regional file on the globe. The user still decides whether to download it. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { marketRegionPath, marketRegions } from '../src/data/marketRegions.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const home = new URL('/', process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').href;
const button = (root, name) => root.getByRole('button', { name, exact: true });
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });

async function checkRegionVoice(mobile) {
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
        stop() { this.onresult({ results: [[{ transcript: window.fixtureRegion }]] }); this.onend(); }
        abort() {}
      };
    });
    const page = await context.newPage();
    const errors = [], downloads = [], expected = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('download', file => downloads.push(file.suggestedFilename()));
    const activate = control => mobile ? control.tap() : control.press('Enter');
    const directory = page.locator('#gl-cities');
    const files = directory.getByRole('group', { name: 'Market research by region', exact: true });
    const selected = files.locator('a[data-selected="true"]');
    const open = button(directory, 'Download research');
    const back = button(directory, 'Back to cities');
    const review = page.getByRole('textbox', { name: 'Review your spoken answer', exact: true });

    async function visit(mic, words, suggestion, region, format, save) {
      await page.evaluate(text => { window.fixtureRegion = text; }, words);
      await activate(button(page, mic));
      await activate(button(page, 'Finish speaking'));
      assert.equal(await review.inputValue(), words);
      const confirm = button(page, 'Use ' + suggestion);
      await confirm.waitFor();
      assert.equal(page.url(), home);
      assert.equal(await files.isVisible(), false);
      assert.deepEqual(downloads, expected);
      await activate(confirm);

      const link = files.getByRole('link', { name: 'Download ' + region + ' research (' + format + ')', exact: true });
      const extension = format === 'Excel' ? 'xlsx' : format.toLowerCase();
      const path = marketRegionPath(marketRegions.find(item => item.name === region), extension);
      await link.and(page.locator(':focus')).waitFor();
      assert.equal(await back.getAttribute('aria-expanded'), 'true');
      assert.equal(await selected.count(), 1);
      assert.equal(await link.getAttribute('data-selected'), 'true');
      assert.equal(await link.getAttribute('href'), path);
      assert.ok(await link.evaluate(el => {
        const r = el.getBoundingClientRect();
        const panel = el.closest('.gl-city-list').getBoundingClientRect();
        return r.left >= -1 && r.right <= innerWidth + 1 && r.height >= 44 && r.width >= 44 &&
          r.top >= Math.max(0, panel.top) - 1 && r.bottom <= Math.min(innerHeight, panel.bottom) + 1 &&
          el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }), 'Focused file should be in view before interacting with it for ' + words);
      assert.equal(page.url(), home);
      assert.deepEqual(downloads, expected, 'Voice must never initiate a download');
      if (save) {
        const [file] = await Promise.all([page.waitForEvent('download'), mobile ? link.tap() : page.keyboard.press('Enter')]);
        expected.push(path.split('/').at(-1));
        assert.equal(file.suggestedFilename(), expected.at(-1));
        assert.equal(await file.failure(), null);
        const signature = format === 'PDF' ? '%PDF-' : 'PK\x03\x04';
        assert.equal((await readFile(await file.path())).subarray(0, signature.length).toString('latin1'), signature);
      }

      await page.keyboard.press('Escape');
      await open.and(page.locator(':focus')).waitFor();
      assert.equal(await open.getAttribute('aria-expanded'), 'false');
      assert.equal(await files.isVisible(), false);
      await activate(open);
      await link.waitFor();
      assert.equal(await selected.count(), 0, 'Manual reopening should clear the reviewed highlight');
      await activate(back);
      await open.waitFor();
      assert.equal(page.url(), home);
      assert.deepEqual(downloads, expected);
    }

    await page.goto(home, { waitUntil: 'domcontentloaded' });
    await page.locator('.canvas-globe a.globe-pin[data-show-label]').first().waitFor();
    await visit('Say a city', 'Market kit for Africa', 'Africa market kit', 'Africa', 'ZIP', mobile);
    await visit('Speak a city', 'Excel for Asia', 'Excel for Asia', 'Asia', 'Excel', false);
    await visit('Speak a city', 'World PDF', 'PDF for World', 'World', 'PDF', !mobile);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}

try {
  await checkRegionVoice(true);
  await checkRegionVoice(false);
  console.log('Both globe microphones, regional file focus, explicit downloads and Escape passed on phone and desktop.');
} finally { await browser.close(); }
