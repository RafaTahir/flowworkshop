import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const timeout = Number(process.env.FLOW_BROWSER_TIMEOUT || 30_000);
const dayImage = '**/globe/nasa-blue*';
const browser = await chromium.launch({
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
  args: ['--enable-unsafe-swiftshader'],
});

// Wait for real, unobstructed WebGL pins. A directory link or a hidden, pre-positioned
// marker would otherwise pass this test even with an empty globe.
async function markers(page, previous = []) {
  const frame = await page.waitForFunction(before => {
    const scene = document.querySelector('.globe-canvas');
    const gl = scene?.querySelector('canvas')?.getContext('webgl2');
    if (document.hidden || !gl || gl.isContextLost() || !gl.drawingBufferWidth) return false;
    const bounds = scene.getBoundingClientRect();
    const visible = [];
    for (const pin of scene.querySelectorAll('a.globe-pin[data-city]')) {
      const dot = pin.querySelector('.globe-pin-dot').getBoundingClientRect();
      const x = dot.x + dot.width / 2;
      const y = dot.y + dot.height / 2;
      if (!dot.width || document.elementFromPoint(x, y)?.closest('a.globe-pin') !== pin) continue;
      const label = pin.querySelector('.globe-pin-label');
      const labelled = pin.hasAttribute('data-show-label') && label.offsetWidth > 0 && getComputedStyle(label).visibility === 'visible';
      visible.push({ id: pin.dataset.city, x: x - bounds.left, y: y - bounds.top, labelled });
    }
    if (!visible.some(pin => pin.labelled)) return false;
    if (before.length && !visible.some(pin => before.some(old =>
      old.id === pin.id && Math.hypot(old.x - pin.x, old.y - pin.y) > 2))) return false;
    return visible;
  }, previous);
  try { return await frame.jsonValue(); }
  finally { await frame.dispose(); }
}

async function verifyZoom(page, mobile) {
  await page.locator('.globe-canvas a.globe-pin[data-show-label]').first().waitFor();
  const before = await markers(page);
  const zoom = page.getByRole('button', { name: 'Zoom in', exact: true });
  if (mobile) await zoom.tap();
  else await zoom.click();
  await markers(page, before);
}

async function openGuide(page, link, id, mobile) {
  const city = releasedCities.find(item => item.id === id);
  assert.ok(city, 'The selected link belongs to a released city');
  assert.equal(await link.getAttribute('href'), cityHubPath(id));
  if (mobile) await link.locator('.globe-pin-dot').tap();
  else await link.click();
  if (mobile && await page.locator('.earth-canvas').count()) await page.locator('.earth-card a').tap();
  await page.waitForURL(base + cityHubPath(id), { waitUntil: 'commit' });
  await page.locator('#city-hub-title').filter({ hasText: city.name }).waitFor();
}

async function delayedImage(page) {
  let release;
  const held = new Promise(resolve => { release = resolve; });
  let intercepted = false;
  await page.route(dayImage, async route => {
    intercepted = true;
    await held;
    await route.continue();
  });
  try {
    const [day] = await Promise.all([
      page.waitForRequest(dayImage),
      page.goto(base, { waitUntil: 'commit' }),
    ]);
    await verifyZoom(page, true);
    assert.ok(intercepted, 'The day image must be held while zooming');
    const finished = page.waitForEvent('requestfinished', { predicate: request => request.url() === day.url() });
    release();
    const response = await (await finished).response();
    assert.ok(response?.ok(), 'The delayed day image must finish successfully');
    await page.waitForFunction(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));
    // Retry an unavailable second layer in place, staying on the same view.
    const zoomed = await markers(page);
    const night = '**/globe/nasa-black*';
    await page.route(night, route => route.abort('failed'), { times: 1 });
    await page.getByRole('button', { name: 'Night lights', exact: true }).tap();
    const retry = page.getByRole('button', { name: 'Retry night lights', exact: true });
    const [restored] = await Promise.all([page.waitForResponse(night), retry.tap()]);
    assert.ok(restored.ok());
    await restored.finished();
    await retry.waitFor({ state: 'hidden' });
    const recovered = await markers(page);
    const matches = recovered.filter(pin => zoomed.some(old => old.id === pin.id &&
      Math.hypot(old.x - pin.x, old.y - pin.y) < 1));
    assert.ok(matches.length >= 2, 'The zoomed city positions should survive a retry');
    const { id } = recovered.find(pin => pin.labelled);
    await openGuide(page, page.locator(`.globe-canvas a.globe-pin[data-city="${id}"]`), id, true);
  } finally {
    release();
    await page.unrouteAll({ behavior: 'wait' });
  }
}

async function missingImagery(page) {
  const abort = route => route.abort('failed');
  await page.route('**/globe/nasa-*', abort);
  await page.route('**/globe/countries.json*', abort);
  const failed = path => page.waitForEvent('requestfailed', {
    predicate: request => new URL(request.url()).pathname.startsWith('/globe/' + path),
  });
  await Promise.all([failed('nasa-blue'), page.goto(base, { waitUntil: 'commit' })]);
  await page.getByRole('button', { name: 'Retry Earth imagery', exact: true }).waitFor();
  await verifyZoom(page, false);
  await page.locator('#gl-cities > summary').click();
  const directory = page.getByRole('navigation', { name: 'City guides', exact: true });
  await directory.waitFor();
  assert.equal(await directory.getByRole('link').count(), releasedCities.length);
  await openGuide(page, directory.locator('a[data-city="new-york"]'), 'new-york', false);
}

try {
  for (const mobile of [true, false]) {
    const context = await browser.newContext({
      viewport: { width: mobile ? 390 : 1280, height: 844 }, isMobile: mobile, hasTouch: mobile,
      reducedMotion: 'reduce', serviceWorkers: 'block',
    });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(timeout);
      page.setDefaultNavigationTimeout(timeout);
      // The full-size NASA texture now belongs exclusively to the fallback
      // renderer. Tiled recovery is tested in earth-resilience-browser.
      await page.route('**/earth/cesium/index.js*', route => route.abort('failed'));
      await page.bringToFront();
      if (mobile) await delayedImage(page);
      else await missingImagery(page);
      console.log(mobile ? 'Mobile WebGL pins and zoom worked before the day image arrived. City guide opened.'
        : 'Desktop WebGL pins, zoom and the city directory worked without imagery or borders.');
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
