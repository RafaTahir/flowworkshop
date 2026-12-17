import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const timeout = Number(process.env.FLOW_BROWSER_TIMEOUT || 60_000);
const browser = await chromium.launch({
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
  args: ['--enable-unsafe-swiftshader'],
});
const capture = async (page, label) => {
  if (process.env.FLOW_EARTH_SHOTS) await page.screenshot({ path: join(process.env.FLOW_EARTH_SHOTS, 'flow-earth-' + label + '.png') });
};
const tool = (page, name) => page.getByRole('button', { name, exact: true });
// The guide panel can restore before the async engine finishes loading.
const pose = page => page.locator('.earth-canvas[data-range]').evaluate(el => ({
  range: Number(el.dataset.range), bearing: Number(el.dataset.bearing),
  lat: Number(el.dataset.lat), lng: Number(el.dataset.lng),
}));
const pin = page => page.locator('.earth-canvas a[data-city="new-york"] .globe-pin-dot');
const frames = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));
async function setup(mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 996, height: 740 },
    serviceWorkers: 'block', reducedMotion: 'reduce', isMobile: mobile, hasTouch: mobile,
  });
  const requests = [];
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('request', req => { if (/^https?:/.test(req.url())) requests.push(new URL(req.url())); });
  page.setDefaultTimeout(timeout);
  await page.addInitScript(() => performance.setResourceTimingBufferSize(8000));
  await page.goto(base, { waitUntil: 'commit' });
  await pin(page).waitFor();
  await frames(page);
  const collisions = await page.locator('.earth-canvas').evaluate(el => {
    const labels = Array.from(el.querySelectorAll('[data-show-label] .globe-pin-label')).map(label => label.getBoundingClientRect());
    return labels.some((a, i) => labels.slice(i + 1).some(b =>
      a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom));
  });
  assert.equal(collisions, false);
  assert.ok(!requests.some(u => u.pathname.includes('/earth/nyc/buildings/')));
  await capture(page, mobile ? 'phone' : 'desktop');
  return { page, requests, errors };
}

async function manual() {
  const { page, requests, errors } = await setup(false);
  for (let i = 0; i < 10; i++) {
    const dot = await pin(page).boundingBox();
    if (dot) await page.mouse.move(Math.round(dot.x + dot.width / 2), Math.round(dot.y + dot.height / 2));
    const before = await pose(page);
    await page.mouse.wheel(0, -275);
    await page.waitForFunction(prev => Number(document.querySelector('.earth-canvas').dataset.range) < prev, before.range);
    await frames(page);
  }
  const view = await pose(page);
  console.log('Wheel only', view);
  assert.ok(view.range < 750 && Math.abs(view.lng + 74.006) < .006 && Math.abs(view.lat - 40.7128) < .005);
  assert.equal(await page.locator('.earth-card').count(), 0);
  assert.equal(page.url(), base + '/');
  await page.waitForFunction(() => performance.getEntriesByType('resource').some(e => new URL(e.name).pathname.endsWith('skyline.glb')));
  assert.ok(requests.some(u => u.pathname.includes('/earth/nyc/aerial/')));
  assert.ok(!requests.some(u => u.origin !== base && /cesium|arcgis|tiles|maps/.test(u.href)));
  await tool(page, 'Overhead view').click();
  await tool(page, 'Show skyline').waitFor();
  await tool(page, 'Rotate east').click();
  const rotated = await pose(page);
  assert.equal(rotated.lat, view.lat);
  assert.equal(rotated.lng, view.lng);
  assert.notEqual(rotated.bearing, view.bearing);
  await page.locator('#gl-world').press('-');
  assert.ok((await pose(page)).range > view.range);
  await tool(page, 'Reset globe').click();
  assert.equal((await pose(page)).range, 16800000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await tool(page, 'Fly to New York').click();
  await page.locator('.earth-card a').waitFor();
  await page.waitForFunction(() => Number(document.querySelector('.earth-canvas').dataset.range) < 15000000);
  await page.keyboard.press('Escape');
  const stopped = await pose(page);
  await page.waitForTimeout(600);
  assert.deepEqual(await pose(page), stopped);
  assert.ok(stopped.range > 4100);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await tool(page, 'Reset globe').click();
  const plus = await tool(page, 'Zoom in').boundingBox();
  await page.mouse.move(plus.x + plus.width / 2, plus.y + plus.height / 2);
  await page.mouse.down();
  await page.waitForFunction(() => Number(document.querySelector('.earth-canvas').dataset.range) < 6000000);
  await page.mouse.up();
  const held = await pose(page);
  await page.waitForTimeout(350);
  assert.deepEqual(await pose(page), held);
  assert.equal(held.lng, -32);
  assert.equal(held.lat, 30);
  assert.deepEqual(errors, []);
  console.log('Desktop wheel, overhead, orbit, reset, interrupted flight, keyboard and press-and-hold passed.');
  await page.close();
}

async function touch() {
  const { page, errors } = await setup(true);
  const session = await page.context().newCDPSession(page);
  const pinch = (type, d) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: d ? [{ x: 195 - d, y: 422, id: 1 }, { x: 195 + d, y: 422, id: 2 }] : [],
  });
  await pinch('touchStart', 36);
  await pinch('touchMove', 60);
  await pinch('touchMove', 84);
  await pinch('touchEnd', 0);
  const view = await pose(page);
  console.log('Touch pinch', view);
  assert.ok(view.range < 10000000);
  assert.ok(Math.abs(view.lat - 30) < .2 && Math.abs(view.lng + 32) < .2);
  await tool(page, 'Reset globe').tap();
  await frames(page);
  await pin(page).tap();
  const link = page.locator('.earth-card a');
  await link.waitFor();
  const arrival = await pose(page);
  assert.equal(arrival.range, 4100);
  assert.equal(await link.getAttribute('href'), '/cities/new-york');
  await tool(page, 'Rotate west').tap();
  const explored = await pose(page);
  assert.notEqual(explored.bearing, arrival.bearing);
  await page.locator('canvas[data-model-city="new-york"]').waitFor();
  await page.waitForTimeout(1100);
  await capture(page, 'phone-city');
  await link.tap();
  await page.waitForURL(base + '/cities/new-york', { waitUntil: 'commit' });
  await page.locator('#city-hub-title').waitFor();
  await page.goBack({ waitUntil: 'commit' });
  await link.waitFor();
  assert.deepEqual(await pose(page), explored);
  assert.deepEqual(errors, []);
  console.log('Touch pinch, marker flight, guide navigation and Back passed.');
  await page.close();
}
try {
  if (process.env.FLOW_EARTH_ONLY !== 'manual') await touch();
  if (process.env.FLOW_EARTH_ONLY !== 'touch') await manual();
} finally { await browser.close(); }
