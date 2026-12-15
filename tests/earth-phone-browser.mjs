import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { destinationView } from '../src/lib/earthView.ts';

const api = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const webkit = process.env.FLOW_ENGINE === 'webkit';
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await (webkit ? api.webkit : api.chromium).launch(webkit ? {} : {
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
  args: ['--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({
    isMobile: true, hasTouch: true, viewport: { width: 375, height: 690 },
    deviceScaleFactor: 3, reducedMotion: 'no-preference',
  });
  const errors = [];
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 90000));
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => {
    if (r.status() >= 400 && r.url().startsWith(origin + '/earth/')) errors.push(r.url());
  });
  await page.addInitScript(() => performance.setResourceTimingBufferSize(5000));
  await page.goto(origin, { waitUntil: 'commit' });
  const button = name => page.getByRole('button', { name, exact: true });
  const host = page.locator('.earth-canvas');
  await host.locator('a[data-show-label]').first().waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
  await button('Zoom in').tap();
  await page.waitForFunction(() => +document.querySelector('.earth-canvas').dataset.range < 12000000);
  assert.equal(await page.evaluate(() => window.visualViewport.scale), 1);
  for (const [id, title] of [['midtown', 'Midtown Manhattan'], ['paris', 'Paris']]) {
    await (await page.locator('.earth-card').count() ? page.locator('.earth-district') : button('Choose a 3D destination')).tap();
    await button(id === 'midtown' ? 'New York boroughs' : 'All 24 cities').tap();
    const choice = button('Fly to ' + title);
    await choice.evaluate((element, { range, id }) => {
      element.addEventListener('click', () => {
        const host = document.querySelector('.earth-canvas');
        const canvas = host.querySelector('canvas');
        const start = performance.now();
        let arrival;
        const observe = new MutationObserver(() => {
          const now = performance.now();
          if (+host.dataset.range === range) arrival ??= now;
          if (!arrival || !(id === 'midtown' ? +canvas.dataset.boroughBlocks > 0 : canvas.dataset.modelCity === id)) return;
          const first = performance.getEntriesByType('resource').find(entry =>
            entry.startTime >= start && entry.name.includes(id === 'midtown' ? '/earth/boroughs/' : '/earth/world-buildings/paris/'));
          window.flightResult = {
            id, firstRequestMs: first && Math.round(first.startTime - start),
            arrivalMs: Math.round(arrival - start), visibleMs: Math.round(now - start),
            waitAfterArrivalMs: Math.round(now - arrival),
          };
          observe.disconnect();
        });
        observe.observe(host, { attributes: true, subtree: true, attributeFilter: ['data-range', 'data-model-city', 'data-borough-blocks'] });
      }, { once: true });
    }, { id, range: destinationView(id).range });
    await choice.tap();
    await page.waitForFunction(id => window.flightResult?.id === id, id);
    const result = await page.evaluate(() => window.flightResult);
    console.log(webkit ? 'WebKit' : 'Chromium', JSON.stringify(result));
    if (process.env.FLOW_EXPECT_EARLY === '1') assert.ok(result.firstRequestMs < result.arrivalMs, id);
    await button('Overhead view').tap();
    await button('Show skyline').tap();
  }
  assert.deepEqual(errors, []);
  // A local SPA fallback can return the homepage with status 200 for a missing
  // Cesium file, concealing a production 404. Verify real ephemeris data.
  const table = await page.request.get(origin + '/earth/cesium/Assets/IAU2006_XYS/IAU2006_XYS_18.json');
  assert.ok(table.ok());
  assert.ok((await table.json()).samples.length > 0);
} finally { await browser.close(); }
