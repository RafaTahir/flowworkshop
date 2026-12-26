// Exercise the real Shibuya asset through the same globe controls as a visitor.
// FLOW_DEVICE=mobile or desktop limits the run. FLOW_EARTH_SHOTS saves both views.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const shots = process.env.FLOW_EARTH_SHOTS;
const directory = '/earth/scans/shibuya/';
const browser = await chromium.launch({
  channel: process.env.FLOW_BROWSER_CHANNEL || undefined,
  args: ['--enable-unsafe-swiftshader'],
});

// A compositor screenshot still works when WebGL clears its drawing buffer.
// Sample only the centre, clear of the controls, backdrop and attribution.
async function picture(canvas, name) {
  const image = await canvas.screenshot({ path: shots ? join(shots, 'flow-shibuya-' + name + '.png') : undefined });
  const values = await canvas.evaluate(async (_, encoded) => {
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const png = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const small = document.createElement('canvas');
    small.width = 48;
    small.height = 24;
    const ctx = small.getContext('2d');
    ctx.drawImage(png, png.width * .25, png.height * .35, png.width * .5, png.height * .3, 0, 0, 48, 24);
    png.close();
    const pixels = ctx.getImageData(0, 0, 48, 24).data;
    const luma = [];
    for (let i = 0; i < pixels.length; i += 4)
      luma.push(Math.round(.21 * pixels[i] + .72 * pixels[i + 1] + .07 * pixels[i + 2]));
    return luma;
  }, image.toString('base64'));
  const sorted = [...values].sort((a, b) => a - b);
  assert.ok(sorted[Math.floor(values.length * .9)] - sorted[Math.floor(values.length * .1)] > 10,
    name + ' looks blank or nearly uniform');
  return values;
}

async function drag(page, canvas, mobile) {
  const { x, y, width, height } = await canvas.boundingBox();
  const cx = Math.round(x + width / 2), cy = Math.round(y + height / 2);
  const delta = Math.round(Math.min(150, width * .29));
  if (!mobile) {
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx - delta, cy, { steps: 5 });
    await page.mouse.up();
    return;
  }
  const session = await page.context().newCDPSession(page);
  const touch = (type, step) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x: cx - delta * step / 5, y: cy, id: 1 }],
  });
  try {
    await touch('touchStart', 0);
    for (let i = 1; i <= 5; i++) await touch('touchMove', i);
    await touch('touchEnd');
  } finally { await session.detach(); }
}

async function visit(mobile) {
  const device = mobile ? 'phone' : 'desktop';
  const page = await browser.newPage({
    viewport: mobile ? { width: 375, height: 812 } : { width: 1080, height: 760 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 90000));
  const errors = [], requests = [], loaded = [];
  const overview = directory + 'approach-v1.webp';
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    const url = new URL(request.url());
    if (!url.pathname.startsWith(directory)) return;
    if (url.origin !== origin) errors.push('Unexpected Shibuya host ' + url.origin);
    if (url.pathname !== overview) requests.push(url.pathname);
  });
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (response.ok() && path.startsWith(directory) && path !== overview) loaded.push(path);
  });
  let offline = mobile;
  if (mobile) await page.route('**' + directory + '**', route => offline && new URL(route.request().url()).pathname !== overview
    ? route.fulfill({ status: 503, body: 'Unavailable' }) : route.continue());

  const button = name => page.getByRole('button', { name, exact: true });
  const press = control => mobile ? control.tap() : control.click();
  const plus = button('Zoom in'), minus = button('Zoom out');
  const host = page.locator('.earth-canvas');
  const overlay = host.locator('canvas.earth-splats');
  const pose = () => host.evaluate(el => ({
    lat: el.dataset.lat, lng: el.dataset.lng, range: Number(el.dataset.range),
    depth: Number(el.dataset.splatDepth), state: el.dataset.splatState,
  }));
  const frame = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));

  async function zoomFurther() {
    const { x, y, width, height } = await host.boundingBox();
    const cx = Math.round(x + width / 2), cy = Math.round(y + height / 2) - 19;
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
    await press(button('Choose a 3D destination'));
    await press(button('All 24 cities'));
    await press(page.locator('.earth-picker').getByRole('button', { name: 'Fly to Tokyo', exact: true }));
    await host.locator('canvas[data-model-city="tokyo"]').waitFor();
    const tokyo = await pose();
    assert.deepEqual(requests, [], 'Flying to Tokyo must leave the Shibuya scan unloaded');

    await press(page.locator('.earth-card').getByRole('button', { name: 'Centre globe on Shibuya Crossing', exact: true }));
    await frame();
    const framed = await pose();
    assert.ok(tokyo.lat !== framed.lat || tokyo.lng !== framed.lng, 'Expected the camera to centre on Shibuya');
    assert.deepEqual(requests, [], 'Centring on Shibuya should only frame the globe');
    assert.ok(framed.range >= 280 && framed.range < 320, 'Shibuya must approach the crossing at local scale');
    await zoomFurther();
    if (mobile) {
      await page.locator('.earth-canvas[data-splat="shibuya"][data-splat-state="error"]').waitFor();
      assert.ok(requests.length > 0 && !loaded.length);
      assert.ok(await globe.isVisible(), 'Globe should remain visible on scan failure');
      offline = false;
      await press(plus);
    }
    await page.locator('.earth-canvas[data-splat="shibuya"][data-splat-state="ready"] canvas.earth-splats').waitFor();
    assert.ok(loaded.includes(directory + 'crossing-v1.bin'));
    const photos = loaded.filter(path => path.endsWith('.webp'));
    assert.equal(photos.length, 1, 'Only one texture tier should download');
    if (mobile) assert.equal(photos[0], directory + 'mobile-v1.webp');
    assert.equal(page.url(), origin + '/');
    assert.equal(await page.locator('dialog[open]').count(), 0);

    const info = page.locator('.splat-info');
    await info.waitFor();
    const attribution = await info.innerText();
    assert.match(attribution, /Oct(?:ober|\.)?\s+2014/i);
    assert.match(attribution, /PASCO/i);
    assert.match(attribution, /photogrammetry/i);
    const source = info.locator('a[href$="/earth/credits.html#shibuya"]');
    await source.waitFor();
    const url = await source.evaluate(link => link.href);
    assert.equal(url, origin + '/earth/credits.html#shibuya');
    const credits = await page.request.get(url);
    assert.ok(credits.ok());
    assert.match(await credits.text(), /id=["']shibuya["']/);
    await credits.dispose();

    const initial = await pose();
    assert.ok(Number.isFinite(initial.depth));
    await press(plus);
    await page.waitForFunction(depth => Number(document.querySelector('.earth-canvas').dataset.splatDepth) > depth, initial.depth);
    await frame();
    const before = await picture(overlay, device);
    const azimuth = await overlay.getAttribute('data-azimuth');
    assert.ok(azimuth !== null && Number.isFinite(Number(azimuth)), 'Missing Shibuya azimuth');
    await drag(page, overlay, mobile);
    await page.waitForFunction(prev => {
      const next = document.querySelector('canvas.earth-splats')?.dataset.azimuth;
      return Number.isFinite(Number(next)) && Number(next) !== Number(prev);
    }, azimuth);
    await frame();
    const after = await picture(overlay, device + '-turned');
    const difference = after.reduce((sum, value, i) => sum + Math.abs(value - before[i]), 0) / after.length;
    assert.ok(difference > 1, 'Dragging changed the angle but left the picture stationary');

    for (let step = 0; step < 16 && (await pose()).range <= initial.range; step++) {
      await press(minus);
      await frame();
    }
    await overlay.waitFor({ state: 'detached' });
    assert.ok((await pose()).range > initial.range, 'Zooming out must resume changing globe altitude');
    assert.ok(await globe.evaluate(el => el.isConnected && el === document.querySelector('.earth-canvas canvas:not(.earth-splats)')));
    await press(page.locator('.earth-card a[data-city="tokyo"]'));
    await page.waitForURL(origin + '/cities/tokyo', { waitUntil: 'commit' });
    await page.locator('#city-hub-title').waitFor();
    assert.deepEqual(errors, []);
    console.log(device, 'Shibuya on-demand zoom, attribution, drag, exit and Tokyo guide passed');
  } finally {
    await page.close();
  }
}

try {
  if (process.env.FLOW_DEVICE !== 'mobile') await visit(false);
  if (process.env.FLOW_DEVICE !== 'desktop') await visit(true);
} finally { await browser.close(); }
