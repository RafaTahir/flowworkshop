import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { screeningBengali as bn } from '../src/features/pilot/screeningBengali.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const pilot = origin + '/nyc/investing/pilot/queens';
const key = 'flow-nyc-screening-tally-v1:queens';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const stored = page => page.evaluate(key => sessionStorage.getItem(key), key);
const browser = await chromium.launch({ headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }) });

async function interview(mobile) {
  const context = await browser.newContext({ viewport: { width: mobile ? 320 : 1280, height: 850 },
    isMobile: mobile, hasTouch: mobile, acceptDownloads: true, serviceWorkers: 'block' });
  const blocked = [];
  try {
    await context.route('**/*', route => {
      const request = route.request();
      if (new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method())) return route.continue();
      blocked.push(request.method() + ' ' + request.url());
      return route.abort();
    });
    // Simulate an installed Bengali pack on desktop and keyboard dictation on mobile.
    await context.addInitScript(mobile => {
      window.recognitionStarts = [];
      window.SpeechRecognition = class {
        processLocally = false;
        static async available({ langs, processLocally }) {
          return !mobile && processLocally && langs.join() === 'bn-IN' ? 'available' : 'unavailable';
        }
        start() { window.recognitionStarts.push([this.lang, this.processLocally]); }
        stop() { this.onresult?.({ results: [[{ transcript: 'পাঁচ ডলার' }]] }); this.onend?.(); }
        abort() {}
      };
    }, mobile);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(12_000);
    const activate = target => mobile ? target.tap() : target.press('Enter');
    await page.goto(pilot);
    await activate(button(page, bn.ui.start));
    await page.getByRole('heading', { name: bn.question, exact: true }).waitFor();
    await page.reload();
    await page.getByRole('heading', { name: bn.question, exact: true }).waitFor();
    assert.equal(await button(page, bn.ui.count).isDisabled(), true);
    await activate(page.getByText(bn.example.summary, { exact: true }));
    await page.getByText(bn.example.monthly.text, { exact: true }).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await activate(button(page, bn.options[2].label));
    await activate(button(page, 'English'));
    assert.equal(await button(page, 'Neither option').getAttribute('aria-pressed'), 'true');
    await activate(button(page, 'বাংলা'));
    await context.setOffline(true);
    if (mobile) {
      await activate(button(page, bn.ui.keyboardChoice));
      await page.getByRole('textbox', { name: bn.ui.keyboardReview }).fill('পাঁচ ডলার');
    } else {
      await activate(button(page, bn.ui.speakChoice));
      await activate(button(page, bn.ui.voiceFinish));
      assert.equal(await page.getByRole('textbox', { name: bn.ui.voiceReview }).inputValue(), 'পাঁচ ডলার');
    }
    assert.equal(await button(page, bn.ui.count).isDisabled(), true);
    await activate(button(page, bn.ui.voiceUse));
    assert.equal(await button(page, bn.options[1].label).getAttribute('aria-pressed'), 'true');
    assert.equal(await stored(page), null);
    await activate(button(page, bn.ui.count));
    await page.getByRole('heading', { name: bn.ui.counted }).waitFor();
    assert.deepEqual(await page.evaluate(() => window.recognitionStarts), mobile ? [] : [['bn-IN', true]]);
    const tally = JSON.parse(await stored(page));
    assert.deepEqual(tally.languageCounts, { bn: { free: 0, monthly: 1, neither: 0 } });
    assert.ok(!(await stored(page)).includes('পাঁচ ডলার'));
    await activate(button(page, bn.ui.nextInterview));
    await page.getByRole('heading', { name: 'Which stock screening option would you choose?' }).waitFor();
    await activate(button(page, 'Skip without answering'));
    await activate(button(page, 'Return to tally'));
    assert.deepEqual(JSON.parse(await stored(page)), tally);
    const [download] = await Promise.all([page.waitForEvent('download'), activate(button(page, 'Download tally'))]);
    assert.equal(download.suggestedFilename(), 'flow-nyc-queens-screening-test.txt');
    const text = await readFile(await download.path(), 'utf8');
    assert.ok(text.includes(bn.question) && text.includes('Bengali · 1 answer'));
    assert.ok(text.includes('Collection location · Queens'));
    await context.setOffline(false);
    await page.reload();
    await activate(button(page, 'Undo last answer'));
    assert.equal(await stored(page), null);
    assert.deepEqual(errors, []);
    assert.deepEqual(blocked, []);
  } finally { await context.close(); }
}

try {
  await interview(true);
  await interview(false);
  console.log('Bengali mobile and desktop interview, reviewed speech, offline counting, language totals, downloads and undo passed.');
} finally { await browser.close(); }
