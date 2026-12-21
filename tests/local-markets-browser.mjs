// Run against the built app with FLOW_TEST_URL and optionally FLOW_ENGINE=webkit.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { markets, nearbySeries, observations, localNumber, localBars, topics } from '../src/features/cities/localMarkets/data.ts';

const api = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const webkit = process.env.FLOW_ENGINE === 'webkit';
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await (webkit ? api.webkit.launch() : api.chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL }));

async function cityPage(id, touch, noImage = false) {
  const page = await browser.newPage({
    viewport: { width: touch ? 320 : 1280, height: 812 },
    hasTouch: touch, isMobile: touch, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  try {
    const failures = [], maps = [];
    page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 60000));
    page.on('pageerror', e => failures.push(e.message));
    page.on('request', r => {
      if (r.url().includes('/market-maps/')) maps.push(r.url());
      if (r.url().startsWith('http') && new URL(r.url()).origin !== origin) failures.push(r.url());
    });
    if (noImage) await page.route('**/market-maps/*.webp', r => r.abort());
    await page.goto(origin + '/cities/' + id, { waitUntil: 'domcontentloaded' });
    const panel = page.locator('.nm-panel');
    const pins = panel.locator('button.nm-pin');
    await pins.first().waitFor();
    const press = el => touch ? el.tap() : el.press('Enter');
    await press(page.locator('a.mb-map'));
    await page.waitForFunction(() => document.activeElement?.id === 'market-map');
    if (noImage) await panel.locator('.nm-unavailable').waitFor();
    else await page.waitForFunction(() => document.querySelector('.nm-map img')?.naturalWidth === 960);
    const mapURL = origin + '/market-maps/' + id + '.webp';
    // The static HTML can fail before React mounts. Its replacement can try
    // once more. No successful load or later interaction should fetch twice.
    assert.deepEqual(maps, noImage && maps.length === 2 ? [mapURL, mapURL] : [mapURL]);
    const beforeInteraction = [...maps];
    const data = markets[id];
    assert.equal(await pins.count(), data.places.length);
    for (const [i, [key]] of topics.entries()) {
      await press(panel.locator('.nm-topics button').nth(i));
      const rows = panel.locator('button.nm-row');
      const stats = data[key];
      assert.equal(await panel.getAttribute('data-metric'), key);
      assert.deepEqual(await rows.locator('strong').allTextContents(), stats.values.map(localNumber));
      const bars = await rows.locator('.nm-track').evaluateAll(b => b.map(el => {
        const bar = el.querySelector('i');
        return bar ? [parseFloat(bar.style.left), parseFloat(bar.style.width)] : null;
      }));
      for (const [j, bar] of localBars(stats).bars.entries()) {
        if (!bar) {
          assert.equal(bars[j], null);
          continue;
        }
        assert.ok(Math.abs(bars[j][0] - bar.left) < .001 && Math.abs(bars[j][1] - bar.width) < .001);
      }
      const extra = (data.supplemental ?? []).filter(s => s.topic === key);
      if (key === 'competition') extra.push(...nearbySeries(id));
      const choices = panel.locator('.nm-series button');
      assert.equal(await choices.count(), extra.length ? extra.length + 1 : 0);
      for (const [column, series] of extra.entries()) {
        await press(choices.nth(column + 1));
        assert.deepEqual(await rows.locator('strong').allTextContents(), series.values.map(localNumber));
        assert.ok((await panel.locator('.nm-ranking h4').textContent()).includes(series.label));
      }
      if (extra.length) await press(choices.first());
      const j = (i + 1) % data.places.length;
      await press((i === 1 ? rows : pins).nth(j));
      for (const set of [rows, pins]) assert.equal(await set.nth(j).getAttribute('aria-pressed'), 'true');
      assert.equal((await panel.locator('.nm-place a').textContent()).trim(), data.places[j][3]);
      assert.deepEqual(await panel.locator('.nm-detail dd strong').allTextContents(),
        observations(data).map(s => s.values[j] === null ? 'Unavailable' : localNumber(s.values[j])));
    }
    const all = [...observations(data), ...nearbySeries(id)];
    const toggle = panel.locator('header .nm-toggle');
    const compare = panel.locator('.nm-comparison');
    const controls = compare.locator('.nm-choice button');
    const options = compare.locator('.nm-options button');
    const verify = async (a, b) => {
      assert.deepEqual(await compare.locator('.nm-scopes span').allTextContents(), [data.places[a][3], data.places[b][3]]);
      assert.deepEqual(await compare.locator('.nm-measure strong').allTextContents(),
        all.flatMap(s => [a, b].map(i => s.values[i] === null ? 'Unavailable' : localNumber(s.values[i]))));
      const boxes = await compare.locator('.nm-measure').evaluateAll(rows => rows.map(row =>
        [...row.querySelectorAll('dd')].map(el => {
          const r = el.getBoundingClientRect();
          const bar = el.querySelector('i');
          return { l: r.left, r: r.right, w: bar ? parseFloat(bar.style.width) : null };
        })));
      for (const [i, [left, right]] of boxes.entries()) {
        assert.ok(left.r <= right.l);
        const { bars } = localBars(all[i]);
        for (const [box, j] of [[left, a], [right, b]]) {
          if (bars[j]) assert.ok(Math.abs(bars[j].width - box.w) < .001);
          else assert.equal(box.w, null);
        }
      }
    };
    await press(toggle);
    await verify(3, 1);
    await press(controls.nth(1));
    assert.ok(await options.nth(3).isDisabled());
    await press(options.nth(0));
    await verify(3, 0);
    await press(controls.nth(2));
    await verify(0, 3);
    await press(controls.first());
    await press(options.nth(2));
    await verify(2, 3);
    await press(panel.locator('.nm-field-open'));
    const field = page.locator('.ft-dialog[open]');
    await field.waitFor();
    const fieldSites = field.locator('.ft-sites button:first-child');
    assert.deepEqual(await fieldSites.allTextContents(), [data.places[2][0], data.places[3][0]]);
    await press(fieldSites.first());
    assert.equal(await field.locator('.ft-options button').count(), data.places.length);
    assert.ok(await field.locator('.ft-options button').nth(3).isDisabled());
    assert.ok(await field.evaluate(el => el.querySelector('.ft-body').scrollWidth <= el.clientWidth + 1));
    await press(field.getByRole('button', { name: 'Close field test' }));
    await field.waitFor({ state: 'hidden' });
    await press(controls.first());
    await options.nth(1).focus();
    await page.keyboard.press('Escape');
    assert.equal(await options.count(), 0);
    const sizes = webkit ? [320,375] : [320,375,768,841,1280];
    await press(controls.first());
    for (const width of sizes) {
      await page.setViewportSize({ width, height: 810 });
      const overflow = await compare.evaluate(root => [...root.querySelectorAll('button,dd,dt,strong,span,p')]
        .filter(e => e.clientWidth && !e.classList.contains('nm-sr') && e.scrollWidth > e.clientWidth + 1)
        .map(el => el.outerHTML.slice(0,120)));
      assert.deepEqual(overflow, [], id + ' compare ' + width + ' ' + JSON.stringify(overflow));
    }
    await press(toggle);
    assert.equal(await pins.nth(2).getAttribute('aria-pressed'), 'true');
    assert.equal(await panel.getAttribute('data-metric'), 'competition');
    await press(panel.locator('.nm-action button'));
    await verify(2, 3);
    await press(toggle);
    await press(panel.locator('summary'));
    assert.equal(await panel.locator('.nm-data dd').count(), data.places.length * all.length);
    for (const width of sizes) {
      await page.setViewportSize({ width, height: 810 });
      const errors = await panel.evaluate(el => {
        const rects = [...el.querySelectorAll('button.nm-pin')].map(pin => pin.getBoundingClientRect());
        const problems = [];
        for (const [i, r] of rects.entries()) {
          if (r.width < 44 || r.height < 44) problems.push('tap size');
          for (const b of rects.slice(0, i)) if (Math.abs(r.left-b.left)<44 && Math.abs(r.top-b.top)<44) problems.push('overlap');
        }
        for (const piece of el.querySelectorAll('header,button,figure,dl,dd,.nm-ranking,.nm-detail,.nm-data,a,h3,h4')) {
          if (piece.clientWidth && piece.scrollWidth > piece.clientWidth + 1) problems.push(piece.outerHTML.slice(0,90));
        }
        if (document.documentElement.scrollWidth > innerWidth + 1) problems.push('document');
        return problems;
      });
      assert.deepEqual(errors, [], id + ' ' + width + ' ' + JSON.stringify(errors));
    }
    assert.deepEqual(maps, beforeInteraction, id + ' requested map tiles on interaction');
    assert.deepEqual(failures, []);
  } finally { await page.close(); }
}

try {
  const ids = webkit ? ['new-york', 'singapore', 'ho-chi-minh-city'] : Object.keys(markets);
  for (const id of ids) await cityPage(id, true);
  await cityPage('paris', false, true);
  console.log(ids.length + ' city maps, side-by-side and swap, touch, all metrics, responsive layouts, keyboard and image failure passed.');
} finally { await browser.close(); }
