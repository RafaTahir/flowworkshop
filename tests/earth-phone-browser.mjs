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
  let missingPhoto = false;
  if (!webkit) {
    // A failed featured photo must still leave usable buildings, streets and controls.
    await page.route('**/earth/frontages/paris.webp*', route => {
      missingPhoto = true;
      return route.abort();
    });
  }
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 90000));
  page.on('console', message => {
    if (/Flow Earth renderer|shader failed to compile/i.test(message.text())) errors.push(message.text().slice(0, 250));
  });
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
    // The renderer can report loaded tiles even when WebKit cleared the
    // drawing buffer. Sample the actual center of the phone below the card.
    await button('Zoom in').tap();
    await page.waitForFunction(range => +document.querySelector('.earth-canvas').dataset.range < .75 * range,
      destinationView(id).range);
    await page.waitForTimeout(1050);
    const shot = await page.screenshot({ clip: { x: 28, y: 262, width: 320, height: 200 }, scale: 'css' });
    const edges = await page.evaluate(async data => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 200;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0, 320, 200);
      const pixels = context.getImageData(0, 0, 320, 200).data;
      let count = 0;
      for (let i = 0; i < pixels.length - 16; i += 4) {
        if (Math.abs(pixels[i + 1] - pixels[i + 17]) > 12) count++;
      }
      return count;
    }, shot.toString('base64'));
    assert.ok(edges > 500, id + ' close-up should render visible features');
    assert.equal(await page.evaluate(() => window.visualViewport.scale), 1);
    await button('Overhead view').tap();
    await button('Show skyline').tap();
  }
  assert.equal(missingPhoto, !webkit);
  assert.deepEqual(errors, []);
  // A local SPA fallback can return the homepage with status 200 for a missing
  // Cesium file, concealing a production 404. Verify real ephemeris data.
  const table = await page.request.get(origin + '/earth/cesium/Assets/IAU2006_XYS/IAU2006_XYS_18.json');
  assert.ok(table.ok());
  assert.ok((await table.json()).samples.length > 0);
} finally { await browser.close(); }
