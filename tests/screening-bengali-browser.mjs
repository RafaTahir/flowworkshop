import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { screeningArabic } from '../src/features/pilot/screeningArabic.ts';
import { screeningBengali } from '../src/features/pilot/screeningBengali.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const pilot = origin + '/nyc/investing/pilot/queens';
const key = 'flow-nyc-screening-tally-v1:queens';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const stored = page => page.evaluate(key => sessionStorage.getItem(key), key);
const browser = await chromium.launch({ headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }) });

const interviews = [
  { code: 'bn', language: 'Bengali', label: 'বাংলা', pack: 'bn-IN', spoken: 'পাঁচ ডলার', direction: 'ltr', copy: screeningBengali },
  { code: 'ar', language: 'Arabic', label: 'العربية', pack: 'ar-EG', spoken: 'خمسة دولارات', direction: 'rtl', copy: screeningArabic },
];

async function interview({ code, language, label, pack, spoken, direction, copy }, mobile) {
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
    // Supply a deterministic local locale pack on desktop and use device text review on mobile.
    await context.addInitScript(({ mobile, pack, spoken }) => {
      window.recognitionStarts = [];
      window.SpeechRecognition = class {
        processLocally = false;
        static async available({ langs, processLocally }) {
          return !mobile && processLocally && langs.join() === pack ? 'available' : 'unavailable';
        }
        start() { window.recognitionStarts.push([this.lang, this.processLocally]); }
        stop() { this.onresult?.({ results: [[{ transcript: spoken }]] }); this.onend?.(); }
        abort() {}
      };
    }, { mobile, pack, spoken });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(12_000);
    const activate = target => mobile ? target.tap() : target.press('Enter');
    await page.goto(pilot);
    await activate(button(page, copy.ui.start));
    await page.getByRole('heading', { name: copy.question, exact: true }).waitFor();
    await page.reload();
    await page.getByRole('heading', { name: copy.question, exact: true }).waitFor();
    assert.equal(await button(page, copy.ui.count).isDisabled(), true);
    await activate(page.getByText(copy.example.summary, { exact: true }));
    await page.getByText(copy.example.monthly.text, { exact: true }).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await activate(button(page, copy.options[2].label));
    await activate(button(page, 'English'));
    assert.equal(await button(page, 'Neither option').getAttribute('aria-pressed'), 'true');
    await activate(button(page, label));
    assert.equal(await page.locator('article.fs-pilot').getAttribute('dir'), direction);
    await context.setOffline(true);
    if (mobile) {
      await activate(button(page, copy.ui.keyboardChoice));
      await page.getByRole('textbox', { name: copy.ui.keyboardReview }).fill(spoken);
    } else {
      await activate(button(page, copy.ui.speakChoice));
      await activate(button(page, copy.ui.voiceFinish));
      assert.equal(await page.getByRole('textbox', { name: copy.ui.voiceReview }).inputValue(), spoken);
    }
    assert.equal(await button(page, copy.ui.count).isDisabled(), true);
    await activate(button(page, copy.ui.voiceUse));
    assert.equal(await button(page, copy.options[1].label).getAttribute('aria-pressed'), 'true');
    assert.equal(await stored(page), null);
    await activate(button(page, copy.ui.count));
    await page.getByRole('heading', { name: copy.ui.counted }).waitFor();
    assert.deepEqual(await page.evaluate(() => window.recognitionStarts), mobile ? [] : [[pack, true]]);
    const tally = JSON.parse(await stored(page));
    assert.deepEqual(tally.languageCounts, { [code]: { free: 0, monthly: 1, neither: 0 } });
    assert.ok(!(await stored(page)).includes(spoken));
    await activate(button(page, copy.ui.nextInterview));
    await page.getByRole('heading', { name: 'Which stock screening option would you choose?' }).waitFor();
    await activate(button(page, 'Skip without answering'));
    await activate(button(page, 'Return to tally'));
    assert.deepEqual(JSON.parse(await stored(page)), tally);
    const [download] = await Promise.all([page.waitForEvent('download'), activate(button(page, 'Download tally'))]);
    assert.equal(download.suggestedFilename(), 'flow-nyc-queens-screening-test.txt');
    const text = await readFile(await download.path(), 'utf8');
    assert.ok(text.includes(copy.question) && text.includes(language + ' · 1 answer'));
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
  for (const instrument of interviews) {
    await interview(instrument, true);
    await interview(instrument, false);
    console.log(instrument.language + ' mobile and desktop interviews, offline confirmation, export and undo passed.');
  }
} finally { await browser.close(); }
