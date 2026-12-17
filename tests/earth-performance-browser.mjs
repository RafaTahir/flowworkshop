// Run against a local production build with FLOW_BROWSER_CHANNEL=chrome.
// Enable FLOW_ENFORCE_TIMING=1 only on the target laptop with GPU acceleration.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { featuredBuilding } from '../src/lib/featuredBuilding.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const url = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const strict = process.env.FLOW_ENFORCE_TIMING === '1';
const touch = process.env.FLOW_PERF_TOUCH === '1';
const manual = process.env.FLOW_PERF_WHEEL === '1';
const browser = await chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL || undefined });
try {
  const page = await browser.newPage({
    viewport: touch ? { width: 375, height: 690 } : { width: 1366, height: 650 },
    reducedMotion: 'no-preference', serviceWorkers: 'block',
    ...(touch && { isMobile: true, hasTouch: true, deviceScaleFactor: 3,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/132.0 Mobile/15E148 Safari/604.1' }),
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 60000));
  const errors = [], assets = [], models = [];
  page.on('pageerror', e => errors.push(e.message));
  // A canceled request need not have a response. Count attempts too.
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.endsWith('.glb')) models.push(path);
  });
  page.on('response', r => {
    const path = new URL(r.url()).pathname;
    if (path.startsWith('/earth/') || path.startsWith('/globe/') || path.startsWith('/voice/')) {
      assets.push(path);
      if (!r.ok()) errors.push(path + ' ' + r.status());
    }
  });
  await page.addInitScript(() => {
    performance.setResourceTimingBufferSize(5000);
    const shaders = [];
    const prototype = WebGL2RenderingContext.prototype;
    const compile = prototype.shaderSource;
    prototype.shaderSource = function(shader, code) {
      const name = /integrateBrdf|computeShBasis|u_radianceTexture/.exec(code)?.[0];
      if (name) shaders.push(name);
      return compile.call(this, shader, code);
    };
    let poses = [], draws = [], receipt = 0;
    function sample() { draws.push(performance.now()); requestAnimationFrame(sample); }
    requestAnimationFrame(sample);
    for (const type of ['pointermove', 'wheel']) addEventListener(type, e => {
      if (type === 'wheel' || e.buttons === 1) receipt ||= performance.now();
    }, true);
    const observer = new MutationObserver(entries => {
      if (entries.some(e => e.target.matches('.earth-canvas'))) poses.push(performance.now());
    });
    observer.observe(document, { attributes: true, subtree: true,
      attributeFilter: ['data-range','data-lng','data-lat','data-bearing'] });
    window.benchmark = {
      shaders,
      start() { poses = []; draws = []; receipt = 0; },
      end() {
        // Exclude selector, screenshot, network and idle waits. Include stalls
        // between the first input and the frame displaying the last movement.
        // The previous flight can settle between arming a pinch and receiving
        // its first move. Only consider camera changes after that input.
        const active = receipt ? poses.filter(t => t >= receipt) : poses;
        const start = receipt || active[0];
        const stop = active.at(-1);
        const intervals = draws.slice(1).flatMap((t, i) =>
          t > start && draws[i] <= stop ? [t - draws[i]] : []).sort((a, b) => a - b);
        const round = v => Math.round(v * 10) / 10;
        return {
          updates: active.length,
          duration: Math.round(stop - start),
          response: receipt ? round(active[0] - receipt) : undefined,
          fps: round(1000 * intervals.length / intervals.reduce((sum, n) => sum + n, 0)),
          p95: round(intervals[Math.ceil(.95 * intervals.length) - 1]),
          max: round(intervals.at(-1)),
        };
      },
    };
  });
  const results = {};
  const button = name => page.getByRole('button', { name, exact: true });
  const host = page.locator('.earth-canvas[data-textured]');
  const frame = async () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const start = () => page.evaluate(() => window.benchmark.start());
  const report = async name => {
    await frame();
    const result = await page.evaluate(() => window.benchmark.end());
    console.log(name, JSON.stringify(result));
    assert.ok(result.updates > 5 && result.fps > 0, name);
    results[name] = result;
  };
  await page.goto(url, { waitUntil: 'commit' });
  await host.waitFor();
  const initial = await host.evaluate(el => {
    const canvas = el.querySelector('canvas'), gl = canvas.getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const files = performance.getEntriesByType('resource').filter(f => f.name.includes('/regional/world/0/'));
    return { renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL), quality: el.dataset.quality,
      buffer: [canvas.width, canvas.height], readyMs: Math.round(performance.now()),
      imageBytes: files.reduce((n, f) => n + f.encodedBodySize, 0) };
  });
  console.log('Cold globe', JSON.stringify(initial));
  assert.equal(assets.filter(n => n.includes('/regional/world/0/')).length, 2);
  assert.ok(initial.imageBytes > 0 && initial.imageBytes < 150000);
  assert.ok(!assets.some(path => /\.(glb|bin)$/.test(path)));
  assert.ok(!assets.some(path => path.includes('5400.jpg')));
  const cdp = touch ? await page.context().newCDPSession(page) : undefined;
  const fingers = (type, xs = []) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: xs.map((x, index) => ({ id: index + 1, x, y: 345 })),
  });
  const pinch = async (begin, end) => {
    const points = r => [187 - r, 187 + r];
    await fingers('touchStart', points(begin));
    for (let i = 1; i <= 28; i++) await fingers('touchMove', points(begin + (end - begin) * i / 28));
    await fingers('touchEnd');
  };
  await start();
  if (touch) {
    await fingers('touchStart', [82]);
    for (let x = 86; x <= 290; x += 4) await fingers('touchMove', [x]);
    await fingers('touchEnd');
  } else {
    await page.mouse.move(683, 325);
    await page.mouse.down();
    await page.mouse.move(959, 325, { steps: 60 });
    await page.mouse.up();
  }
  await report('spin');
  if (manual) {
    await button('Reset globe').click();
    await page.waitForFunction(() => +document.querySelector('.earth-canvas')?.dataset.lng === -32);
    // Put the cursor on the pin only once. Whole-pixel wheel coordinates
    // used to land in New Jersey unless the user kept chasing the marker.
    const dot = await page.locator('a[data-city="new-york"] .globe-pin-dot').boundingBox();
    await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2);
    await start();
    for (let i = 0; i < 63; ++i) await page.mouse.wheel(0, -48);
    await page.waitForTimeout(520);
    await report('wheel');
    const pose = await host.evaluate(el => ({ lat: +el.dataset.lat, lng: +el.dataset.lng, range: +el.dataset.range }));
    console.log('Manual landing', pose);
    assert.ok(Math.abs(pose.lat - 40.7128) < .006 && Math.abs(pose.lng + 74.006) < .006);
    await page.waitForSelector('canvas[data-model-city="new-york"]');
    assert.ok(await host.evaluate(el => +el.dataset.range < 850));
    assert.equal(await page.locator('.earth-card').count(), 0);
    await button('Reset globe').click();
    await page.waitForSelector('.earth-canvas[data-range="16800000"]');
  }
  await button('Choose a 3D destination').click();
  await button('New York boroughs').click();
  const startOfFlight = models.length;
  await start();
  await button('Fly to Lower Manhattan').click();
  await page.waitForFunction(() => Number(document.querySelector('.earth-canvas')?.dataset.range) === 4100);
  await report('descent');
  await page.waitForSelector('canvas[data-model-city="new-york"]');
  const lowRise = path => path.includes('/district-');
  if (initial.quality === 'efficient') {
    assert.ok(!models.slice(startOfFlight).some(lowRise), 'Arrival needs only towers and bridges');
  }
  if (!touch) await page.mouse.move(683, 325);
  await start();
  if (touch) { await pinch(32, 138); await pinch(50, 123); }
  else for (let i = 0; i < 28; ++i) await page.mouse.wheel(0, -26);
  await page.waitForTimeout(480);
  await report('blocks');
  assert.ok(await host.evaluate(el => +el.dataset.range < 650));
  await page.locator('.earth-closeup').click();
  await page.waitForFunction(v => {
    const d = document.querySelector('.earth-canvas').dataset;
    return Math.abs(+d.lat - v.lat) < .00001 && Math.abs(+d.lng - v.lng) < .00001 && +d.range === Math.round(v.range);
  }, featuredBuilding('new-york').view);
  if (!touch) await page.mouse.move(683, 325);
  await start();
  for (const sign of [1, -1, 1, -1]) {
    if (touch) await pinch(sign > 0 ? 110 : 47, sign > 0 ? 47 : 110);
    else for (let i = 0; i < 13; ++i) await page.mouse.wheel(0, 20 * sign);
  }
  await page.waitForTimeout(480);
  await report('tower');
  if (touch) assert.deepEqual(await host.locator('canvas').evaluate(c => [c.width, c.height]), initial.buffer);
  assert.ok(!assets.some(path => path.startsWith('/voice/')), 'Speech models require explicit opt-in');
  assert.deepEqual(await page.evaluate(() => window.benchmark.shaders), []);
  const approach = models.slice(startOfFlight);
  assert.equal(approach.filter(path => path.endsWith('/skyline.glb')).length, 1);
  assert.ok(approach.some(lowRise), 'Near street level the camera must still load surrounding blocks');
  assert.ok(assets.some(path => path.endsWith('/skyline.glb')));
  assert.ok(!assets.some(path => path.endsWith('/layers.json')), 'The lazy compositor includes its own coverage index');
  assert.ok(assets.some(path => path.startsWith('/earth/nyc/aerial/') && path.endsWith('.jpg')));
  assert.deepEqual(errors, []);
  if (strict) {
    assert.ok(!/SwiftShader|llvmpipe/i.test(initial.renderer), 'Hardware acceleration required');
    assert.ok(results.spin.p95 < 33);
    for (const [name, result] of Object.entries(results)) {
      assert.ok(result.fps >= 30, name + ' average fps');
      assert.ok(result.max < 150, name + ' longest frame');
      if (name !== 'descent') {
        assert.ok(result.response >= 0 && result.response < 80, name + ' response');
      }
      if (name === 'blocks' || name === 'tower') assert.ok(result.p95 < 40, name + ' p95');
    }
  }
} finally { await browser.close(); }
