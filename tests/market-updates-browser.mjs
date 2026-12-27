import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { markets } from '../src/features/cities/localMarkets/data.ts';
import { pairPath } from '../src/features/cities/localMarkets/pairSelection.ts';
const api = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const webkit = process.env.FLOW_ENGINE === 'webkit';
const live = process.env.FLOW_FEED_LIVE === '1';
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await (webkit ? api.webkit.launch() : api.chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL }));
const all = Object.keys(markets).filter(s => !['auckland','berlin','new-york','san-francisco'].includes(s));
const venues = ['bangkok','lagos','nairobi','ho-chi-minh-city'];
const ids = webkit ? ['toronto','paris',...venues,'sydney','seoul'] : all;
const fixture = path => process.env.FLOW_FEED_DATA ? JSON.parse(readFileSync(process.env.FLOW_FEED_DATA + '/' + path + '.json')) : {};
const reports = fixture('local-reports');
const checkSites = !live && !reports.toronto;
const directory = fixture('competitors');
const checked = new Date().toISOString();
const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: webkit ? 320 : 375, height: 805 },
  serviceWorkers: 'block', reducedMotion: 'reduce' });
page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 45000));
const errors = [];
const requests = [];
page.on('pageerror', e => errors.push(e.message));
page.on('request', r => {
  const u = new URL(r.url());
  if (u.hostname === 'www.openstreetmap.org') errors.push('A map loaded without a user click');
  if (!u.pathname.startsWith('/api/market-')) return;
  if (r.method() !== 'GET' || u.origin !== origin || !/^\?city=[a-z-]+$/.test(u.search)) errors.push(r.url());
  requests.push(u.pathname);
});
let retry = false;
if (!live) await page.route('**/api/market-*', route => {
  const url = new URL(route.request().url());
  const city = url.searchParams.get('city');
  const names = markets[city].places.map(p => p[0]);
  if (url.pathname.endsWith('competition')) {
    if (!retry) { retry = true; return route.fulfill({ status: 503, json: {} }); }
    const areas = names.map((area,i) => ({ area, values: [12,28,1,3].map(n => ({ count: n + i, names: ['Example shop'] })) }));
    return route.fulfill({ json: directory[city] || { city, checked, edition: checked.slice(0,10), areas } });
  }
  if (url.pathname.endsWith('receipts') && venues.includes(city))
    return route.fulfill({ json: { city, checked, series: [] } });
  if (url.pathname.endsWith('receipts')) return route.fulfill({ json: { city, checked, series: [{
    kind: 'spending', title: 'Median receipt total', period: 'Sample', unit: 'EUR', rows: [{ area: names[0], name: names[0], value: 10.5 }],
    source: 'Open Prices', url: 'https://prices.openfoodfacts.org/', note: 'Three receipts',
  }] } });
  if (city === 'toronto' && checkSites) {
    return route.fulfill({ json: { city, checked, series: [{
      kind: 'footfall', title: 'Sample crossings', period: '2026-04-30', unit: 'passes',
      source: 'Test survey', url: 'https://example.org/survey', note: 'Test sites only',
      rows: [
        { area: names[0], name: 'Site A', value: 100, detail: 'Morning and evening', point: [43.65, -79.38] },
        { area: names[2], name: 'Site B', value: 50, point: [43.67, -79.39] },
        { area: names[3], name: 'Missing coordinates', value: 10, point: [null, 0] },
      ],
    }] } });
  }
  // Exercise the lazy saved edition and retry without requiring network access.
  if (city === 'lagos' && requests.filter(path => path.endsWith('activity')).length === 1)
    return route.fulfill({ status: 503, json: {} });
  const sample = venues.includes(city) && JSON.parse(readFileSync(new URL(
    '../src/features/cities/localMarkets/venueSamples/' + city + '.json', import.meta.url)));
  return route.fulfill({ json: sample || reports[city] || { city, checked, series: [] } });
});
const root = page.locator('.nm-panel .mu');
const tab = name => root.getByRole('button', { name, exact: true });
const fits = async city => {
  const problems = await root.evaluate(el => [el, ...el.querySelectorAll('button,h4,dd,dt,.mu-content,.mu-track,.mu-reading,.mu-site')]
    .filter(n => n.clientWidth && (n.scrollWidth > n.clientWidth + 1 ||
      (n.matches('button,.mu-site') && n.getBoundingClientRect().height < 43.99)))
    .map(n => n.outerHTML.slice(0,90)));
  assert.deepEqual(problems, [], city + ' ' + JSON.stringify(problems));
};
async function capture(name) {
  if (!process.env.FLOW_CHECK_SCREEN) return;
  await root.scrollIntoViewIfNeeded();
  await root.screenshot({ path: process.env.FLOW_CHECK_SCREEN + '-' + name + '.png' });
}
try {
  for (const city of ids) {
    const pair = { city, first: 0, second: 1 };
    requests.length = 0;
    await page.goto(origin + pairPath(pair), { waitUntil: 'domcontentloaded' });
    const toggle = root.locator('.mu-toggle');
    await toggle.waitFor();
    assert.equal(requests.length, 0, 'initial load stays local');
    await toggle.tap();
    if (venues.includes(city)) {
      await root.locator('.mu-scope').waitFor();
      assert.equal(await tab('Visits').getAttribute('aria-pressed'), 'true');
      await root.locator('.mu-report').first().waitFor();
      if (!live && city === 'lagos') {
        await root.locator('.mu-scope').getByText(/^Saved/).waitFor();
        await tab('Retry').tap();
      }
      await root.locator('.mu-scope').getByText(/^Checked/).waitFor();
      assert.deepEqual(requests.filter(p => !p.endsWith('activity')), []);
      assert.match(await root.locator('.mu-scope').innerText(), /Live street counts are unavailable/);
      assert.ok(await root.locator('.mu-report a').first().isVisible());
      if (city === 'bangkok') {
        await root.getByRole('link', { name: 'Central Pattana' }).waitFor();
        await capture('bangkok');
      }
      await tab('Competition').tap();
    }
    if (city === ids[0] && !live) {
      await root.getByText('Some map data is unavailable.').waitFor();
      await tab('Retry').tap();
    }
    await root.getByText('OpenFreeMap', { exact: true }).waitFor();
    const sectors = root.locator('.mu-categories button');
    assert.equal(await sectors.count(), 4);
    const places = markets[city].places;
    assert.deepEqual(await root.locator('.mu-listings dt').allTextContents(), places.slice(0,2).map(p => p[0]));
    await sectors.nth(1).tap();
    if (directory[city] && !live) assert.deepEqual(await root.locator('.mu-listings dd').allTextContents(),
      directory[city].areas.slice(0,2).map(r => String(r.values[1].count)));
    await fits(city);
    if (city === 'toronto') await capture('listings');
    await tab('Visits').tap();
    await root.locator('.mu-report').first().waitFor();
    await fits(city);
    if (city === 'toronto' && checkSites) {
      const site = root.getByRole('link', { name: /View map for Site A/ });
      assert.equal(await root.locator('.mu-label time').getAttribute('datetime'), '2026-04-30');
      assert.match(await root.locator('.mu-label').innerText(), /Reported counts · 30 Apr 2026/);
      assert.equal(await site.getAttribute('href'), 'https://www.openstreetmap.org/?mlat=43.65&mlon=-79.38#map=17/43.65/-79.38');
      assert.equal(await site.getAttribute('target'), '_blank');
      assert.equal(await site.getAttribute('rel'), 'noreferrer');
      assert.deepEqual(await root.locator('.mu-report > .mu-plot dd').allTextContents(), ['100', 'No reading']);
      await root.locator('summary').tap();
      assert.deepEqual(await root.locator('.mu-track i').evaluateAll(bars => bars.map(bar => bar.style.width)),
        ['100%', '0%', '50%', '10%'], 'selected and other sites use the same scale');
      assert.equal(await root.locator('.mu-site').count(), 2);
      assert.equal(await root.getByRole('link', { name: /View map for Site B/ }).getAttribute('href'),
        'https://www.openstreetmap.org/?mlat=43.67&mlon=-79.39#map=17/43.67/-79.39');
      await fits(city);
    }
    if (city === 'sydney') await capture('visits');
    // The cached sales chart can paint before the receipts effect starts its request.
    await Promise.all([
      venues.includes(city) && page.waitForRequest(origin + '/api/market-receipts?city=' + city),
      tab('Spending').tap(),
    ]);
    await root.locator('.mu-report').first().waitFor();
    if (venues.includes(city)) {
      assert.equal(requests.filter(p => p.endsWith('receipts')).length, 1);
      if (!live) await root.locator('.mu-receipts').waitFor();
      assert.match(await root.locator('.mu-scope').innerText(), /Live checkout totals are unavailable/);
      const studies = root.locator('.mu-study > summary');
      for (const summary of await studies.all()) {
        await summary.tap();
        await fits(city);
        await summary.tap();
      }
      if (city === 'lagos' || city === 'ho-chi-minh-city') await capture(city);
    }
    if (city === 'paris' && !live) await root.getByText('Median receipt total').waitFor();
    if (city === 'seoul') await capture('sales');
    await fits(city);
    if (city === 'seoul' || city === 'toronto') {
      for (const width of [320, 768, 1280, 375]) {
        await page.setViewportSize({ width, height: 810 });
        await fits(city);
      }
    }
    await tab('Competition').tap();
    await page.getByRole('button', { name: 'Swap locations' }).tap();
    assert.deepEqual(await root.locator('.mu-listings dt').allTextContents(), [places[1][0], places[0][0]]);
    assert.equal(requests.filter(p => p.endsWith('competition')).length, !live && city === ids[0] ? 2 : 1);
    if (city === ids[0]) {
      const before = requests.length;
      await page.locator('.nm-field-open').tap();
      await page.locator('.ft-dialog .mu-toggle').tap();
      await page.locator('.ft-dialog .mu-listings').waitFor();
      assert.equal(requests.length, before);
      await page.getByRole('button', { name: 'Close field test' }).tap();
    }
    await toggle.tap();
    assert.equal(await root.locator('.mu-content').count(), 0);
    console.log(city, 'ok');
  }
  assert.deepEqual(errors, []);
  console.log(ids.length + ' city updates passed. Checked pair changes, tabs, sector counts, request limits, cache and touch sizing.');
} catch (error) {
  console.error(page.url(), errors, (await root.allInnerTexts()).join('').slice(0, 750));
  throw error;
} finally { await browser.close(); }
