/** Confirm spoken city pairs before opening a comparison, without using a real microphone. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { marketWorkbookPricingPath } from '../src/features/commerce/offer.ts';
import { CITY_SHORTLIST_KEY, encodeShortlistEntries } from '../src/lib/citySessions.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
const saved = encodeShortlistEntries(['paris', 'london']);

async function checkPair(mobile, transcript, suggestion, pair, topic) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 320, height: 844 } : { width: 1280, height: 900 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', serviceWorkers: 'block',
    storageState: { cookies: [], origins: [{ origin, localStorage: [{ name: CITY_SHORTLIST_KEY, value: saved }] }] },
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
        stop() { this.onresult({ results: [[{ transcript: window.fixtureCity }]] }); this.onend(); }
        abort() {}
      };
    });
    const errors = [];
    await context.route('**/api/market-workbook**', route => {
      const request = route.request();
      if (request.method() !== 'GET' || new URL(request.url()).searchParams.get('action') !== 'status') {
        errors.push('Unexpected workbook request ' + request.method());
      }
      return route.fulfill({ json: { available: false, mode: null } });
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const button = name => page.getByRole('button', { name, exact: true });
    const activate = control => mobile ? control.tap() : control.press('Enter');
    const quick = button('Say a city');
    const directory = page.locator('#gl-cities');
    const review = page.getByRole('textbox', { name: 'Review your spoken answer', exact: true });
    const checkSaved = async () => assert.equal(await page.evaluate(key => localStorage.getItem(key), CITY_SHORTLIST_KEY), saved);
    async function confirm(words, label) {
      await page.evaluate(value => { window.fixtureCity = value; }, words);
      await activate(quick);
      await activate(button('Finish speaking'));
      assert.equal(await review.inputValue(), words);
      const use = button(label);
      await use.waitFor();
      assert.equal(page.url(), origin + '/');
      assert.equal(await directory.evaluate(el => el.open), false);
      assert.ok(await use.evaluate(el => {
        const { x, y, width, height, right, bottom } = el.getBoundingClientRect();
        return x >= -1 && y >= -1 && right <= innerWidth + 1 && bottom <= innerHeight + 1 && height >= 44
          && el.contains(document.elementFromPoint(x + width / 2, y + height / 2))
          && document.documentElement.scrollWidth <= innerWidth + 1;
      }), 'The full confirmation must fit on screen');
      await checkSaved();
      await activate(use);
    }

    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.locator('.canvas-globe a.globe-pin[data-show-label]').first().waitFor();
    await page.getByRole('link', { name: 'Saved cities (2)', exact: true }).waitFor();
    await confirm(transcript, suggestion);
    const url = origin + marketWorkbookPricingPath(pair) + (topic ? '&topic=' + topic : '');
    await page.waitForURL(url);
    const topics = page.getByRole('group', { name: 'Comparison topic', exact: true });
    await topics.getByRole('button', { name: topic === 'spending' ? 'Spending' : 'Local demand', pressed: true, exact: true }).waitFor();
    assert.deepEqual(await page.locator('#preview-title a').evaluateAll(links => links.map(a => a.hash)),
      ['#findings-' + pair.first, '#findings-' + pair.second]);
    assert.equal(page.url(), url);
    assert.equal(await page.getByRole('dialog').count(), 0);
    await button('Save both cities').waitFor();
    await checkSaved();

    await page.goBack({ waitUntil: 'domcontentloaded' });
    await quick.and(page.locator(':focus')).waitFor();
    assert.equal(page.url(), origin + '/');
    assert.equal(await directory.evaluate(el => el.open), false);
    assert.equal(await review.isVisible(), false);
    await checkSaved();
    if (mobile) {
      await confirm('Compare Paris and London or Dubai', 'Use this answer');
      await directory.getByRole('navigation', { name: 'City guides', exact: true }).waitFor();
      assert.equal(await directory.evaluate(el => el.open), true);
      assert.equal(page.url(), origin + '/');
      await checkSaved();
    }
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}

try {
  await checkPair(true, 'Compare spending in NYC and KL', 'Use Spending in New York City vs Kuala Lumpur',
    { first: 'new-york', second: 'kuala-lumpur' }, 'spending');
  await checkPair(false, 'SF versus Tokyo', 'Use San Francisco vs Tokyo', { first: 'san-francisco', second: 'tokyo' });
  console.log('Reviewed city pairs, comparison topics, saved cities, ambiguous names and Back focus passed on touch and keyboard.');
} finally { await browser.close(); }
