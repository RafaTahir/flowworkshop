import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const shots = process.env.FLOW_EARTH_SHOTS;
const browser = await chromium.launch({
  channel: process.env.FLOW_BROWSER_CHANNEL || undefined, args: ['--enable-unsafe-swiftshader'],
});

// Read the middle of the composited frame, away from the controls. WebGL
// may have cleared its drawing buffer by the time the browser takes a sample.
async function sample(canvas, name) {
  const png = await canvas.screenshot({ path: shots ? join(shots, 'flow-paris-' + name + '.png') : undefined });
  return canvas.evaluate(async (_, base64) => {
    const data = Uint8Array.from(atob(base64), b => b.charCodeAt(0));
    const image = await createImageBitmap(new Blob([data], { type: 'image/png' }));
    const ctx = new OffscreenCanvas(40, 30).getContext('2d');
    ctx.drawImage(image, image.width * .25, image.height * .35, image.width * .5, image.height * .3, 0, 0, 40, 30);
    image.close();
    return Array.from(ctx.getImageData(0, 0, 40, 30).data).filter((_, i) => i % 4 === 1);
  }, png.toString('base64'));
}

async function visit(mobile) {
  const device = mobile ? 'phone' : 'desktop';
  const page = await browser.newPage({
    viewport: mobile ? { width: 375, height: 812 } : { width: 1080, height: 760 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 90000));
  const errors = [], assets = [];
  const prefix = '/earth/scans/saint-jacques/';
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    const url = new URL(request.url());
    if (!url.pathname.startsWith(prefix)) return;
    if (url.origin !== origin) errors.push('Unexpected asset host ' + url.origin);
    assets.push(url.pathname.slice(prefix.length));
  });
  const host = page.locator('.earth-canvas');
  const info = page.locator('.splat-info');
  const tower = page.locator('.earth-canvas[data-splat="saint-jacques"][data-splat-state="ready"] canvas.earth-splats');
  const frame = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const press = (name, root = page) => {
    const target = root.getByRole('button', { name, exact: true });
    return mobile ? target.tap() : target.click();
  };

  // A horizontal drag orbits the tower. Wheel / two-finger spread crosses
  // the globe's close-up boundary without using the picker a second time.
  async function gesture(drag) {
    const { x, y, width, height } = await host.boundingBox();
    const cx = Math.round(x + width / 2), cy = Math.round(y + height / 2);
    if (!mobile) {
      await page.mouse.move(cx, cy);
      if (!drag) return page.mouse.wheel(0, -220);
      await page.mouse.down();
      await page.mouse.move(cx - 150, cy, { steps: 5 });
      return page.mouse.up();
    }
    const session = await page.context().newCDPSession(page);
    const touch = (type, offsets) => session.send('Input.dispatchTouchEvent', {
      type, touchPoints: offsets.map((dx, i) => ({ x: cx + dx, y: cy, id: i + 1 })),
    });
    try {
      await touch('touchStart', drag ? [0] : [-38, 38]);
      for (const step of [1, 2, 3]) {
        const d = 38 + step * 15;
        await touch('touchMove', drag ? [-35 * step] : [-d, d]);
      }
      await touch('touchEnd', []);
    } finally { await session.detach(); }
  }

  try {
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await host.locator('a[data-show-label]').first().waitFor();
    const globe = await host.locator('canvas:not(.earth-splats)').first().elementHandle();
    await press('Choose a 3D destination');
    await press('All 24 cities');
    await press('Fly to Paris', page.locator('.earth-picker'));
    await host.locator('canvas[data-model-city="paris"]').waitFor();
    await press('Explore 3 landmark views', page.locator('.earth-card'));
    const picker = page.locator('dialog.earth-views');
    await picker.waitFor();
    await frame();
    assert.deepEqual(assets, [], 'Opening the Paris list fetched the tower');
    await press('Explore Saint-Jacques Tower', picker);
    await tower.waitFor();
    assert.equal(page.url(), origin + '/');
    assert.equal(await host.locator('canvas.earth-splats').count(), 1);
    const tier = assets.filter(path => path.endsWith('.bin'));
    assert.equal(tier.length, 1, 'Expected exactly one geometry tier');
    assert.match(tier[0], mobile ? /^mobile-v1\.bin$/ : /^(detail|mobile)-v1\.bin$/);
    assert.equal(assets.filter(path => path === 'tower-v1.webp').length, 1);
    const pixels = await tower.evaluate(el => el.width * el.height);
    assert.ok(pixels > 0 && pixels <= (mobile ? 382000 : 1253000));
    if (shots) await page.screenshot({ path: join(shots, 'flow-paris-' + device + '-arrival.png') });

    const text = await info.innerText();
    for (const label of [/Saint-Jacques Tower/i, /percapto/i, /photogrammetry/i, /published/i, /Apr(?:il|\.)?\s+2019/i])
      assert.match(text, label);
    assert.equal(await info.locator('a[data-city]').getAttribute('href'), '/cities/paris');
    const link = info.locator('a[href$="/earth/credits.html#saint-jacques"]');
    await link.waitFor();
    const source = await link.evaluate(el => el.href);
    assert.equal(source, origin + '/earth/credits.html#saint-jacques');
    const response = await page.request.get(source);
    assert.ok(response.ok());
    const credit = await page.evaluate(html => {
      const el = new DOMParser().parseFromString(html, 'text/html').getElementById('saint-jacques');
      return el?.closest('section')?.outerHTML ?? el?.outerHTML ?? '';
    }, await response.text());
    await response.dispose();
    for (const label of [/638 ground-level photographs/i, /percapto/i, /zenodo\.org\/records\/10342309/, /capture date is unknown/i])
      assert.match(credit, label);

    const depth = Number(await host.getAttribute('data-splat-depth'));
    assert.ok(depth > 0);
    await press('Zoom in');
    await page.waitForFunction(d => +document.querySelector('.earth-canvas').dataset.splatDepth > d, depth);
    await frame();
    const before = await sample(tower, device);
    const angle = await tower.getAttribute('data-azimuth');
    assert.ok(angle !== null && Number.isFinite(Number(angle)));
    await gesture(true);
    await page.waitForFunction(a => {
      const now = Number(document.querySelector('canvas.earth-splats')?.dataset.azimuth);
      return Number.isFinite(now) && now !== a;
    }, Number(angle));
    await frame();
    const after = await sample(tower, device + '-turned');
    for (const pixels of [before, after]) {
      const sorted = [...pixels].sort((a, b) => a - b);
      assert.ok(sorted[1080] - sorted[120] > 10, 'The tower looks blank');
    }
    assert.ok(after.reduce((sum, v, i) => sum + Math.abs(v - before[i]), 0) / after.length > 1, 'Orbit left the image stationary');
    assert.equal(assets.length, 2, 'Zoom and orbit should not fetch another asset');

    await press('Return to globe', info);
    await tower.waitFor({ state: 'detached' });
    const range = Number(await host.getAttribute('data-range'));
    for (let i = 0; i < 8 && !(await host.getAttribute('data-splat-state')); i++) {
      await gesture(false);
      await frame();
    }
    await tower.waitFor();
    for (let i = 0; i < 10 && Number(await host.getAttribute('data-range')) <= range; i++) {
      await press('Zoom out');
      await frame();
    }
    await tower.waitFor({ state: 'detached' });
    assert.ok(Number(await host.getAttribute('data-range')) > range);
    assert.ok(await globe.evaluate(el => el.isConnected));
    const guide = page.locator('.earth-card a[data-city="paris"]');
    if (mobile) await guide.tap();
    else await guide.click();
    await page.waitForURL(origin + '/cities/paris', { waitUntil: 'commit' });
    await page.locator('#city-hub-title').waitFor();
    assert.deepEqual(errors, []);
    console.log(device, 'Saint-Jacques download, attribution, orbit, manual re-entry, zoom out and Paris guide passed');
  } finally { await page.close(); }
}

try {
  if (process.env.FLOW_DEVICE !== 'mobile') await visit(false);
  if (process.env.FLOW_DEVICE !== 'desktop') await visit(true);
} finally { await browser.close(); }
