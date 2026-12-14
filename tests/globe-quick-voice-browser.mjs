/** Check voice entry directly from the globe with a synthetic on-device recognizer. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });

async function checkTarget(control) {
  await control.waitFor();
  assert.ok(await control.evaluate(el => {
    const { x, y, right, bottom, width, height } = el.getBoundingClientRect();
    return width >= 44 && height >= 44 && x >= -1 && y >= -1 && right <= innerWidth + 1 && bottom <= innerHeight + 1
      && el.contains(document.elementFromPoint(x + width / 2, y + height / 2))
      && document.documentElement.scrollWidth <= innerWidth + 1;
  }), 'Expected an unobstructed 44px target in the viewport for ' + control);
}

async function checkQuickVoice(mobile, transcript, city, id) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 320, height: 844 } : { width: 1280, height: 900 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  try {
    context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 45_000);
    await context.addInitScript(() => {
      const actual = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.includes('webgl') ? null : actual.call(this, type, ...args);
      };
      window.voiceStarts = [];
      if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => {
        window.voiceStarts.push('microphone');
        throw new Error('Real microphone access is disabled during tests');
      };
      window.SpeechRecognition = class {
        processLocally = false;
        static async available() { return 'available'; }
        start() { window.voiceStarts.push(this.processLocally ? 'local' : 'remote'); }
        stop() { this.onresult({ results: [[{ transcript: window.fixtureCity }]] }); this.onend(); }
        abort() {}
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const button = name => page.getByRole('button', { name, exact: true });
    const activate = control => mobile ? control.tap() : control.press('Enter');
    const quick = button('Say a city');
    const review = page.getByRole('textbox', { name: 'Review your spoken answer', exact: true });
    const browse = page.locator('#gl-cities > summary');
    const directoryOpen = () => page.locator('#gl-cities').evaluate(el => el.open);
    const starts = () => page.evaluate(() => window.voiceStarts);
    async function speak(words, answer) {
      await page.evaluate(text => { window.fixtureCity = text; }, words);
      await activate(quick);
      await checkTarget(button('Finish speaking'));
      await activate(button('Finish speaking'));
      assert.equal(await review.inputValue(), words);
      await checkTarget(button(answer));
      await checkTarget(button('Cancel'));
      assert.equal(page.url(), origin + '/');
      assert.equal(await directoryOpen(), false);
    }

    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.locator('.canvas-globe a.globe-pin[data-show-label]').first().waitFor();
    await quick.waitFor();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    for (const control of [quick, browse, button('Zoom in')]) await checkTarget(control);
    assert.equal(await directoryOpen(), false);
    assert.deepEqual(await starts(), []);

    await speak(transcript, 'Use ' + city);
    if (mobile) await button('Cancel').tap();
    else await review.press('Escape');
    await quick.and(page.locator(':focus')).waitFor();
    assert.equal(await directoryOpen(), false);
    assert.equal(page.url(), origin + '/');

    await speak('London or Paris', 'Use this answer');
    await activate(button('Use this answer'));
    await page.getByText('Choose a city below or say one city name again.', { exact: true }).waitFor();
    assert.equal(await directoryOpen(), true);
    await checkTarget(button('Speak a city'));
    const links = page.getByRole('navigation', { name: 'City guides', exact: true }).getByRole('link');
    assert.equal(await links.count(), releasedCities.length);
    assert.equal(page.url(), origin + '/');
    if (mobile) await browse.tap();
    else await links.first().press('Escape');
    await page.locator('#gl-cities:not([open])').waitFor();

    await speak(transcript, 'Use ' + city);
    assert.deepEqual(await starts(), ['local', 'local', 'local']);
    await activate(button('Use ' + city));
    await page.waitForURL(origin + cityHubPath(id));
    await button('Customize PDF or Excel').waitFor();
    await page.goBack();
    await quick.and(page.locator(':focus')).waitFor();
    assert.equal(await directoryOpen(), false);
    await checkTarget(quick);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}

try {
  await checkQuickVoice(true, 'NYC', 'New York City', 'new-york');
  await checkQuickVoice(false, 'K L', 'Kuala Lumpur', 'kuala-lumpur');
  console.log('Direct globe voice entry, review, cancellation, ambiguous names and Back focus passed on touch and keyboard.');
} finally { await browser.close(); }
