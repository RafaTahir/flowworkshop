// Run against a built Flow site. Hold real façade images until the landmark is
// ready, then check that the same images reach the globe after the view closes.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({
  channel: process.env.FLOW_BROWSER_CHANNEL || undefined,
  args: ['--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({
  viewport: { width: 375, height: 812 }, deviceScaleFactor: 2,
  isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block',
});
page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 90000));
const host = page.locator('.earth-canvas');
const overlay = host.locator('canvas.earth-splats');
const button = (name, root = page) => root.getByRole('button', { name, exact: true });
const assetPaths = ['/earth/frontages/new-york.webp', '/earth/frontages/district.webp'];
const pathOf = url => new URL(url).pathname;
const textureBytes = new Set([512 * 256 * 4, 1024 * 512 * 4]);
const held = new Set(), errors = [];
let release;
const hold = new Promise(resolve => { release = resolve; });
page.on('pageerror', err => errors.push(err.message));

try {
  await page.addInitScript(() => {
    const trace = window.flowPhotoTrace = { decodes: [], uploads: [] };
    const state = () => document.querySelector('.earth-canvas')?.dataset.splatState ?? 'globe';
    const send = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (job, ...args) {
      if (job?.name === 'u_local' || job?.name === 'u_district') {
        trace.decodes.push({ name: job.name, state: state() });
      }
      return send.call(this, job, ...args);
    };
    const upload = WebGL2RenderingContext.prototype.texImage2D;
    WebGL2RenderingContext.prototype.texImage2D = function (...args) {
      const [, , , width, height, , , , pixels] = args;
      if (this.canvas instanceof HTMLCanvasElement && this.canvas.closest('.cesium-widget') &&
          ((width === 512 && height === 256) || (width === 1024 && height === 512)) &&
          ArrayBuffer.isView(pixels) && pixels.byteLength === width * height * 4) {
        trace.uploads.push({ bytes: pixels.byteLength, state: state() });
      }
      return upload.apply(this, args);
    };
  });
  await page.route('**/earth/frontages/**', async route => {
    const path = pathOf(route.request().url());
    if (assetPaths.includes(path)) {
      held.add(path);
      await hold;
    }
    await route.continue();
  });
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await host.locator('a[data-show-label]').first().waitFor();
  await button('Choose a 3D destination').tap();
  await button('All 24 cities').tap();
  await button('Fly to New York City', page.locator('.earth-picker')).tap();
  await button('Explore 3 landmark views', page.locator('.earth-card')).tap();
  await button('Explore Lower Manhattan', page.locator('.earth-views')).tap();
  await page.locator('.earth-canvas[data-splat="lower-manhattan"][data-splat-state="ready"]').waitFor();
  assert.deepEqual([...held].sort(), [...assetPaths].sort());

  const responses = Promise.all(assetPaths.map(path => page.waitForResponse(response => pathOf(response.url()) === path)));
  release();
  for (const response of await responses) {
    assert.ok(response.ok());
    assert.equal(await response.finished(), null);
  }
  const initial = await overlay.elementHandle();
  const depth = await host.getAttribute('data-splat-depth');
  const buffer = await overlay.evaluate(el => [el.width, el.height]);
  const controls = page.getByRole('group', { name: 'Landmark controls' });
  await button('Zoom in', controls).tap();
  await page.waitForFunction(z => Number(document.querySelector('.earth-canvas').dataset.splatDepth) > z, Number(depth));
  await button('Pan up', controls).tap();
  await button('Reset landmark view', controls).tap();
  await page.waitForFunction(z => Number(document.querySelector('.earth-canvas').dataset.splatDepth) === z, Number(depth));
  await page.waitForTimeout(900);
  assert.ok(await initial.evaluate(el => el.isConnected));
  assert.deepEqual(await overlay.evaluate(el => [el.width, el.height]), buffer);
  const covered = await page.evaluate(() => window.flowPhotoTrace);
  assert.deepEqual(covered, { decodes: [], uploads: [] }, 'The hidden façade images should stay compressed');
  if (process.env.FLOW_EARTH_SHOTS) await page.screenshot({ path: join(process.env.FLOW_EARTH_SHOTS, 'cover-landmark-after.png') });

  const globe = await host.locator('.cesium-widget canvas').first().elementHandle();
  await button('Return to globe').tap();
  await overlay.waitFor({ state: 'detached' });
  await page.waitForFunction(() => new Set(window.flowPhotoTrace.uploads.map(row => row.bytes)).size === 2);
  const resumed = await page.evaluate(() => window.flowPhotoTrace);
  assert.ok(await globe.evaluate(el => el.isConnected));
  assert.deepEqual(new Set(resumed.uploads.map(row => row.bytes)), textureBytes);
  assert.ok(resumed.uploads.every(row => row.state === 'globe'));
  assert.deepEqual(errors, []);
  console.log('Lower Manhattan kept both façade images compressed until exit, then uploaded', [...textureBytes], 'bytes on the same globe.');
} finally {
  release();
  await browser.close();
}
