import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const screenshotDirectory = process.env.FLOW_GLOBE_SCREENSHOTS;
if (screenshotDirectory) await mkdir(screenshotDirectory, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
  args: ['--enable-unsafe-swiftshader'],
});
const paint = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

function inspect(page) {
  return page.locator('#gl-world').evaluate(scene => {
    const bounds = scene.getBoundingClientRect();
    const visible = element => element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible';
    const rect = element => {
      const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
      return { left, right, top, bottom, x: left + width / 2, y: top + height / 2 };
    };
    const dots = [];
    const labels = [];
    for (const pin of [...scene.querySelectorAll('a.globe-pin')].filter(visible)) {
      const id = pin.dataset.city;
      const dot = rect(pin.querySelector('.globe-pin-dot'));
      dots.push({ id, ...dot, hit: document.elementFromPoint(dot.x, dot.y)?.closest('a.globe-pin')?.dataset.city });
      const label = pin.querySelector('.globe-pin-label');
      if (visible(label)) labels.push({ id, ...rect(label), background: getComputedStyle(label).backgroundColor });
    }
    return { dots, labels, bounds: rect(scene), viewportHeight: innerHeight };
  });
}

function assertClear(scene, where) {
  const { labels, dots, bounds, viewportHeight } = scene;
  assert.ok(labels.length > 0, `${where}: visible city labels`);
  for (const [index, label] of labels.entries()) {
    assert.equal(label.background, 'rgba(0, 0, 0, 0)', where);
    assert.ok(label.left >= bounds.left && label.right <= bounds.right && label.top >= bounds.top && label.bottom <= bounds.bottom, `${where}: ${label.id} inside scene`);
    for (const other of labels.slice(index + 1)) {
      assert.ok(label.right <= other.left || label.left >= other.right || label.bottom <= other.top || label.top >= other.bottom, `${where}: ${label.id} and ${other.id} overlap`);
    }
  }
  for (const dot of dots.filter(({ y }) => y >= 0 && y < viewportHeight)) assert.equal(dot.hit, dot.id, `${where}: ${dot.id} owns its dot`);
}

async function checkMobileWorld(page) {
  for (const [width, height] of [[320, 844], [844, 390], [820, 1180], [320, 844]]) {
    const where = `mobile-webgl world ${width}x${height}`;
    if (page.viewportSize().width !== width) await page.setViewportSize({ width, height });
    // ResizeObserver updates the renderer before the next frame places the labels.
    await page.waitForFunction(() => {
      const host = document.querySelector('.globe-canvas');
      const canvas = host?.querySelector('canvas');
      return canvas?.clientWidth && canvas.clientHeight && Math.abs(host.clientWidth - canvas.clientWidth) <= 1
        && Math.abs(host.clientHeight - canvas.clientHeight) <= 1 && host.querySelector('a[data-show-label]');
    });
    await paint(page);
    const { globe, intro, controls, scrollWidth } = await page.evaluate(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect().toJSON();
      const controls = ['.gl-tools', '#gl-cities > summary'].map(selector => ({
        ...box(selector), visible: getComputedStyle(document.querySelector(selector)).visibility === 'visible',
      }));
      return { globe: box('.globe-canvas'), intro: box('.gl-intro'), controls, scrollWidth: document.documentElement.scrollWidth };
    });
    if (width === 320) assert.ok(globe.height <= globe.width * 1.23 + 1, `${where}: globe aspect ratio`);
    assert.ok(scrollWidth <= width + 1, `${where}: no horizontal overflow`);
    assert.ok(controls.every(box => box.visible && box.width && box.height && box.left >= -1 && box.top >= -1
      && box.right <= width + 1 && box.bottom <= height + 1), `${where}: tools and city directory on screen`);
    assert.ok(intro.bottom <= globe.top + 1 || globe.bottom <= intro.top + 1
      || intro.right <= globe.left + 1 || globe.right <= intro.left + 1, `${where}: intro clear of globe`);
    assertClear(await inspect(page), where);
  }
}

async function checkRegionRotation(page, mobile) {
  const browse = page.locator('#gl-cities > summary');
  const region = name => page.getByRole('group', { name: 'Show on globe' }).getByRole('button', { name, exact: true });
  const world = page.locator('#gl-world');
  const jump = async () => {
    await browse.click();
    await region('Middle East').click();
    await world.locator('a[data-city="dubai"][data-show-label]').waitFor();
    await world.locator('a[data-city="new-york"]').waitFor({ state: 'hidden' });
  };
  await jump();
  await world.press('+');
  const canvas = world.locator('canvas:visible').first();
  const { x, y, width, height } = await canvas.boundingBox();
  const start = { x: Math.round(x + width * .30), y: Math.round(y + height * .62) };
  if (mobile) await page.touchscreen.tap(start.x, start.y);
  else await page.mouse.click(start.x, start.y);
  await browse.click();
  assert.equal(await region('Middle East').getAttribute('aria-pressed'), 'true', 'Zoom and taps keep the regional filter');
  await browse.click();
  for (let turn = 0; turn < 5; turn++) {
    if (mobile) await page.getByRole('button', { name: 'Rotate west' }).tap();
    else await world.press('ArrowLeft');
  }
  // Five 25-degree turns from 48° E should leave the camera near New York, not the home view.
  await page.waitForFunction(() => {
    const bounds = document.querySelector('#gl-world').getBoundingClientRect();
    const pin = document.querySelector('#gl-world a[data-city="new-york"]:not([data-outside])')?.getBoundingClientRect();
    return pin?.width && Math.abs(pin.x + pin.width / 2 - bounds.x - bounds.width / 2) < bounds.width * .1;
  });
  await world.locator('a[data-city="toronto"]:not([data-outside])').waitFor();
  await jump();
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 34, start.y, { steps: 4 });
  await page.mouse.up();
  await browse.click();
  assert.equal(await region('World').getAttribute('aria-pressed'), 'true', 'Dragging releases the regional filter');
}

const requested = process.env.FLOW_GLOBE_TEST_MODES ?? 'mobile-canvas,desktop-webgl,mobile-webgl';
try {
  for (const mode of requested.split(',')) {
    const mobile = mode.startsWith('mobile');
    const compatibility = mode.endsWith('canvas');
    const context = await browser.newContext({
      viewport: { width: mobile ? 320 : 1280, height: 844 }, isMobile: mobile, hasTouch: mobile,
      reducedMotion: 'reduce', serviceWorkers: 'block',
    });
    try {
      if (compatibility) await context.addInitScript(() => {
        const decode = window.createImageBitmap.bind(window);
        window.createImageBitmap = async (...args) => {
          const image = await decode(...args);
          if (args[0] instanceof Blob) window.decodedTextureSize = [image.width, image.height];
          return image;
        };
        const native = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type.includes('webgl') ? null : native.call(this, type, ...args);
        };
      });
      const page = await context.newPage();
      page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 20_000));
      // Country outlines are supplementary. City links must work while they load or if they fail.
      let releaseBorders;
      if (!compatibility) {
        // Keep these browser assertions for the original globe.gl renderer.
        // A failed Cesium load must retain the same fallback, including labels.
        await page.route('**/earth/cesium/index.js*', route => route.abort('failed'));
        const holdBorders = new Promise(resolve => { releaseBorders = resolve; });
        await page.route('**/globe/countries.json', async route => {
          if (mobile) return route.abort('failed');
          await holdBorders;
          return route.continue();
        }, { times: 1 });
      }
      await page.goto(base, { waitUntil: 'commit' });
      const globe = page.locator(compatibility ? '.canvas-globe' : '.globe-canvas');
      await globe.locator('a.globe-pin[data-show-label]').first().waitFor();
      if (compatibility) {
        await page.waitForFunction(() => window.decodedTextureSize);
        assert.deepEqual(await page.evaluate(() => window.decodedTextureSize), [2048, 1024]);
      } else if (!mobile) {
        const response = page.waitForResponse('**/globe/countries.json');
        releaseBorders();
        assert.equal((await response).ok(), true);
      }
      const world = await inspect(page);
      assertClear(world, `${mode} world`);
      if (mode === 'mobile-webgl') await checkMobileWorld(page);
      if (screenshotDirectory) await page.screenshot({ path: join(screenshotDirectory, `${mode}-world.png`) });

      const browse = page.locator('#gl-cities > summary');
      await browse.click();
      const directoryLinks = page.getByRole('navigation', { name: 'City guides' }).getByRole('link');
      await directoryLinks.first().waitFor();
      assert.equal(await directoryLinks.count(), releasedCities.length);
      const asiaRegion = page.getByRole('group', { name: 'Show on globe' }).getByRole('button', { name: 'Asia', exact: true });
      if (mobile) await asiaRegion.tap();
      else await asiaRegion.press('Enter');
      await page.waitForFunction(() => !document.querySelector('#gl-cities').open && document.activeElement?.id === 'gl-world');
      await globe.locator('a[data-city="singapore"]').waitFor();
      await paint(page);
      const asia = await inspect(page);
      assert.ok(asia.bounds.top >= 0 && asia.bounds.bottom <= asia.viewportHeight, `${mode}: showing a region reveals the full globe`);
      assertClear(asia, `${mode} Asia`);
      assert.ok(asia.dots.every(dot => releasedCities.find(city => city.id === dot.id)?.region === 'Asia'));
      const hidden = asia.dots.find(dot => !asia.labels.some(label => label.id === dot.id));
      if (hidden) {
        const marker = globe.locator(`a[data-city="${hidden.id}"]`);
        if (!mobile) {
          await marker.locator('.globe-pin-dot').hover();
          await marker.locator('.globe-pin-label').waitFor();
          await page.mouse.move(1, 1);
        }
        await page.locator('#gl-world').focus();
        for (let index = 0; index < asia.dots.length; index++) {
          await page.keyboard.press('Tab');
          if (await marker.evaluate(element => element === document.activeElement)) break;
        }
        assert.equal(await marker.evaluate(element => element === document.activeElement), true);
        await marker.locator('.globe-pin-label').waitFor();
        assertClear(await inspect(page), `${mode} priority on focus`);
        await marker.press('Enter');
        await page.waitForURL(base + cityHubPath(hidden.id));
        await page.goBack();
        await page.waitForFunction(id => document.activeElement?.matches(`.globe-pin[data-city="${id}"]`), hidden.id);
      }

      const zoom = page.getByRole('button', { name: 'Zoom in', exact: true });
      await zoom.click();
      await page.waitForFunction(previous => {
        const dot = document.querySelector('a[data-city="singapore"] .globe-pin-dot')?.getBoundingClientRect();
        return dot && (Math.abs(dot.x + dot.width / 2 - previous.x) > 2 || Math.abs(dot.y + dot.height / 2 - previous.y) > 2);
      }, asia.dots.find(dot => dot.id === 'singapore'));
      await paint(page);
      const zoomed = await inspect(page);
      assertClear(zoomed, `${mode} after zoom`);
      if (screenshotDirectory) await page.screenshot({ path: join(screenshotDirectory, `${mode}-zoomed.png`) });

      const destination = zoomed.dots.find(dot => !zoomed.labels.some(label => label.id === dot.id)) ?? zoomed.dots[0];
      const dot = globe.locator(`a[data-city="${destination.id}"] .globe-pin-dot`);
      if (mobile) await dot.tap();
      else await dot.click();
      await page.waitForURL(base + cityHubPath(destination.id));
      await page.goBack();
      await page.waitForFunction(id => document.activeElement?.matches(`.globe-pin[data-city="${id}"]`), destination.id);
      await page.setViewportSize({ width: mobile ? 390 : 1000, height: 844 });
      await page.evaluate(() => window.scrollTo(0, 0));
      await paint(page);
      assertClear(await inspect(page), `${mode} resized`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await checkRegionRotation(page, mobile);
      console.log(`${mode}: world ${world.labels.length}/${world.dots.length} labels; Asia ${asia.labels.length}/${asia.dots.length}; zoomed ${zoomed.labels.length}/${zoomed.dots.length}; hit targets and Back passed.`);
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
