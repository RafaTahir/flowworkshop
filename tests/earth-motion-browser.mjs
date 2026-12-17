// Count real pose changes accompanied by WebGL draw calls. An idle animation
// callback alone cannot pass. Exercise the normal pointer capture path first,
// then feed it a steady drag without CDP command latency between samples.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL || undefined });
const strict = process.env.FLOW_ENFORCE_TIMING === '1';
const narrow = process.env.FLOW_PERF_TOUCH === '1';

try {
  const page = await browser.newPage({
    viewport: narrow ? { width: 375, height: 690 } : { width: 1366, height: 650 },
    ...(narrow && { isMobile: true, hasTouch: true, deviceScaleFactor: 3 }),
    reducedMotion: 'no-preference', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 60000));
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    let drawn = false, id;
    addEventListener('pointerdown', e => { id = e.pointerId; }, true);
    const gl = WebGL2RenderingContext.prototype;
    for (const method of ['drawArrays', 'drawElements']) {
      const draw = gl[method];
      gl[method] = function(...args) { drawn = true; return draw.apply(this, args); };
    }
    window.pan = async () => {
      const host = document.querySelector('.earth-canvas');
      const canvas = host.querySelector('canvas');
      const start = performance.now();
      const reach = innerWidth < 600 ? 57 : 125;
      const poses = new Set(), times = [];
      const observer = new MutationObserver(() => {
        if (!drawn) return;
        drawn = false;
        times.push(performance.now());
        poses.add(host.dataset.lat + '/' + host.dataset.lng);
      });
      observer.observe(host, { attributes: true, attributeFilter: ['data-lat', 'data-lng'] });
      const movement = setInterval(() => {
        const phase = (performance.now() - start) * .004;
        canvas.dispatchEvent(new PointerEvent('pointermove', {
          pointerId: id, buttons: 1, bubbles: true, pointerType: 'mouse',
          clientX: innerWidth / 2 + reach * Math.sin(phase),
          clientY: innerHeight / 2 + reach * .24 * Math.sin(phase * 1.5),
        }));
      }, 8);
      await new Promise(resolve => setTimeout(resolve, 3600));
      clearInterval(movement);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      observer.disconnect();
      const gaps = times.slice(1).map((t, i) => t - times[i]).sort((a, b) => a - b);
      const round = n => Math.round(n * 10) / 10;
      return {
        poses: poses.size,
        fps: round(1000 * gaps.length / (times.at(-1) - times[0])),
        p95: round(gaps[Math.ceil(.95 * gaps.length) - 1]),
        max: round(gaps.at(-1)),
      };
    };
  });
  await page.goto(origin, { waitUntil: 'commit' });
  await page.locator('.earth-canvas[data-textured]').waitFor();
  const { width, height } = page.viewportSize();
  async function drag(label) {
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.down();
    const result = await page.evaluate(() => window.pan());
    await page.mouse.up();
    console.log(narrow ? 'narrow' : 'wide', label, result);
    assert.ok(result.poses > 5, label + ' rendered poses');
    if (strict) {
      assert.ok(result.fps >= 30 && result.poses > 95, label + ' sustained movement');
      assert.ok(result.max < 150 && result.p95 < 40, label + ' frame times');
    }
  }
  await drag('first spin');
  const button = name => page.getByRole('button', { name, exact: true });
  await button('Choose a 3D destination').click();
  await button('New York boroughs').click();
  await button('Fly to Lower Manhattan').click();
  await page.waitForSelector('.earth-canvas[data-range="4100"] canvas[data-model-city="new-york"]');
  await drag('waterfront');
  await page.locator('.earth-closeup').click();
  await page.waitForFunction(() => +document.querySelector('.earth-canvas').dataset.range < 1300);
  await drag('tower');
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
