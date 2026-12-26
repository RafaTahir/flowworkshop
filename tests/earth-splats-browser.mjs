// Run against a built Flow site. FLOW_EARTH_STOPS=all or e.g. new-york,tokyo
// adds more city centres to the London desktop and touch journeys.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';
import { destinationView, minRange } from '../src/lib/earthView.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const shots = process.env.FLOW_EARTH_SHOTS;
const extra = process.env.FLOW_EARTH_STOPS?.trim();
const ids = extra === 'all' ? releasedCities.map(city => city.id) : extra?.split(',').map(s => s.trim()) ?? [];
const stops = [...new Set(['london', ...ids])].map(id => {
  const city = releasedCities.find(item => item.id === id);
  assert.ok(city, 'Unknown FLOW_EARTH_STOPS city ' + id);
  return city;
});

const browser = await chromium.launch({
  channel: process.env.FLOW_BROWSER_CHANNEL || undefined,
  args: ['--enable-unsafe-swiftshader'],
});

async function visit(mobile) {
  const device = mobile ? 'phone' : 'desktop';
  const page = await browser.newPage({
    viewport: mobile ? { width: 375, height: 812 } : { width: 1080, height: 760 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 90000));
  const errors = [], requests = [], loaded = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    const url = new URL(request.url());
    if (!url.pathname.startsWith('/earth/scans/')) return;
    if (url.origin !== origin) errors.push('Unexpected scan host ' + url.origin);
    requests.push(url.pathname);
  });
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (path.startsWith('/earth/scans/') && response.ok()) loaded.push(path);
  });
  let offline = mobile;
  if (mobile) await page.route('**/earth/scans/**', route => offline
    ? route.fulfill({ status: 503, body: 'Temporarily unavailable' }) : route.continue());

  const host = page.locator('.earth-canvas');
  const overlay = host.locator('canvas.earth-splats');
  const picker = page.locator('.earth-picker');
  const button = name => page.getByRole('button', { name, exact: true });
  const press = control => mobile ? control.tap() : control.click();
  const plus = button('Zoom in'), minus = button('Zoom out');
  const frame = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const pose = () => host.evaluate(el => ({
    range: Number(el.dataset.range), depth: Number(el.dataset.splatDepth), state: el.dataset.splatState,
  }));

  async function zoomFurther() {
    const { x, y, width, height } = await host.boundingBox();
    const cx = Math.round(x + width / 2), cy = Math.round(y + height / 2);
    if (!mobile) {
      await page.mouse.move(cx, cy);
      await page.mouse.wheel(0, -85);
      return;
    }
    const session = await page.context().newCDPSession(page);
    const pinch = (type, d) => session.send('Input.dispatchTouchEvent', {
      type, touchPoints: d ? [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }] : [],
    });
    try {
      await pinch('touchStart', 46);
      await pinch('touchMove', 56);
      await pinch('touchMove', 68);
      await pinch('touchEnd', 0);
    } finally { await session.detach(); }
  }

  try {
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await host.locator('a[data-show-label]').first().waitFor();
    const globe = await host.locator('canvas:not(.earth-splats)').first().elementHandle();
    assert.deepEqual(requests, [], 'Starting the globe should not fetch a scan');
    for (const control of [plus, minus]) {
      const box = await control.boundingBox();
      assert.ok(box && box.width >= 44 && box.height >= 44, 'Expected a 44 px zoom target');
    }

    for (const { id, name } of stops) {
      const before = requests.length, completed = loaded.length;
      const expected = id === 'london' ? 'tower-bridge' : id === 'new-york' ? 'lower-manhattan' : id;
      const floor = minRange(destinationView(id));
      const change = page.locator('.earth-card .earth-district');
      await press(await change.isVisible() ? change : button('Choose a 3D destination'));
      await press(button('All 24 cities'));
      await press(picker.getByRole('button', { name: 'Fly to ' + name, exact: true }));
      await picker.waitFor({ state: 'hidden' });
      await host.locator('canvas[data-model-city="' + id + '"]').waitFor();
      assert.equal(await page.evaluate(() => document.activeElement.id), 'gl-world');
      assert.equal(requests.length, before, 'Flying to ' + name + ' downloaded a scan');

      // The destination only frames the city. Ordinary zoom is the sole input
      // from here until we return to the same globe and click the guide.
      for (let step = 0; step < 16; step++) {
        const { state, range } = await pose();
        if (range > floor * 1.01 + 1) {
          assert.equal(requests.length, before, name + ' fetched its scan above the zoom floor');
        }
        if (['loading', 'ready', 'error'].includes(state) || requests.length > before) break;
        await press(plus);
        await frame();
      }
      if (offline) {
        await page.locator('.earth-canvas[data-splat-state="error"]').waitFor();
        assert.ok(requests.length > before && loaded.length === completed);
        assert.ok(await globe.isVisible(), 'An unavailable scan must leave the globe visible');
        offline = false;
        await press(plus);
      }
      await page.locator('.earth-canvas[data-splat="' + expected + '"][data-splat-state="ready"]').waitFor();
      await overlay.waitFor();
      assert.ok(loaded.length > completed, name + ' needs a successful scan response');
      assert.equal(await page.locator('dialog[open]').count(), 0);
      assert.equal(page.url(), origin + '/');
      const initial = await pose();
      assert.ok(Number.isFinite(initial.depth) && initial.range <= floor * 1.01 + 1, JSON.stringify(initial));
      if (id === 'london') {
        await zoomFurther();
        await page.waitForFunction(depth => Number(document.querySelector('.earth-canvas').dataset.splatDepth) > depth, initial.depth);
        assert.equal((await pose()).state, 'ready');
      }
      if (shots) await page.screenshot({ path: join(shots, 'flow-splat-' + id + '-' + device + '.png') });

      // Reverse using the existing globe control. An extra step must once
      // again change the Cesium range, even after the failed phone request.
      for (let step = 0; step < 16 && (await pose()).range <= floor * 1.01 + 1; step++) {
        await press(minus);
        await frame();
      }
      const exited = await pose();
      assert.ok(exited.range > floor * 1.01 + 1, 'Could not leave ' + name + ' by zooming out');
      await overlay.waitFor({ state: 'hidden' });
      assert.ok(await globe.evaluate(el => el.isConnected && el === document.querySelector('.earth-canvas canvas:not(.earth-splats)')));
      await press(minus);
      await frame();
      assert.ok((await pose()).range > exited.range, 'Globe zoom remained blocked after leaving ' + name);
      if (id === 'london') {
        // Cross the boundary a second time without a button or landmark
        // click, then immediately reverse with the keyboard.
        for (let i = 0; i < 9 && !(await pose()).state; i++) {
          await zoomFurther();
          await frame();
        }
        await page.locator('.earth-canvas[data-splat="tower-bridge"][data-splat-state="ready"]').waitFor();
        await page.locator('#gl-world').focus();
        await page.keyboard.press('Escape');
        await overlay.waitFor({ state: 'detached' });
        assert.equal(await host.getAttribute('data-splat'), null);
        assert.ok(await globe.evaluate(el => el.isConnected));
      }
      assert.deepEqual(errors, []);
      console.log(device, id, 'inline zoom, scan load, exit and globe controls passed');
    }

    const guide = page.locator('.earth-card a[data-city]');
    const path = cityHubPath(stops.at(-1).id);
    assert.equal(await guide.getAttribute('href'), path);
    await press(guide);
    await page.waitForURL(origin + path, { waitUntil: 'commit' });
    await page.locator('#city-hub-title').waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

try {
  if (process.env.FLOW_DEVICE !== 'mobile') await visit(false);
  if (process.env.FLOW_DEVICE !== 'desktop') await visit(true);
} finally { await browser.close(); }
