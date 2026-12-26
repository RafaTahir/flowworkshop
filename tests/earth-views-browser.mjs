import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { cityViews, viewName, viewSource } from '../src/features/street/splatSites.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const shots = process.env.FLOW_EARTH_SHOTS;
const authors = {
  artillery: /David Fletcher/i, shibuya: /PASCO/i,
  london: /Tom Page/i, 'london-vista': /APK/i, 'tower-bridge': /Mdbeckwith/i,
  'st-pauls': /Mark Fosh/i, 'st-pancras': /Reading Tom/i, 'canary-wharf': /The wub/i,
  'trafalgar-square': /David Iliff/i, 'piccadilly-circus': /Capt.*Gorgeous/i,
  tokyo: /Kakidai/i, 'tokyo-vista': /David Kernan/i,
};
const browser = await chromium.launch({
  channel: process.env.FLOW_BROWSER_CHANNEL || undefined, args: ['--enable-unsafe-swiftshader'],
});

async function checkFit(panel) {
  const issues = await panel.evaluate(el => {
    const bounds = el.getBoundingClientRect(), problems = [];
    if (bounds.left < -1 || bounds.top < -1 || bounds.right > innerWidth + 1 || bounds.bottom > innerHeight + 1 ||
        document.documentElement.scrollWidth > innerWidth + 1 || el.scrollWidth > el.clientWidth + 1) problems.push('overflow');
    const choices = el.querySelector('.view-choices');
    if (choices && choices.scrollWidth > choices.clientWidth + 1) problems.push('scrolling horizontally');
    for (const button of el.querySelectorAll('button, .view-choices a')) {
      const { width, height } = button.getBoundingClientRect();
      if (width && height && (width < 44 || height < 44))
        problems.push([button.getAttribute('aria-label') || button.innerText, width, height]);
    }
    return problems;
  });
  assert.deepEqual(issues, [], 'Landmark controls must fit and offer 44 px targets');
}

// Measure the interval from applying a camera pose to submitting its GPU
// draw, independently of input sampling and screen presentation. Dispatch
// discrete pulses so a later input cannot mask a one-frame scheduling delay.
async function checkLandmarkFrames(canvas, name) {
  const report = await canvas.evaluate(async el => {
    const host = el.closest('.earth-canvas');
    const gl = el.getContext('webgl2');
    const method = el.dataset.azimuth ? 'drawElements' : 'drawArraysInstanced';
    const draw = gl[method], poll = gl.clientWaitSync;
    const tick = () => new Promise(resolve => requestAnimationFrame(resolve));
    const changes = [], submits = [], checks = [];
    const observer = new MutationObserver(() => changes.push(document.timeline.currentTime));
    const wheel = deltaY => host.dispatchEvent(new WheelEvent('wheel', {
      bubbles: true, cancelable: true, clientX: innerWidth / 2, clientY: innerHeight / 2, deltaY,
    }));
    for (let i = 0; i < 5; i++) await tick();
    observer.observe(host, { attributes: true, attributeFilter: ['data-splat-depth'] });
    gl[method] = function (...args) {
      submits.push(document.timeline.currentTime);
      return draw.apply(this, args);
    };
    gl.clientWaitSync = function (...args) {
      checks.push(document.timeline.currentTime);
      return poll.apply(this, args);
    };
    try {
      for (let i = 0; i < 8; i++) {
        wheel(i % 2 ? 25 : -25);
        for (let n = 0; n < 100 && submits.length <= i; n++) await tick();
        if (submits.length <= i) break;
        await tick();
      }
      return { changes, submits, checks };
    } finally {
      observer.disconnect();
      gl[method] = draw;
      gl.clientWaitSync = poll;
    }
  });
  const { changes, submits, checks } = report;
  const waits = changes.map((t, i) => Math.round((submits[i] - t) * 10) / 10);
  const late = changes.filter(t => !checks.includes(t) && !submits.includes(t)).length;
  console.log(name, 'pose to draw ms', JSON.stringify(waits), 'deferred', late, 'of', changes.length);
  assert.equal(changes.length, 8);
  assert.equal(submits.length, changes.length);
  assert.equal(late, 0, 'A ready landmark should check its GPU in the same frame as each camera change');
}

async function journey(mobile) {
  const [city, count, first, firstId, second, secondId] = mobile
    ? ['Tokyo', 3, 'Shibuya Crossing', 'shibuya', 'Tokyo Tower', 'tokyo-vista']
    : ['London', 9, 'Artillery Passage', 'artillery', 'Tower Bridge', 'tower-bridge'];
  const id = city.toLowerCase();
  const page = await browser.newPage({
    viewport: mobile ? { width: 375, height: 812 } : { width: 1080, height: 760 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 90000));
  const requests = [], errors = [], previews = new Set();
  const preview = site => '/earth/scans/previews/' + site.id + '.webp';
  const expected = new Set(cityViews(id).map(preview));
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    const { pathname: path, origin: host } = new URL(request.url());
    if (path.startsWith('/earth/scans/previews/')) {
      previews.add(path);
      if (!expected.has(path) || host !== origin) errors.push('Unexpected preview ' + request.url());
    }
    if (path.startsWith('/earth/scans/') && path.endsWith('.bin')) requests.push(path);
  });
  const press = (target, options) => mobile ? target.tap(options) : target.click(options);
  const button = (root, name) => root.getByRole('button', { name, exact: true });
  const shot = async label => {
    if (shots) await page.screenshot({ path: join(shots, 'flow-views-' + id + '-' + label + '.png') });
  };
  const card = page.locator('.earth-card'), info = page.locator('.splat-info');
  const picker = page.locator('dialog.earth-views');
  const tile = name => button(picker, 'Explore ' + name);
  const opener = root => button(root, 'Explore ' + count + ' landmark views');
  const canvas = page.locator('.earth-canvas canvas.earth-splats');
  const pose = () => page.locator('.earth-canvas').evaluate(el => {
    const { lat, lng, range, bearing, splat, splatDepth } = el.dataset;
    return { lat, lng, range, bearing, splat, splatDepth };
  });
  async function checkChoices() {
    assert.equal(await picker.locator('.view-choices button').count(), count);
    assert.equal(await picker.locator('.view-choices a').count(), count);
    for (const site of cityViews(id)) {
      const choice = tile(viewName(site));
      const source = choice.locator('..').locator(':scope > a');
      // Trial actions exercise hit testing and scroll off-screen thumbnails
      // into view without navigating or selecting a different landmark.
      await press(choice, { trial: true });
      const image = choice.locator('img');
      await image.waitFor();
      assert.equal(await image.getAttribute('alt'), '');
      const src = await image.evaluate(async img => { await img.decode(); return img.currentSrc; });
      assert.equal(new URL(src).pathname, preview(site));
      const description = await choice.innerText();
      assert.match(description, site.id === firstId ? (mobile ? /aerial photogrammetry/i : /3D scan/i) : /estimated depth/i);
      assert.match(description, /\b(?:19|20)\d{2}\b/, 'Missing year for ' + site.id);
      await press(source, { trial: true });
      assert.equal(await source.getAttribute('target'), '_blank');
      assert.equal(await source.evaluate(a => a.href), origin + viewSource(site));
      assert.match(await source.innerText(), authors[site.id]);
    }
    assert.deepEqual(previews, expected, 'Only the selected city should load previews');
    await picker.locator('.view-choices').evaluate(el => { el.scrollTop = 0; });
  }
  async function select(name, site) {
    if (!mobile && site === firstId) {
      // Tab through the actual dialog order. Locator.press would give
      // a non-tabbable control focus and hide a broken keyboard route.
      const focused = () => tile(name).evaluate(el => el === document.activeElement);
      for (let i = 0; i < 2 * count + 2 && !(await focused()); i++) await page.keyboard.press('Tab');
      assert.ok(await focused(), 'The landmark must be reachable by keyboard');
      await page.keyboard.press('Enter');
    } else await press(tile(name));
    await picker.waitFor({ state: 'hidden' });
    await page.locator('.earth-canvas[data-splat="' + site + '"][data-splat-state="ready"] canvas.earth-splats').waitFor();
    await opener(info).waitFor();
    assert.equal(await canvas.count(), 1);
    assert.ok((await opener(info).innerText()).includes(name), 'Stale landmark title');
    assert.equal(await info.locator('a[data-city]').getAttribute('href'), '/cities/' + id);
    assert.equal(page.url(), origin + '/');
    await checkFit(info);
    await checkLandmarkFrames(canvas, name);
  }

  try {
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.locator('.earth-canvas a[data-show-label]').first().waitFor();
    await press(button(page, 'Choose a 3D destination'));
    await press(button(page, 'All 24 cities'));
    await press(button(page.locator('.earth-picker'), 'Fly to ' + city));
    await page.locator('.earth-canvas canvas[data-model-city="' + id + '"]').waitFor();
    const target = await opener(card).boundingBox();
    assert.ok(target && target.width >= 44 && target.height >= 44);
    if (mobile) {
      await page.setViewportSize({ width: 320, height: 568 });
      const size = await card.boundingBox();
      assert.ok(size.y + size.height < 284, 'City panel overlaps the centre of the globe');
      await checkFit(card);
      await shot('compact');
      await page.setViewportSize({ width: 375, height: 812 });
    }
    await shot('arrival');
    assert.equal(previews.size, 0, 'Visiting a city must not preload picker thumbnails');
    assert.deepEqual(requests, [], 'Visiting a city must not preload scan binaries');
    if (mobile) await press(opener(card));
    else await opener(card).press('Enter');
    await picker.waitFor();
    assert.ok(await picker.evaluate(el => el.contains(document.activeElement)), 'Focus must enter the picker');
    await checkFit(picker);
    assert.equal(await picker.getByRole('button', { name: /^Explore / }).count(), count);
    await checkChoices();
    const label = await tile(first).innerText();
    assert.match(label, mobile ? /aerial photogrammetry/i : /3D scan/i);
    assert.match(label, mobile ? /Oct(?:ober|\.)?\s+2014/i : /Jun(?:e|\.)?\s+2024/i);
    assert.match(await tile(second).innerText(), /estimated depth/i);
    await shot('picker');
    if (mobile) {
      await page.setViewportSize({ width: 320, height: 568 });
      await checkFit(picker);
      await shot('picker-320');
      await page.setViewportSize({ width: 375, height: 812 });
    }
    assert.deepEqual(requests, [], 'Opening the picker should not download a scan');

    await select(first, firstId);
    assert.match(await info.innerText(), mobile ? /PASCO/i : /David Fletcher/i);
    await info.locator('a[href$="/earth/credits.html#' + firstId + '"]').waitFor();
    const current = await canvas.elementHandle(), initial = await pose(), fetched = requests.length;
    await press(opener(info));
    assert.equal(await tile(first).getAttribute('aria-current'), 'location');
    assert.equal(await picker.locator('[aria-current="location"]').count(), 1);
    if (mobile) await page.keyboard.press('Escape');
    else await press(button(picker, 'Close landmark views'));
    await picker.waitFor({ state: 'hidden' });
    assert.deepEqual(await pose(), initial, 'Dismissing the picker moved the camera');
    assert.ok(await current.evaluate(el => el.isConnected));
    assert.equal(requests.length, fetched, 'Dismissing the picker should not reload the scan');

    // Selecting the current row returns to the exact pose, even when the
    // downloaded scene is a different kind of capture from the other rows.
    await press(opener(info));
    await press(tile(first));
    await picker.waitFor({ state: 'hidden' });
    assert.deepEqual(await pose(), initial);
    assert.ok(await current.evaluate(el => el.isConnected));
    assert.equal(requests.length, fetched);

    await press(opener(info));
    await select(second, secondId);
    assert.match(await info.innerText(), /estimated depth/i);
    await info.locator('a[href$="/earth/scans/credits.html#' + secondId + '"]').waitFor();
    await shot('switched');
    await press(opener(info));
    assert.equal(await tile(second).getAttribute('aria-current'), 'location');
    assert.equal(await picker.locator('[aria-current="location"]').count(), 1);
    await press(button(picker, 'Close landmark views'));
    await press(button(info, 'Return to globe'));
    await canvas.waitFor({ state: 'detached' });
    await card.waitFor();
    await shot('return');
    if (await card.getAttribute('data-closeup'))
      assert.ok((await card.locator('.earth-district').innerText()).includes(second), 'Stale compact card after exit');
    const guide = card.locator('a[data-city]');
    assert.equal(await guide.getAttribute('data-city'), id);
    assert.equal(await guide.getAttribute('href'), '/cities/' + id);
    await press(guide);
    await page.waitForURL(origin + '/cities/' + id, { waitUntil: 'commit' });
    await page.locator('#city-hub-title').waitFor();
    assert.deepEqual(errors, []);
    console.log(city, 'landmark picker, attribution, dismissal, switching and guide passed');
  } finally { await page.close(); }
}

try {
  if (process.env.FLOW_DEVICE !== 'mobile') await journey(false);
  if (process.env.FLOW_DEVICE !== 'desktop') await journey(true);
} finally { await browser.close(); }
