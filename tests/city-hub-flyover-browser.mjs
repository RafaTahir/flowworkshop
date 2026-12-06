/** Check real stills, clips and downloadable guides against a running optimized preview. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const canonical = 'https://flowworkshop.vercel.app';
const cities = [
  ['new-york', 'New York'], ['singapore', 'Singapore'], ['kuala-lumpur', 'Kuala Lumpur'],
  ['london', 'London'], ['bangkok', 'Bangkok'], ['manila', 'Manila'], ['jakarta', 'Jakarta'],
  ['ho-chi-minh-city', 'Ho Chi Minh City'], ['sydney', 'Sydney'],
];
const phone = { viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true };
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL ? { channel: process.env.FLOW_BROWSER_CHANNEL } : {}),
});

const path = id => '/cities/' + id;
const asset = (id, variant, extension) => '/cities/flyovers/' + id + '-' + variant + '.' + extension;
const playButton = page => page.getByRole('button', { name: 'Play flyover', exact: true });
const pauseButton = page => page.getByRole('button', { name: 'Pause flyover', exact: true });
const video = page => page.locator('video.city-hub-video');

async function openGuide(page, id, name) {
  const response = await page.goto(origin + path(id), { waitUntil: 'domcontentloaded' });
  assert.ok(response?.ok(), 'guide document responds successfully');
  await page.getByRole('heading', { level: 1, name: new RegExp(name) }).waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function waitForPoster(page, id, variant) {
  await page.waitForFunction(url => {
    const image = document.querySelector('.city-hub-art img');
    return image?.complete && image.naturalWidth > 0 && new URL(image.currentSrc).pathname === url;
  }, asset(id, variant, 'webp'));
}

async function checkNative() {
  const context = await browser.newContext({ ...phone, javaScriptEnabled: false, acceptDownloads: true });
  try {
    const page = await context.newPage();
    for (const [id, name] of cities) {
      await openGuide(page, id, name);
      await waitForPoster(page, id, 'mobile');
      assert.equal(await video(page).count(), 0);
      assert.equal(await playButton(page).count(), 0);
      const downloadLink = page.getByRole('link', { name: 'Download city guide', exact: true });
      const filename = 'flow-' + id + '-market-entry.txt';
      const [download] = await Promise.all([page.waitForEvent('download'), downloadLink.tap()]);
      assert.equal(download.suggestedFilename(), filename);
      const text = await readFile(await download.path(), 'utf8');
      assert.ok(text.includes(name));
      assert.ok(text.includes('By day 90') && text.includes('RESEARCH SOURCES'));
      assert.ok(text.includes(canonical + path(id)));
      await page.getByRole('link', { name: '90-day plan', exact: true }).tap();
      assert.equal(new URL(page.url()).hash, '#city-launch-checklist');
    }
  } finally {
    await context.close();
  }
}

async function checkDesktopAutoplay() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
  let releasePoster;
  const posterHeld = new Promise(resolve => { releasePoster = resolve; });
  try {
    const page = await context.newPage();
    const clips = [];
    page.on('request', request => { if (request.url().endsWith('.mp4')) clips.push(new URL(request.url()).pathname); });
    await page.route(origin + asset('singapore', 'desktop', 'webp'), async route => {
      await posterHeld;
      await route.continue();
    });
    await openGuide(page, 'singapore', 'Singapore');
    await playButton(page).waitFor();
    assert.deepEqual(clips, []);
    releasePoster();
    await waitForPoster(page, 'singapore', 'desktop');
    await page.locator('.city-hub-video.is-visible').waitFor();
    await pauseButton(page).focus();
    await page.keyboard.press('Space');
    await playButton(page).waitFor();
    assert.equal(await playButton(page).evaluate(button => button === document.activeElement), true);
    assert.equal(await video(page).evaluate(element => element.paused), true);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !document.querySelector('.city-hub-video')?.paused);
    assert.deepEqual([...new Set(clips)], [asset('singapore', 'desktop', 'mp4')]);
    const replay = page.getByRole('button', { name: 'Replay flyover', exact: true });
    await replay.waitFor({ timeout: 20000 });
    assert.equal(await video(page).evaluate(element => element.ended && !element.loop && element.muted && element.playsInline), true);
    await replay.press('Enter');
    await pauseButton(page).waitFor();
  } finally {
    releasePoster();
    await context.close();
  }
}

async function checkPhonePreferences() {
  for (const preference of ['motion', 'save-data', '2g']) {
    const context = await browser.newContext({ ...phone, reducedMotion: preference === 'motion' ? 'reduce' : 'no-preference' });
    try {
      if (preference !== 'motion') await context.addInitScript(type => {
        const connection = new EventTarget();
        Object.assign(connection, { saveData: type === 'save-data', effectiveType: type === '2g' ? '2g' : '4g' });
        Object.defineProperty(navigator, 'connection', { value: connection });
      }, preference);
      const page = await context.newPage();
      await openGuide(page, 'kuala-lumpur', 'Kuala Lumpur');
      await waitForPoster(page, 'kuala-lumpur', 'mobile');
      await playButton(page).waitFor();
      assert.equal(await video(page).getAttribute('src'), null);
      if (preference === 'motion') {
        await playButton(page).tap();
        await page.waitForFunction(() => document.querySelector('.city-hub-video')?.classList.contains('is-visible'));
        assert.equal(await video(page).getAttribute('src'), asset('kuala-lumpur', 'mobile', 'mp4'));
      }
      if (preference === '2g') {
        await page.getByRole('link', { name: '90-day plan', exact: true }).press('Enter');
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => document.activeElement?.id === 'city-launch-checklist');
        assert.equal(new URL(page.url()).hash, '#city-launch-checklist');
      }
    } finally {
      await context.close();
    }
  }
}

async function checkRejectedAutoplay() {
  const context = await browser.newContext({ ...phone, reducedMotion: 'no-preference' });
  try {
    await context.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      let first = true;
      HTMLMediaElement.prototype.play = function () {
        if (first && this.classList.contains('city-hub-video')) {
          first = false;
          return Promise.reject(new DOMException('Browser blocked autoplay', 'NotAllowedError'));
        }
        return play.call(this);
      };
    });
    const page = await context.newPage();
    await openGuide(page, 'new-york', 'New York');
    await waitForPoster(page, 'new-york', 'mobile');
    await page.waitForFunction(() => Boolean(document.querySelector('.city-hub-video')?.getAttribute('src')));
    await playButton(page).waitFor();
    assert.equal(await page.locator('.city-hub-video.is-visible').count(), 0);
    await playButton(page).tap();
    await page.locator('.city-hub-video.is-visible').waitFor();
  } finally {
    await context.close();
  }
}

try {
  await checkNative();
  await checkDesktopAutoplay();
  await checkPhonePreferences();
  await checkRejectedAutoplay();
  console.log('City guide flyovers passed on 320px touch, desktop keyboard and no-JavaScript downloads.');
} finally {
  await browser.close();
}
