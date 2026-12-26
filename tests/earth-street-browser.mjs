import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const shots = process.env.FLOW_EARTH_SHOTS;
const browser = await chromium.launch({
  channel: process.env.FLOW_BROWSER_CHANNEL || undefined,
  args: ['--enable-unsafe-swiftshader'],
});

async function assertTargets(controls) {
  const small = await controls.evaluateAll(nodes => nodes.flatMap(node => {
    const { width, height } = node.getBoundingClientRect();
    return width && height && (width < 44 || height < 44)
      ? [[node.getAttribute('aria-label') || node.textContent, width, height]] : [];
  }));
  assert.deepEqual(small, [], 'Street controls must have 44 px touch targets');
}

// Sample a compositor screenshot, since a WebGL drawing buffer can be cleared
// between frames. Ignore the edges occupied by labels, buttons and gradients.
async function checkPicture(canvas, device) {
  if (!shots) return;
  const png = await canvas.screenshot({ path: join(shots, 'flow-earth-street-' + device + '.png') });
  const contrast = await canvas.evaluate(async (_, encoded) => {
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const sample = document.createElement('canvas');
    sample.width = 40;
    sample.height = 30;
    const ctx = sample.getContext('2d');
    const { width, height } = image;
    ctx.drawImage(image, width * .2, height * .25, width * .6, height * .5, 0, 0, 40, 30);
    image.close();
    const pixels = ctx.getImageData(0, 0, 40, 30).data;
    const values = [];
    for (let i = 0; i < pixels.length; i += 4)
      values.push(.21 * pixels[i] + .72 * pixels[i + 1] + .07 * pixels[i + 2]);
    values.sort((a, b) => a - b);
    return values[1080] - values[120];
  }, png.toString('base64'));
  assert.ok(contrast > 10, 'Street view is blank or nearly uniform, contrast ' + contrast);
}

async function visit(mobile) {
  const device = mobile ? 'phone' : 'desktop';
  const page = await browser.newPage({
    viewport: mobile ? { width: 375, height: 812 } : { width: 1080, height: 760 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 90000));
  const errors = [], scans = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    const url = new URL(request.url());
    if (/^https?:$/.test(url.protocol) && url.origin !== origin) errors.push('External request ' + url.href);
    if (url.pathname.startsWith('/earth/scans/')) scans.push(url.href);
  });
  let offline = mobile;
  let loaded = false;
  page.on('response', response => {
    if (new URL(response.url()).pathname.startsWith('/earth/scans/') && response.ok()) loaded = true;
  });
  if (mobile) await page.route('**/earth/scans/**', route => offline
    ? route.fulfill({ status: 503, body: 'Offline' }) : route.continue());

  const press = control => mobile ? control.tap() : control.click();
  const button = name => page.getByRole('button', { name, exact: true });
  try {
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.locator('.earth-canvas a[data-show-label]').first().waitFor();
    await press(button('Choose a 3D destination'));
    await press(button('All 24 cities'));
    await press(page.locator('.earth-picker').getByRole('button', { name: 'Fly to London', exact: true }));
    await page.locator('.earth-canvas canvas[data-model-city="london"]').waitFor();
    const earth = await page.locator('.earth-canvas canvas').elementHandle();
    const pose = () => page.locator('.earth-canvas').evaluate(host => {
      const { lat, lng, range, bearing } = host.dataset;
      return { lat, lng, range, bearing };
    });
    const arrival = await pose();
    const walk = page.locator('.earth-card').getByRole('button', { name: 'Walk Artillery Passage', exact: true });
    await walk.waitFor();
    if (!mobile) await walk.hover();
    await assertTargets(walk);
    if (shots) await page.screenshot({ path: join(shots, 'flow-london-arrival-' + device + '.png') });
    assert.deepEqual(scans, [], 'Flying to London must not request street data');
    const dialog = page.locator('.passage');
    const ready = async () => {
      await page.locator('.passage[data-state="ready"] canvas, .passage canvas[data-state="ready"]').first().waitFor();
      assert.ok(loaded, 'Expected a successful scan response');
      await assertTargets(dialog.locator('button, input[type=range]'));
    };
    const restored = async () => {
      await dialog.waitFor({ state: 'hidden' });
      await page.waitForFunction(el => document.activeElement === el, await walk.elementHandle());
      assert.ok(await earth.evaluate(el => el === document.querySelector('.earth-canvas canvas')), 'Globe canvas was replaced');
      assert.deepEqual(await pose(), arrival);
      assert.equal(page.url(), origin + '/');
    };

    await press(walk);
    await dialog.waitFor();
    assert.equal(await page.getByRole('dialog').count(), 1);
    if (offline) {
      const retry = dialog.getByRole('button', { name: /retry/i });
      await retry.waitFor();
      assert.ok(scans.length && !loaded, 'The first phone request should fail');
      await assertTargets(retry);
      offline = false;
      await press(retry);
    }
    await ready();
    const slider = dialog.locator('input[type=range]').first();
    if (await slider.count()) {
      if (await slider.evaluate(el => el.valueAsNumber === Number(el.max))) await slider.press('Home');
      const before = await slider.inputValue();
      await slider.press('ArrowRight');
      assert.notEqual(await slider.inputValue(), before);
    }
    await checkPicture(dialog.locator('canvas').first(), device);
    await press(button('Close street view'));
    await restored();
    await press(walk);
    await ready();
    await page.keyboard.press('Escape');
    await restored();
    assert.deepEqual(errors, []);
    console.log(device, 'London street view passed, including on-demand loading, focus, touch sizes and camera preservation');
  } finally {
    await page.close();
  }
}

async function guide(unsupported) {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true,
    reducedMotion: unsupported ? 'reduce' : 'no-preference', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 90000));
  const errors = [], scans = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/earth/scans/')) scans.push(request.url());
  });
  const button = name => page.getByRole('button', { name, exact: true });
  const walk = button('Walk Artillery Passage');
  const video = page.locator('video.city-hub-video');
  try {
    if (unsupported) await page.addInitScript(() => { window.WebGL2RenderingContext = undefined; });
    await page.goto(origin + '/cities/london', { waitUntil: 'domcontentloaded' });
    await walk.waitFor();
    await assertTargets(walk);
    if (!unsupported) {
      await page.locator('video.city-hub-video.is-visible').waitFor();
      if (shots) await page.screenshot({ path: join(shots, 'flow-london-guide.png') });
    }
    assert.deepEqual(scans, []);
    // A reader may have scrolled up from a deep section without clearing its hash.
    await page.evaluate(() => history.replaceState(history.state, '', '#market-map'));
    await walk.tap();
    await page.locator('.passage[data-state="' + (unsupported ? 'unavailable' : 'ready') + '"]').waitFor();
    assert.ok(await video.evaluate(el => el.paused));
    if (unsupported) {
      assert.deepEqual(scans, []);
      await page.goBack();
    } else {
      assert.ok(scans.length === 1 && scans[0].includes('artillery-mobile'));
      const slider = page.getByRole('slider', { name: 'Walk along Artillery Passage' });
      await button('Play walk').tap();
      await page.waitForFunction(() => document.querySelector('.passage input').valueAsNumber > 0);
      await button('Pause walk').tap();
      await slider.press('End');
      await page.waitForFunction(() => document.querySelector('.passage input').valueAsNumber === 100);
      if (shots) await page.screenshot({ path: join(shots, 'flow-london-finish.png') });
      await button('Reset street view').tap();
      await page.waitForFunction(() => document.querySelector('.passage input').valueAsNumber === 0);
      await button('Close street view').tap();
      await page.waitForFunction(() => !document.querySelector('video.city-hub-video').paused);
    }
    await page.locator('.passage').waitFor({ state: 'detached' });
    await page.waitForFunction(el => document.activeElement === el, await walk.elementHandle());
    assert.equal(page.url(), origin + '/cities/london#market-map');
    assert.equal(await page.evaluate(() => window.scrollY), 0);
    if (unsupported) assert.ok(await video.evaluate(el => el.paused));
    assert.deepEqual(errors, []);
    console.log('London guide passed', unsupported ? 'WebGL fallback and Back' : 'playback, scrub, reset and return');
  } finally {
    await page.close();
  }
}

try {
  const device = process.env.FLOW_DEVICE;
  if (!device || device === 'guide') { await guide(true); await guide(false); }
  if (!device || device === 'desktop') await visit(false);
  if (!device || device === 'mobile') await visit(true);
} finally { await browser.close(); }
