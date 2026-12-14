/** Exercise the Canvas fallback through a redundant resize and two failed texture requests. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { cityHubPath } from '../src/data/cityReleases.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });

try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true,
    reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 45_000);
  await page.bringToFront();
  await page.addInitScript(() => {
    const actual = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes('webgl') ? null : actual.call(this, type, ...args);
    };
    // Replay the browser's actual entries to both the label and canvas observers.
    const callbacks = new Map();
    window.ResizeObserver = class extends ResizeObserver {
      constructor(callback) {
        super((entries, observer) => {
          const entry = entries.find(item => item.target.matches('.canvas-globe'));
          if (entry) callbacks.set(observer, { entry, callback });
          callback.call(observer, entries, observer);
        });
      }
      disconnect() { callbacks.delete(this); super.disconnect(); }
    };
    window.repeatGlobeResize = () => {
      const host = document.querySelector('.canvas-globe');
      let count = 0;
      for (const [observer, { entry, callback }] of callbacks) {
        if (entry.target !== host) continue;
        callback.call(observer, [entry], observer);
        count++;
      }
      return count;
    };
    window.centerPixel = () => {
      const canvas = document.querySelector('.canvas-globe > canvas');
      return [...canvas.getContext('2d').getImageData(canvas.width >> 1, canvas.height >> 1, 1, 1).data];
    };
    window.activePins = () => {
      const host = document.querySelector('.canvas-globe');
      const bounds = host.getBoundingClientRect();
      return [...host.querySelectorAll('a.globe-pin[data-city]')].flatMap(pin => {
        const dot = pin.querySelector('.globe-pin-dot').getBoundingClientRect();
        const x = dot.x + dot.width / 2, y = dot.y + dot.height / 2;
        if (!dot.width || document.elementFromPoint(x, y)?.closest('a.globe-pin') !== pin) return [];
        return [{ id: pin.dataset.city, x: x - bounds.left, y: y - bounds.top, labelled: pin.hasAttribute('data-show-label') }];
      });
    };
  });
  const button = name => page.getByRole('button', { name, exact: true });
  const failed = prefix => page.waitForEvent('requestfailed', {
    predicate: request => new URL(request.url()).pathname.startsWith('/globe/' + prefix),
  });
  const day = '**/globe/nasa-blue*';
  const night = '**/globe/nasa-black*';
  const abort = route => route.abort('failed');
  await page.route('**/globe/countries.json*', abort);
  await page.route(day, abort, { times: 1 });
  await page.route(night, abort, { times: 1 });
  await Promise.all([failed('countries.json'), failed('nasa-blue'), page.goto(origin, { waitUntil: 'commit' })]);
  await page.locator('.canvas-globe a.globe-pin[data-show-label]').first().waitFor();
  assert.equal(await page.evaluate(() => window.centerPixel()[3]), 255, 'The first fallback frame should be opaque');
  await button('Retry Earth imagery').waitFor();
  const resize = await page.evaluate(async () => {
    const observers = window.repeatGlobeResize();
    const immediate = window.centerPixel()[3];
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return { observers, immediate, after: window.centerPixel()[3], pins: window.activePins() };
  });
  assert.ok(resize.observers > 0, 'A real globe resize callback must run');
  assert.equal(resize.immediate, 255, 'An unchanged resize must not clear the canvas even for one frame');
  assert.equal(resize.after, 255);
  assert.ok(resize.pins.some(pin => pin.labelled), 'Labelled pins must still be tappable without imagery');

  async function retry(name, image) {
    const control = button(name);
    await control.waitFor();
    const before = await page.evaluate(() => window.centerPixel());
    assert.equal(before[3], 255);
    const [response] = await Promise.all([page.waitForResponse(image), control.tap()]);
    assert.ok(response.ok(), name);
    await response.finished();
    await control.waitFor({ state: 'hidden' });
    await page.waitForFunction(old => {
      const pixel = window.centerPixel();
      return pixel[3] === 255 && pixel.some((value, index) => value !== old[index]);
    }, before);
  }
  await retry('Retry Earth imagery', day);
  const initial = await page.evaluate(() => window.activePins());
  await button('Zoom in').tap();
  await page.waitForFunction(before => window.activePins().some(pin => before.some(old =>
    old.id === pin.id && Math.hypot(old.x - pin.x, old.y - pin.y) > 2)), initial);
  const zoomed = await page.evaluate(() => window.activePins());
  await Promise.all([failed('nasa-black'), button('Night lights').tap()]);
  await retry('Retry night lights', night);
  assert.equal(await button('Night lights').getAttribute('aria-pressed'), 'true');
  const restored = await page.evaluate(() => window.activePins());
  assert.ok(restored.filter(pin => zoomed.some(old => old.id === pin.id &&
    Math.hypot(old.x - pin.x, old.y - pin.y) < 1)).length >= 2, 'Retry should preserve the zoomed view');
  const choice = restored.find(pin => pin.labelled);
  assert.ok(choice);
  await page.locator('.canvas-globe a[data-city="' + choice.id + '"] .globe-pin-dot').tap();
  await page.waitForURL(origin + cityHubPath(choice.id));
  await page.locator('#city-hub-title').waitFor();
  console.log('Canvas stayed opaque on first paint and redundant resize. Day and night retries, zoom and city navigation passed.');
} finally { await browser.close(); }
