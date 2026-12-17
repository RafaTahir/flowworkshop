/** Exercise pilot recovery without using a physical microphone or downloading speech data. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:5173').origin;
const browser = await chromium.launch({ headless: true, ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }) });
const button = (page, name) => page.getByRole('button', { name, exact: true });

async function exercise(mode, width) {
  const context = await browser.newContext({ isMobile: true, hasTouch: true, viewport: { width, height: 844 }, serviceWorkers: 'block' });
  const outsideOrWrites = [];
  try {
    context.on('request', request => {
      if (new URL(request.url()).origin !== origin || !['GET', 'HEAD'].includes(request.method())) {
        outsideOrWrites.push(request.method() + ' ' + request.url());
      }
    });
    await context.addInitScript(scenario => {
      const events = window.voiceEvents = [];
      for (const key of ['SpeechRecognition', 'webkitSpeechRecognition']) Object.defineProperty(window, key, { value: undefined });
      Object.defineProperty(navigator, 'mediaDevices', { value: {
        getUserMedia: async () => {
          events.push('microphone');
          if (scenario === 'denied') throw new DOMException('Synthetic denial', 'NotAllowedError');
          return { getTracks: () => [{ stop: () => events.push('track-stopped') }] };
        },
      } });
      Object.defineProperty(window, 'MediaRecorder', { value: class {
        state = 'inactive';
        mimeType = 'audio/wav';
        start() { this.state = 'recording'; }
        stop() {
          this.state = 'inactive';
          queueMicrotask(() => {
            this.ondataavailable?.({ data: new Blob(['sample']) });
            this.onstop?.();
          });
        }
      } });
      Object.defineProperty(window, 'OfflineAudioContext', { value: class {
        async decodeAudioData() {
          return { length: 4, numberOfChannels: 1, getChannelData: () => new Float32Array(4) };
        }
      } });
      Object.defineProperty(window, 'Worker', { value: class extends EventTarget {
        terminate() { events.push('worker-stopped'); }
        postMessage(message) {
          events.push(message.action);
          if (message.action === 'load') {
            const load = result => this.dispatchEvent(new MessageEvent('message', { data: { event: 'load', result } }));
            if (scenario === 'model-fails') queueMicrotask(() => load(false));
            else window.lateVoiceLoad = () => load(true);
          }
        }
      } });
    }, mode);
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    await page.goto(origin + '/nyc/investing/pilot', { waitUntil: 'commit' });
    await button(page, 'Start an interview').tap({ timeout: 60_000 });
    const opener = button(page, 'Speak my choice');
    await opener.tap();
    await page.getByText(/41 MB model downloads after you finish speaking.*audio stays on this device/).waitFor();
    assert.deepEqual(await page.evaluate(() => window.voiceEvents), []);
    await button(page, 'Use on-device English').tap();
    const close = button(page, 'Close voice input');
    if (mode === 'denied') {
      await page.getByText(/Microphone access was declined/).waitFor();
      assert.deepEqual(await page.evaluate(() => window.voiceEvents), ['microphone']);
    } else {
      await button(page, 'Finish speaking').waitFor();
      assert.deepEqual(await page.evaluate(() => window.voiceEvents), ['microphone']);
      if (mode === 'cancel-recording') {
        await button(page, 'Cancel').tap();
        assert.deepEqual(await page.evaluate(() => window.voiceEvents), ['microphone', 'track-stopped']);
      } else {
        if (mode === 'model-fails') await context.setOffline(true);
        await button(page, 'Finish speaking').tap();
        if (mode === 'model-fails') {
          await page.getByText(/On-device English could not load/).waitFor();
        } else {
          await page.waitForFunction(() => window.voiceEvents.includes('load'));
          await page.getByText(/Microphone off\. Preparing on-device English/).waitFor();
          await button(page, 'Cancel').tap();
          await page.evaluate(() => window.lateVoiceLoad());
        }
        const events = await page.evaluate(() => window.voiceEvents);
        assert.deepEqual(events.slice(0, 2), ['microphone', 'track-stopped']);
        if (events.includes('load')) {
          assert.equal(events.filter(e => e === 'worker-stopped').length, 1);
          assert.ok(!events.includes('terminate'), 'Do not message a recognizer before its model loads');
        }
        assert.ok(!events.includes('create'), 'A discarded recording must never reach a recognizer');
      }
    }
    if (mode === 'denied' || mode === 'model-fails') {
      await close.waitFor();
      assert.equal(await close.evaluate(element => element === document.activeElement), true);
      assert.equal(await page.getByRole('textbox').count(), 0);
      await close.press('Enter');
    }
    await opener.waitFor();
    assert.equal(await opener.evaluate(element => element === document.activeElement), true);
    assert.equal(await button(page, 'Count this answer').isEnabled(), false);
    await button(page, 'Free stock status').tap();
    await button(page, 'Count this answer').tap();
    await button(page, 'Return to tally').tap();
    await page.getByText('1 of 10 answers', { exact: true }).waitFor();
    assert.deepEqual(outsideOrWrites, []);
    console.log(mode + ' at ' + width + 'px passed');
  } finally {
    await context.close();
  }
}

try {
  for (const [mode, width] of [['denied', 320], ['model-fails', 390], ['cancel-recording', 390], ['cancel-model', 320]]) {
    await exercise(mode, width);
  }
} finally {
  await browser.close();
}
