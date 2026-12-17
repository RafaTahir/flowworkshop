import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';
import { boroughStops, destinationCity, destinationView, districtNames } from '../src/lib/earthView.ts';
import { featuredBuilding } from '../src/lib/featuredBuilding.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
  args: ['--enable-unsafe-swiftshader'],
});
const errors = [];
const seen = new Set();
const zoom = [...boroughStops, ...releasedCities.map(c => c.id).filter(id => id !== 'new-york')];
const selected = process.env.FLOW_EARTH_STOPS?.split(',') ?? zoom;
const shots = process.env.FLOW_EARTH_SHOTS;
const mobile = process.env.FLOW_DEVICE !== 'desktop';
const cycles = Number(process.env.FLOW_EARTH_CYCLES || 1);

try {
  const page = await browser.newPage({
    viewport: mobile ? { width: 412, height: 812 } : { width: 1080, height: 760 },
    reducedMotion: 'reduce', isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block',
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 90000));
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    const { pathname, origin: host } = new URL(response.url());
    if (pathname.startsWith('/earth/')) {
      seen.add(pathname);
      if (!response.ok() || host !== origin) errors.push(response.status() + ' ' + response.url());
    }
  });
  page.on('request', request => {
    if (/^https?:/.test(request.url()) && /arcgis|cesium|amazonaws|openstreetmap/.test(request.url()) &&
        new URL(request.url()).origin !== origin) errors.push(request.url());
  });
  const census = [];
  const cdp = cycles > 1 ? await page.context().newCDPSession(page) : undefined;
  if (cdp) await page.addInitScript(() => {
    window.allocations = { Buffer: 0, Texture: 0, Program: 0 };
    const gl = WebGL2RenderingContext.prototype;
    for (const resource of Object.keys(window.allocations)) {
      const make = gl['create' + resource], drop = gl['delete' + resource];
      const live = new WeakSet();
      gl['create' + resource] = function(...args) {
        const item = make.apply(this, args);
        if (item) { live.add(item); ++window.allocations[resource]; }
        return item;
      };
      gl['delete' + resource] = function(item) {
        if (live.delete(item)) --window.allocations[resource];
        return drop.call(this, item);
      };
    }
  });
  await page.goto(origin, { waitUntil: 'commit' });
  const picker = page.locator('.earth-picker');
  const canvas = page.locator('.earth-canvas canvas');
  const button = name => page.getByRole('button', { name, exact: true });
  const press = async target => mobile ? target.tap() : target.click();
  await canvas.waitFor();
  await page.locator('.earth-canvas a[data-show-label]').first().waitFor();
  const surface = await canvas.elementHandle();
  assert.ok(!Array.from(seen).some(path => /\.(glb|bin)$/.test(path)));
  assert.ok(!Array.from(seen).some(path => path.includes('/earth/frontages/')));
  async function visit(stop) {
    const started = Date.now();
    const city = destinationCity(stop);
    const arrival = destinationView(stop);
    const title = districtNames[stop] ?? releasedCities.find(item => item.id === stop).name;
    await press(await page.locator('.earth-card').count() ? page.locator('.earth-district') : button('Choose a 3D destination'));
    await picker.waitFor();
    await press(button(city === 'new-york' ? 'New York boroughs' : 'All 24 cities'));
    assert.equal(await picker.locator('.earth-places button').count(), city === 'new-york' ? 6 : 24);
    await press(picker.getByRole('button', { name: 'Fly to ' + title, exact: true }));
    await picker.waitFor({ state: 'hidden' });
    assert.equal(await page.locator('.earth-card a').getAttribute('href'), cityHubPath(city));
    assert.equal(page.url(), origin + '/');
    await page.waitForFunction(({ arrival, city, stop }) => {
      const host = document.querySelector('.earth-canvas');
      const rendered = host?.querySelector('canvas')?.dataset;
      return host && rendered && +host.dataset.range === arrival.range &&
        Math.abs(+host.dataset.lat - arrival.lat) < .00001 && Math.abs(+host.dataset.lng - arrival.lng) < .00001 &&
        (city === 'new-york' && stop !== city ? +rendered.boroughBlocks > 0 : rendered.modelCity === city);
    }, { arrival, city, stop });
    assert.ok(await surface.evaluate(el => el === document.querySelector('.earth-canvas canvas')));
    if (city !== 'new-york') {
      for (const path of ['/earth/approaches/' + city + '.webp', '/earth/world-imagery/' + city + '/metro.webp',
        '/earth/world-imagery/' + city + '/core.webp', '/earth/streets/' + city + '.webp',
        '/earth/roof-detail/' + city + '.bin']) {
        // A prepared skyline may be visible before the last aerial or
        // roof request. All layers must still arrive for the selected city.
        if (!seen.has(path)) await page.waitForResponse(response => new URL(response.url()).pathname === path);
        assert.ok(seen.has(path), path);
      }
    }
    assert.equal(await page.locator('.gl-credit [role=status]').count(), 0, stop);
    const featured = featuredBuilding(stop);
    const closer = page.locator('.earth-closeup');
    if (featured) {
      for (const image of [stop, 'district']) {
        const path = '/earth/frontages/' + image + '.webp';
        if (!seen.has(path)) await page.waitForResponse(response => new URL(response.url()).pathname === path);
      }
      assert.equal((await closer.innerText()).trim(), featured.name);
      await press(closer);
      await page.waitForFunction(view => {
        const pose = document.querySelector('.earth-canvas').dataset;
        return +pose.range === Math.round(view.range) &&
          Math.abs(+pose.lat - view.lat) < .00001 && Math.abs(+pose.lng - view.lng) < .00001;
      }, featured.view);
      const panel = await page.locator('.earth-card').boundingBox();
      assert.ok(panel.y + panel.height < page.viewportSize().height * .3, stop);
      assert.equal(await page.locator('.earth-card a').getAttribute('href'), cityHubPath(city));
    } else assert.equal(await closer.count(), 0);
    console.log(stop, 'rendered', Date.now() - started, 'ms');
    if (shots) {
      await page.waitForTimeout(Number(process.env.FLOW_EARTH_SETTLE || 2000));
      await page.screenshot({ path: join(shots, 'flow-earth-city-' + stop + '.png') });
    }
  }
  for (let i = 0; i < cycles; ++i) {
    for (const stop of selected) {
      await visit(stop);
      if (cdp) await page.waitForTimeout(1250);
    }
    if (cdp) {
      await page.waitForTimeout(800);
      await cdp.send('HeapProfiler.collectGarbage');
      const { usedSize } = await cdp.send('Runtime.getHeapUsage');
      const { nodes } = await cdp.send('Memory.getDOMCounters');
      const sample = { heapMB: Math.round(usedSize / 1048576 * 10) / 10, nodes, workers: page.workers().length,
        ...await page.evaluate(() => window.allocations) };
      console.log('Cycle', i + 1, JSON.stringify(sample));
      census.push(sample);
    }
  }
  if (census.length >= 3) {
    const warm = census[1], end = census.at(-1);
    assert.ok(end.heapMB <= warm.heapMB + 8, 'retained JS heap grew across revisits');
    assert.ok(end.workers <= warm.workers + 1, 'worker leak');
    assert.ok(end.Texture <= warm.Texture + 20 && end.Buffer <= warm.Buffer + 40 &&
      end.Program <= warm.Program + 10, 'WebGL objects accumulated across revisits');
    assert.ok(end.nodes <= warm.nodes + 50, 'DOM nodes accumulated across revisits');
  }
  assert.deepEqual(errors, []);
  console.log('Passed', selected.length, 'destinations on a single Cesium surface.');
} finally { await browser.close(); }
