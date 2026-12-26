import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const shots = process.env.FLOW_EARTH_SHOTS;
const browser = await chromium.launch({
  channel: process.env.FLOW_BROWSER_CHANNEL || undefined, args: ['--enable-unsafe-swiftshader'],
});

async function checkFit(panel) {
  const issues = await panel.evaluate(el => {
    const bounds = el.getBoundingClientRect(), problems = [];
    if (bounds.left < -1 || bounds.top < -1 || bounds.right > innerWidth + 1 || bounds.bottom > innerHeight + 1 ||
        document.documentElement.scrollWidth > innerWidth + 1 || el.scrollWidth > el.clientWidth + 1) problems.push('overflow');
    for (const button of el.querySelectorAll('button')) {
      const { width, height } = button.getBoundingClientRect();
      if (width && height && (width < 44 || height < 44))
        problems.push([button.getAttribute('aria-label') || button.innerText, width, height]);
    }
    return problems;
  });
  assert.deepEqual(issues, [], 'Landmark controls must fit and offer 44 px targets');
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
  const requests = [], errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/earth/scans/') && path.endsWith('.bin')) requests.push(path);
  });
  const press = target => mobile ? target.tap() : target.click();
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
  async function select(name, site) {
    await press(tile(name));
    await picker.waitFor({ state: 'hidden' });
    await page.locator('.earth-canvas[data-splat="' + site + '"][data-splat-state="ready"] canvas.earth-splats').waitFor();
    await opener(info).waitFor();
    assert.equal(await canvas.count(), 1);
    assert.ok((await opener(info).innerText()).includes(name), 'Stale landmark title');
    assert.equal(await info.locator('a[data-city]').getAttribute('href'), '/cities/' + id);
    assert.equal(page.url(), origin + '/');
    await checkFit(info);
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
    await press(opener(card));
    await picker.waitFor();
    await checkFit(picker);
    assert.equal(await picker.getByRole('button', { name: /^Explore / }).count(), count);
    const label = await tile(first).innerText();
    assert.match(label, mobile ? /aerial photogrammetry/i : /3D scan/i);
    assert.match(label, mobile ? /Oct(?:ober|\.)?\s+2014/i : /Jun(?:e|\.)?\s+2024/i);
    assert.match(await tile(second).innerText(), /estimated depth/i);
    await shot('picker');
    assert.deepEqual(requests, [], 'Opening the picker should not download a scan');

    await select(first, firstId);
    assert.match(await info.innerText(), mobile ? /PASCO/i : /David Fletcher/i);
    await info.locator('a[href$="/earth/credits.html#' + firstId + '"]').waitFor();
    const current = await canvas.elementHandle(), initial = await pose(), fetched = requests.length;
    await press(opener(info));
    assert.equal(await tile(first).getAttribute('aria-current'), 'location');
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
