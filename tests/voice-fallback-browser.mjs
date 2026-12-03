/** Run against a local Flow preview. FLOW_VOICE_BROWSER selects chromium, firefox, or webkit. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const playwright = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const engine = process.env.FLOW_VOICE_BROWSER || 'chromium';
const base = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:5173');
const options = engine === 'chromium' && process.env.FLOW_BROWSER_CHANNEL ? { channel: process.env.FLOW_BROWSER_CHANNEL } : {};
const browser = await playwright[engine].launch({ headless: true, ...options });
const desktop = { viewport: { width: 1200, height: 900 } };
const mobile = engine === 'webkit' ? playwright.devices['iPhone 17'] || playwright.devices['iPhone 13'] : { viewport: { width: 390, height: 844 } };

async function openPicker(mode, contextOptions) {
  const page = await browser.newPage(contextOptions);
  await page.route('**/*', route => {
    const request = route.request();
    return new URL(request.url()).origin === base.origin && ['GET', 'HEAD'].includes(request.method())
      ? route.continue()
      : route.abort();
  });
  await page.addInitScript(scenario => {
    window.flowFixtureMicCalls = 0;
    Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined });
    Object.defineProperty(navigator, 'mediaDevices', { value: scenario === 'unavailable' ? undefined : {
      getUserMedia: async () => {
        window.flowFixtureMicCalls++;
        throw new DOMException('Synthetic microphone denial', 'NotAllowedError');
      },
    } });
    if (scenario === 'consent') {
      Object.defineProperty(window, 'MediaRecorder', { value: class {} });
      Object.defineProperty(window, 'OfflineAudioContext', { value: class {} });
    }
    class SyntheticRecognition {
      processLocally = false;
      static async available({ processLocally }) {
        return processLocally ? 'available' : 'unavailable';
      }
      start() {
        window.setTimeout(() => {
          if (scenario === 'denied') this.onerror?.({ error: 'not-allowed' });
          else this.onresult?.({ results: [[{ transcript: 'NYC' }]] });
          this.onend?.();
        }, 0);
      }
      abort() {}
    }
    Object.defineProperty(window, 'SpeechRecognition', { value: ['denied', 'review'].includes(scenario) ? SyntheticRecognition : undefined });
  }, mode);
  await page.goto(new URL('/#/markets', base).href, { waitUntil: 'commit' });
  return page;
}

async function checkFocus(control) {
  await control.waitFor();
  assert.equal(await control.evaluate(element => element === document.activeElement), true);
}

try {
  for (const [mode, viewport] of [['unavailable', mobile], ['consent', desktop], ['denied', desktop], ['review', desktop]]) {
    const page = await openPicker(mode, viewport);
    try {
      const opener = page.getByRole('button', { name: 'Speak your answer', exact: true });
      const editor = page.getByRole('textbox', { name: 'Review your spoken answer', exact: true });
      const consent = page.getByRole('button', { name: 'Use on-device English', exact: true });
      async function begin() {
        await opener.press('Enter');
        if (mode === 'consent') {
          await checkFocus(consent);
          await page.getByRole('button', { name: 'Use device dictation', exact: true }).press('Enter');
        }
        if (mode === 'denied') {
          await page.getByText(/Microphone access was declined/).waitFor();
          await checkFocus(page.getByRole('button', { name: 'Close voice input', exact: true }));
          await page.getByRole('button', { name: 'Use device dictation', exact: true }).press('Enter');
        }
        await checkFocus(editor);
      }

      await begin();
      if (mode === 'unavailable') assert.equal(await consent.count(), 0);
      if (mode === 'review') assert.equal(await editor.inputValue(), 'NYC');
      assert.equal(new URL(page.url()).hash, '#/markets');
      await page.getByRole('button', { name: 'Cancel', exact: true }).press('Enter');
      await checkFocus(opener);
      await begin();
      if (mode !== 'review') await editor.fill('NYC');
      await page.getByRole('button', { name: 'Use this answer', exact: true }).press('Enter');
      await page.getByRole('heading', { name: 'Which industry?', exact: true }).waitFor();
      await page.getByRole('link', { name: 'Finance and Insurance', exact: true }).press('Enter');
      await page.getByRole('heading', { name: 'New York City', exact: true }).waitFor();
      assert.equal(new URL(page.url()).hash, '#/entry/new-york?industry=52');
      assert.equal(await page.evaluate(() => window.flowFixtureMicCalls), 0);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      console.log(engine, mode, 'passed');
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
