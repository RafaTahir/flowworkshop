/** Speak industry and measure choices through the actual transcript review flow. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL('/nyc/industries/', process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').href;
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

try {
  const page = await browser.newPage({ viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  page.setDefaultTimeout(30_000);
  page.setDefaultNavigationTimeout(60_000);
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    // The browser supplies only a synthetic local transcript. No microphone or network recognizer is involved.
    window.SpeechRecognition = class {
      processLocally = false;
      static async available() { return 'available'; }
      start() {}
      abort() {}
      stop() {
        this.onresult({ results: [[{ transcript: window.flowIndustryTestPhrase }]] });
        this.onend();
      }
    };
  });
  await page.goto(base + '72', { waitUntil: 'commit' });
  const button = name => page.getByRole('button', { name, exact: true });
  const mic = button('Speak an industry or measure');
  const measures = page.getByRole('group', { name: 'Business activity measures' });
  await mic.waitFor({ timeout: 90000 });

  async function speak(phrase, confirm = true) {
    const before = page.url();
    await page.evaluate(text => { window.flowIndustryTestPhrase = text; }, phrase);
    await mic.press('Enter');
    await button('Finish speaking').press('Enter');
    assert.equal(await page.getByRole('textbox', { name: 'Review your spoken answer' }).inputValue(), phrase);
    assert.equal(page.url(), before);
    await button(confirm ? 'Use this answer' : 'Cancel').press('Enter');
  }
  async function expectMeasure(address, label) {
    await page.waitForURL(base + address);
    const tile = measures.getByRole('button', { name: label, exact: true, pressed: true });
    await tile.waitFor();
    await page.waitForFunction(name => document.activeElement?.textContent === name, label);
  }

  await speak('change in jobs', false);
  assert.equal(page.url(), base + '72');
  for (const [phrase, query, label] of [
    ['show me the change in jobs', '?measure=jobsTrend', 'Change in jobs'],
    ['non-employers please', '?measure=nonemployers', 'Nonemployers'],
    ['payroll employers', '', 'Payroll employers'],
    ['openings and closings', '?measure=openings', 'Openings and closings'],
  ]) {
    await speak(phrase);
    await expectMeasure('72' + query, label);
  }

  await speak('change in jobs for finance');
  await expectMeasure('52?measure=jobsTrend', 'Change in jobs');
  await page.goBack();
  await page.waitForURL(base + '72?measure=openings');
  await page.goForward();
  await page.waitForURL(base + '52?measure=jobsTrend');
  await speak('grocery');
  await page.waitForURL(base + '44-45?measure=jobsTrend');
  await speak('NAICS code fifty two');
  await page.waitForURL(base + '52?measure=jobsTrend');

  for (const ambiguous of ['finance or retail', 'payroll employers or nonemployers', 'not payroll employers', 'change in jobs for finance or retail']) {
    await speak(ambiguous);
    await page.getByRole('status').filter({ hasText: 'Say one industry or measure' }).waitFor();
    assert.equal(page.url(), base + '52?measure=jobsTrend');
  }
  assert.deepEqual(pageErrors, []);
  console.log('320px confirmed local voice, all four measures, combined selection, sector aliases, NAICS, history, focus, cancel and ambiguous requests passed.');
} finally {
  await browser.close();
}
