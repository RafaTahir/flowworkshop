/** End-to-end microphone capture via a synthetic audio source in Chromium; no physical device or provider account needed. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = process.env.FLOW_TEST_URL || 'http://127.0.0.1:5173';
const audio = await readFile(new URL('./fixtures/spoken-nyc.wav', import.meta.url));
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL, args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(120000);
  const posts = [];
  page.on('request', request => {
    if (request.method() !== 'POST') return;
    const url = new URL(request.url());
    const body = request.postDataBuffer();
    const hostChallenge = url.origin === new URL(base).origin
      && url.pathname.startsWith('/cdn-cgi/challenge-platform/') && url.pathname.includes('/jsd/oneshot/');
    const includesAudio = request.headers()['content-type']?.startsWith('audio/')
      || body?.subarray(0, 4).toString() === 'RIFF';
    if (!hostChallenge || includesAudio || body?.toString().toLowerCase().includes('new york')) {
      posts.push(url.origin + url.pathname);
    }
  });
  await page.addInitScript(base64 => {
    Object.defineProperty(window, 'SpeechRecognition', { value: undefined });
    Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined });
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { value: async () => {
      const context = new AudioContext();
      await context.resume();
      const buffer = await context.decodeAudioData(Uint8Array.from(atob(base64), char => char.charCodeAt(0)).buffer);
      const source = context.createBufferSource();
      const destination = context.createMediaStreamDestination();
      source.buffer = buffer;
      source.loop = true;
      source.connect(destination);
      source.start(context.currentTime + 0.2);
      window.fixtureAudio = { context, tracks: destination.stream.getAudioTracks() };
      return destination.stream;
    } });
  }, audio.toString('base64'));
  await page.goto(base + '/#/globe', { waitUntil: 'commit' });
  const search = page.locator('#atlas-search-input');
  await search.click();
  await page.getByRole('button', { name: 'Speak an answer', exact: true }).click();
  assert.equal(await page.evaluate(() => Boolean(window.fixtureAudio)), false);
  await page.getByRole('button', { name: 'Use on-device English' }).click();
  const finish = page.getByRole('button', { name: 'Finish speaking' });
  await finish.waitFor();
  await page.waitForFunction(() => window.fixtureAudio.context.currentTime >= 4.0);
  await finish.click();
  const editor = page.getByRole('textbox', { name: 'Review your spoken answer' });
  await editor.waitFor();
  assert.match(await editor.inputValue(), /new york/i);
  assert.equal(await page.evaluate(() => window.fixtureAudio.tracks.every(track => track.readyState === 'ended')), true);
  assert.doesNotMatch(await search.innerText(), /new york/i);
  await page.getByRole('button', { name: 'Use this answer' }).click();
  assert.match(await search.innerText(), /new york/i);
  assert.deepEqual(posts, []);
  console.log('On-device capture, microphone cleanup, transcript review and confirmed tile update passed.');
} finally { await browser.close(); }

