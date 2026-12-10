/** Check real stills, clips and downloadable guides against a running optimized preview. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { releasedCities } from '../src/data/cityReleases.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const canonical = 'https://flowworkshop.vercel.app';
const cities = releasedCities.map(({ id, name }) => [id, name]);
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
const photos = JSON.parse(await readFile(new URL('../src/features/cities/cityPhotography.json', import.meta.url), 'utf8'));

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

async function checkCredit(page, id) {
  const photo = photos[id];
  const hero = page.locator('.city-hub-hero');
  const heroText = await hero.innerText();
  for (const text of ['Photo by', photo.landmark, photo.author, photo.license, 'Play flyover', 'Pause flyover', 'Replay flyover']) {
    assert.equal(heroText.includes(text), false, 'Hero has no visible label: ' + text);
  }
  assert.equal(await hero.locator('figcaption, a[rel~="license"]').count(), 0);
  const credit = page.getByRole('navigation', { name: 'More from Flow' }).getByRole('link', { name: 'Flyover credits', exact: true });
  assert.equal(await credit.getAttribute('href'), '/cities/flyovers/credits.txt');
  return credit;
}

async function checkPhotoGeometry(page, layout) {
  const photo = await page.locator('.city-hub-photo-frame').boundingBox();
  const copy = await page.locator('.city-hub-hero-content').boundingBox();
  assert.ok(photo && copy);
  if (layout === 'desktop') {
    const overlap = copy.x + copy.width - photo.x;
    assert.ok(overlap >= copy.width * .25 && overlap <= copy.width * .60, 'The photo extends behind the text gradient');
    assert.ok(photo.x + photo.width - copy.x - copy.width >= copy.width, 'At least half the hero remains clear of the text');
  } else {
    assert.ok(Math.abs(photo.width * 25 / 32 - photo.height) <= 1, 'Phone displays the full 32:25 frame');
    assert.ok(Math.abs(copy.y - photo.y - photo.height) <= 1, 'Guide follows the uninterrupted phone image');
  }
  const player = page.locator('.city-hub-player-button');
  if (await player.count()) {
    const box = await player.boundingBox();
    assert.ok(box && box.x >= photo.x && box.y >= photo.y
      && box.x + box.width <= photo.x + photo.width + 1
      && box.y + box.height <= photo.y + photo.height + 1, 'Play control stays inside the media area');
    assert.ok(box.width >= 44 && box.height >= 44, 'Icon retains a full touch target');
  }
}

async function checkNative() {
  const context = await browser.newContext({ ...phone, javaScriptEnabled: false, acceptDownloads: true });
  try {
    const page = await context.newPage();
    for (const [id, name] of cities) {
      await openGuide(page, id, name);
      await waitForPoster(page, id, 'mobile');
      const credits = await checkCredit(page, id);
      await checkPhotoGeometry(page, 'mobile');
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
      await page.getByRole('link', { name: 'Local market', exact: true }).tap();
      assert.equal(new URL(page.url()).hash, '#city-local-market');
      for (const label of ['Local demand', 'Competitors', 'Regulations', 'Demographics']) {
        const topic = page.locator('.city-market-topic').filter({ has: page.locator('summary strong', { hasText: label }) });
        await topic.locator('summary').tap();
        const findings = topic.locator('.city-market-findings > li');
        assert.ok(await findings.count() >= 2, id + ' ' + label);
        assert.ok(await findings.first().isVisible());
        assert.ok(text.includes(await findings.first().locator('h3').innerText()));
        assert.ok(text.includes(await findings.first().getByRole('link').first().getAttribute('href')));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await topic.locator('summary').tap();
      }
      await page.getByRole('link', { name: '90-day plan', exact: true }).tap();
      assert.equal(new URL(page.url()).hash, '#city-launch-checklist');
      if (id === 'new-york') {
        await credits.tap();
        const text = await page.locator('body').innerText();
        for (const photo of Object.values(photos)) {
          assert.ok(text.includes(photo.author) && text.includes(photo.source) && text.includes(photo.licenseUrl),
            'The native credits destination provides each author, original source and license');
        }
      }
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
    page.on('request', request => {
      const { pathname } = new URL(request.url());
      if (pathname.endsWith('.mp4')) clips.push(pathname);
    });
    await page.route(url => url.origin === origin && url.pathname === asset('singapore', 'desktop', 'webp'), async route => {
      await posterHeld;
      await route.continue();
    });
    await openGuide(page, 'singapore', 'Singapore');
    await playButton(page).waitFor();
    assert.deepEqual(clips, []);
    releasePoster();
    await waitForPoster(page, 'singapore', 'desktop');
    await checkCredit(page, 'singapore');
    await checkPhotoGeometry(page, 'desktop');
    await page.locator('.city-hub-video.is-visible').waitFor();
    await pauseButton(page).focus();
    await page.keyboard.press('Space');
    await playButton(page).waitFor();
    assert.equal(await playButton(page).evaluate(button => button === document.activeElement), true);
    assert.equal(await video(page).evaluate(element => element.paused), true);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !document.querySelector('.city-hub-video')?.paused);
    assert.deepEqual([...new Set(clips)], [asset('singapore', 'desktop', 'mp4')]);
    assert.equal(await video(page).evaluate(element => element.loop && element.muted && element.playsInline), true);
    const wrapped = await video(page).evaluate(element => new Promise(resolve => {
      let previous = element.currentTime;
      const timeout = setTimeout(() => { element.removeEventListener('timeupdate', watch); resolve(false); }, (element.duration + 10) * 1000);
      function watch() {
        const now = element.currentTime;
        if (previous > element.duration / 2 && now < element.duration / 2) {
          clearTimeout(timeout);
          element.removeEventListener('timeupdate', watch);
          resolve(!element.ended && !element.paused && element.classList.contains('is-visible'));
        }
        previous = now;
      }
      element.addEventListener('timeupdate', watch);
    }));
    assert.equal(wrapped, true, 'Native playback wraps naturally and stays visible without user input');
    assert.equal(await page.getByRole('button', { name: 'Replay flyover' }).count(), 0);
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
      await checkPhotoGeometry(page, 'mobile');
      assert.equal(await video(page).getAttribute('src'), null);
      await playButton(page).tap();
      await page.locator('.city-hub-video.is-visible').waitFor();
      const path = await video(page).evaluate(element => new URL(element.currentSrc).pathname);
      assert.equal(path, asset('kuala-lumpur', 'mobile', 'mp4'));
      await pauseButton(page).tap();
      assert.equal(await video(page).evaluate(element => element.paused), true);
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

async function checkVisibility() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference' });
  try {
    await context.addInitScript(() => {
      let hidden = true;
      Object.defineProperty(document, 'hidden', { get: () => hidden });
      window.setGuideHidden = value => {
        hidden = value;
        document.dispatchEvent(new Event('visibilitychange'));
      };
    });
    const page = await context.newPage();
    await openGuide(page, 'london', 'London');
    await waitForPoster(page, 'london', 'desktop');
    await playButton(page).waitFor();
    assert.equal(await video(page).getAttribute('src'), null, 'Background guides wait for a visible tab');
    const hide = () => page.evaluate(() => window.setGuideHidden(true));
    const show = () => page.evaluate(() => window.setGuideHidden(false));
    await show();
    await page.locator('.city-hub-video.is-visible').waitFor();
    await hide();
    await playButton(page).waitFor();
    assert.equal(await video(page).evaluate(element => element.paused), true);
    await show();
    await page.waitForFunction(() => document.querySelector('.city-hub-video')?.paused === false);
    await pauseButton(page).press('Space');
    await playButton(page).waitFor();
    await hide();
    await show();
    assert.equal(await video(page).evaluate(element => element.paused), true, 'A manual pause survives tab changes');
    await playButton(page).press('Enter');
    await page.waitForFunction(() => document.querySelector('.city-hub-video')?.paused === false);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await playButton(page).waitFor();
    await hide();
    await show();
    assert.equal(await video(page).evaluate(element => element.paused), true, 'Turning on reduced motion pauses ongoing playback');
  } finally {
    await context.close();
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
  await checkVisibility();
  await checkRejectedAutoplay();
  console.log('City guide loops passed on 320px touch and desktop keyboard, with natural wrap, background-tab recovery, motion/data preferences and native credits/downloads.');
} finally {
  await browser.close();
}
