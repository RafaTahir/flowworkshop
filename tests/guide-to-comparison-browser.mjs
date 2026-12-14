/** Check guide-to-comparison handoff and pricing deep links against a local production preview. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { marketSignals } from '../src/features/cities/marketSignals/index.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const timeout = Number(process.env.FLOW_BROWSER_TIMEOUT) || 30_000;
const browser = await chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL || 'chrome' });
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const link = (scope, name) => scope.getByRole('link', { name, exact: true });
const guide = '/cities/nairobi#market-spending';
const handoff = '/pricing?city=nairobi&topic=spending#choose-city';
const comparison = '/pricing?city=nairobi&compare=paris&topic=spending';

async function expectFocus(page, control) {
  await control.and(page.locator(':focus')).waitFor();
  assert.ok(await control.evaluate(el => {
    const { top, bottom } = el.getBoundingClientRect();
    return top >= -1 && bottom <= innerHeight + 1;
  }), 'The focused control should be visible: ' + control);
}

async function exercise(width) {
  const mobile = width === 320;
  const context = await browser.newContext({
    viewport: { width, height: 850 }, isMobile: mobile, hasTouch: mobile,
    reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  const errors = [];
  const activate = control => mobile ? control.tap() : control.press('Enter');
  try {
    context.setDefaultTimeout(timeout);
    await context.route('**/api/market-workbook**', route => {
      const request = route.request();
      if (request.method() !== 'GET' || new URL(request.url()).searchParams.get('action') !== 'status') {
        errors.push('Unexpected workbook request: ' + request.method());
      }
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ available: false, mode: null }) });
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const dialog = page.getByRole('dialog');
    const compare = link(page.locator('.mb-spending'), 'Compare spending');
    const spending = page.getByRole('button', { name: 'Spending', exact: true, pressed: true });
    async function openFromGuide() {
      await page.waitForURL(origin + guide);
      // Wait through the handoff from the static city guide to the interactive one.
      await page.locator('.city-report-opener').waitFor();
      assert.equal(await compare.getAttribute('href'), handoff);
      await activate(compare);
      await dialog.waitFor();
      assert.equal(await button(dialog, 'Nairobi').isEnabled(), false);
      assert.equal(await button(dialog, 'Paris').isEnabled(), true);
      assert.equal(await dialog.getByRole('button', { pressed: true }).count(), 0, 'A direct visit must not preselect the second city');
      assert.ok(await dialog.evaluate(node => node.contains(document.activeElement) && node.scrollWidth <= node.clientWidth + 1));
    }
    async function checkSpending() {
      await page.waitForURL(origin + comparison);
      await spending.waitFor();
      assert.equal(await dialog.count(), 0, 'A completed comparison must stay out of the picker');
      for (const id of ['nairobi', 'paris']) {
        await page.getByRole('table', { name: marketSignals[id].spending.title, exact: true }).waitFor();
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    }

    await page.goto(origin + guide, { waitUntil: 'domcontentloaded' });
    await openFromGuide();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await expectFocus(page, button(page, 'Change London'));
    assert.equal(new URL(page.url()).hash, '');
    await spending.waitFor();
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await openFromGuide();
    await activate(button(dialog, 'Paris'));
    await checkSpending();
    await expectFocus(page, page.locator('#preview-title'));
    await activate(link(page.locator('#preview-title'), 'Paris'));
    await page.locator('#findings-paris:focus').waitFor();
    assert.ok(await page.locator('#findings-paris h3').evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight;
    }));
    await activate(spending);
    await page.waitForURL(origin + comparison);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await checkSpending();
    const paris = link(page, 'Open Paris guide');
    const parisGuide = '/cities/paris#market-spending';
    assert.equal(await paris.getAttribute('href'), parisGuide);
    await activate(paris);
    await page.waitForURL(origin + parisGuide);
    await expectFocus(page, page.locator('h3#market-spending'));

    await page.goto(origin + '/pricing#plans', { waitUntil: 'domcontentloaded' });
    await page.waitForURL(origin + '/pricing#plans');
    // The entire pricing section can be taller than a phone screen.
    await page.locator('#plans:focus').waitFor();
    assert.ok(await page.locator('#plans-heading').evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.top >= -1 && rect.bottom <= innerHeight + 1;
    }), 'Direct pricing links should bring the pricing heading into view');
    assert.equal(await dialog.count(), 0);
    assert.deepEqual(errors, []);
    console.log(width + 'px guide → spending picker, Escape, Back, Paris, reload, guide focus and pricing focus passed.');
  } finally {
    await context.close();
  }
}

try {
  await exercise(320);
  await exercise(1280);
} finally {
  await browser.close();
}
