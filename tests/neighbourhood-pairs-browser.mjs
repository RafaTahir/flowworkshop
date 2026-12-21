// FLOW_ENGINE=webkit for mobile WebKit. FLOW_TEST_URL may also point to the live guides.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const api = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const webkit = process.env.FLOW_ENGINE === 'webkit';
const browser = await (webkit ? api.webkit.launch() : api.chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL }));
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const path = '/cities/new-york?areas=soho--chinatown#market-map';
const other = '/cities/new-york?areas=chinatown--soho#market-map';
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: webkit ? 320 : 375, height: 810 }, hasTouch: true, isMobile: true,
    reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 45000));
  page.on('pageerror', err => errors.push(err.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: async url => {
        if (window.simulateDenied) throw Error('Unavailable');
        window.pairLink = url;
      },
    } });
  });
  const left = page.locator('.nm-choice button').first();
  const menu = page.locator('.nm-buttons');
  const save = menu.locator('button').first();
  const copy = menu.locator('button').nth(1);
  const expectPair = async (a, b) => {
    await left.waitFor();
    assert.deepEqual(await page.locator('.nm-scopes span').allTextContents(), [a, b]);
  };
  const soho = 'SoHo · TLC zone 211';
  const china = 'Chinatown · TLC zone 45';
  await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
  await expectPair(soho, china);
  assert.equal(page.url(), origin + path);
  await page.waitForFunction(() => document.activeElement?.id === 'market-map');
  await copy.tap();
  await page.waitForFunction(() => !!window.pairLink);
  assert.equal(await page.evaluate(() => window.pairLink), origin + path);
  const historySize = await page.evaluate(() => history.length);
  await page.getByRole('button', { name: 'Swap locations' }).tap();
  assert.equal(await page.evaluate(() => history.length), historySize);
  assert.equal(page.url(), origin + other);
  await expectPair(china, soho);
  await page.evaluate(() => { window.simulateDenied = true; });
  await copy.tap();
  await page.locator('.nm-feedback a').waitFor();
  assert.equal(await page.locator('.nm-feedback a').getAttribute('href'), origin + other);
  await save.tap();
  await page.locator('.nm-feedback a[href="/#/saved"]').waitFor();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expectPair(china, soho);
  assert.equal(await save.getAttribute('aria-pressed'), 'true');
  if (process.env.FLOW_CHECK_SCREEN) await page.screenshot({ path: process.env.FLOW_CHECK_SCREEN });
  await page.locator('.nm-feedback a').tap();
  const gallery = page.locator('.fe-pairs');
  await gallery.locator('li').waitFor();
  assert.equal(await gallery.locator('li').count(), 1);
  await gallery.locator('li button').tap();
  await gallery.getByRole('button', { name: 'Undo' }).tap();
  await gallery.locator('.fe-saved-cover').tap();
  await expectPair(china, soho);
  await page.locator('header .nm-toggle').tap();
  assert.equal(page.url(), origin + '/cities/new-york#market-map');
  assert.equal(await page.locator('.nm-pin[aria-pressed=true]').textContent(), '1');
  await page.goto(origin + '/cities/new-york?areas=soho--soho#market-map', { waitUntil: 'domcontentloaded' });
  await page.locator('button.nm-pin').first().waitFor();
  assert.equal(await menu.count(), 0);
  await page.goto(origin + '/cities/singapore?areas=harbourfront--orchard#market-map', { waitUntil: 'domcontentloaded' });
  await left.waitFor();
  assert.equal(await save.getAttribute('aria-pressed'), 'false');
  for (const width of [320, 375, 768, 1280]) {
    await page.setViewportSize({ width, height: 810 });
    assert.ok(await menu.evaluate(el => el.scrollWidth <= el.clientWidth + 1 &&
      [...el.querySelectorAll('button')].every(b => b.getBoundingClientRect().height >= 44 && b.scrollWidth <= b.clientWidth + 1)));
  }
  assert.deepEqual(errors, []);
  console.log('Deep links, mobile swap, copy fallback, saved pairs, undo, reload, map return and responsive sizing passed.');
} finally { await browser.close(); }
