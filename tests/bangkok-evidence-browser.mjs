// Run against a local Vite build or the production domain with FLOW_TEST_URL.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import sample from '../src/features/cities/localMarkets/venueSamples/bangkok.json' with { type: 'json' };
import { pairPath } from '../src/features/cities/localMarkets/pairSelection.ts';
import { markets } from '../src/features/cities/localMarkets/data.ts';
import { fairs, file } from '../src/features/cities/localMarkets/bangkokBooks.ts';

const api = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const phone = process.env.FLOW_ENGINE === 'webkit';
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const timeout = Number(process.env.FLOW_BROWSER_TIMEOUT || 45000);
const browser = await (phone ? api.webkit.launch({ timeout }) : api.chromium.launch({ timeout, channel: process.env.FLOW_BROWSER_CHANNEL }));
const page = await browser.newPage({
  viewport: phone ? { width: 320, height: 720 } : { width: 1366, height: 850 },
  isMobile: phone, hasTouch: phone, serviceWorkers: 'block', reducedMotion: 'reduce',
});
const requests = [], errors = [];
page.setDefaultTimeout(timeout);
page.on('pageerror', error => errors.push(error.message));
page.on('request', request => requests.push(new URL(request.url())));
const scripts = () => requests.filter(url => /BangkokBooks.*\.(?:js|tsx)$/i.test(url.pathname));
const press = locator => phone ? locator.tap() : locator.click();
const capture = async (panel, suffix) => {
  if (process.env.FLOW_BKK_SCREEN) await panel.screenshot({ path: process.env.FLOW_BKK_SCREEN + '-' + suffix + '.png' });
};
const live = process.env.FLOW_FEED_LIVE === '1';
const root = page.locator('.nm-panel .mu');
const fits = async () => {
  const failures = await root.evaluate(el => [el, ...el.querySelectorAll('button,summary,.mu-books a,.mu-content,.mu-track,.mu-report,.mu-site,table,td,th')]
    .filter(x => x.clientWidth > 0 && (x.scrollWidth > x.clientWidth + 1 ||
      (x.matches('button,summary,.mu-books a,.mu-site') && x.getBoundingClientRect().height < 43.95)))
    .map(x => [x.outerHTML.slice(0, 60), x.clientWidth, x.scrollWidth, x.getBoundingClientRect().height]));
  assert.deepEqual(failures, []);
};
const pair = async (first, second, saved = false) => {
  const index = name => markets.bangkok.places.findIndex(row => row[0] === name);
  const url = pairPath({ city: 'bangkok', first: index(first), second: index(second) });
  await page.goto(origin + url, { waitUntil: 'domcontentloaded' });
  await press(root.locator('.mu-toggle'));
  await root.locator('.mu-scope').getByText(saved ? /^Saved/ : /^Checked/).waitFor();
};
const report = async title => {
  const panel = root.locator('.mu-report').filter({ has: page.getByRole('heading', { name: title, exact: true, includeHidden: true }) });
  if (!await panel.isVisible()) await press(root.locator('details.mu-study > summary').filter({ hasText: title }));
  await panel.waitFor();
  return panel;
};

try {
  let offline = false;
  if (!live) await page.route('**/api/market-*', route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/api/market-activity') return offline ? route.fulfill({ status: 503, json: {} }) : route.fulfill({ json: sample });
    return route.fulfill({ json: { city: 'bangkok', checked: sample.checked, series: [] } });
  });
  await pair('Pathum Wan', 'Bang Rak');
  assert.equal(scripts().length, 0);
  const recreation = await report('Recreation centre attendance');
  assert.match(await recreation.locator('.mu-label').innerText(), /Sep 2026/);
  const months = recreation.locator('.mu-months');
  const other = recreation.locator('details').filter({ hasText: 'Other locations' });
  const compare = months.locator('summary');
  const locations = other.locator('summary');
  const stacked = async () => {
    const rect = await compare.boundingBox();
    assert.ok((await locations.boundingBox()).y >= rect.y + rect.height);
  };
  const sign = button => button.evaluate(el => getComputedStyle(el, '::before').content);
  assert.ok((await sign(compare)).includes('+'));
  await stacked();
  await press(compare);
  assert.ok((await sign(compare)).includes('−'));
  assert.ok((await sign(locations)).includes('+'));
  await stacked();
  await press(locations);
  assert.ok(await other.locator('.mu-plot').isVisible());
  assert.ok(await months.locator('table').isVisible());
  await fits();
  await press(locations);
  assert.equal(await months.locator('tbody tr').count(), 12);
  assert.deepEqual(await months.locator('tbody tr').first().locator('td').allTextContents(), ['18,764', 'No count']);
  assert.equal(await months.getByText('No count', { exact: true }).count(), 3);
  assert.equal(await months.locator('tbody tr').first().locator('.mu-track').count(), 1);
  assert.deepEqual(await months.locator('tbody tr').last().locator('td').allTextContents(), ['43,824', '7,615']);
  await fits();
  await capture(recreation, 'centres');

  await press(root.getByRole('button', { name: 'Spending', exact: true }));
  const panel = root.locator('.mu-book-study');
  const toggle = panel.locator('summary');
  await toggle.waitFor();
  assert.equal(scripts().length, 0);
  if (phone) await press(toggle);
  else { await toggle.focus(); await page.keyboard.press('Enter'); }
  await panel.locator('table').waitFor();
  assert.equal(scripts().length, 1);
  assert.deepEqual(await panel.locator('tbody tr').nth(1).locator('td').allTextContents(), ['33%', '30%']);
  assert.equal(await panel.locator('tbody tr').count(), 7);
  assert.match(await panel.innerText(), /4,734 responses/);
  assert.match(await panel.innerText(), /3,355 responses/);
  const links = async () => panel.locator('.mu-publications a').evaluateAll(a => a.map(el => el.href));
  assert.deepEqual(await links(), fairs.map(f => file(f.survey)));
  await fits();
  await capture(panel, 'bands');
  await press(panel.getByRole('button', { name: 'Sales', exact: true }));
  assert.equal(await panel.locator('tbody tr').count(), 5);
  assert.deepEqual(await panel.locator('tbody tr').last().locator('td').allTextContents(), ['444', '499.81']);
  assert.deepEqual(await links(), fairs.map(f => file(f.report)));
  await press(panel.getByRole('button', { name: 'Attendance', exact: true }));
  assert.deepEqual(await panel.locator('tbody tr').last().locator('td').allTextContents(), ['1.37', '1.36']);
  await fits();
  await press(toggle);
  await press(toggle);
  assert.equal(scripts().length, 1);
  await page.setViewportSize(phone ? { width: 375, height: 812 } : { width: 768, height: 940 });
  await fits();
  await capture(panel, 'attendance');

  offline = !live;
  await pair('Khlong San', 'Huai Khwang', offline);
  const libraries = await report('Public library attendance');
  assert.equal(await libraries.locator('.mu-site').count(), 0);
  await press(libraries.locator('.mu-months summary'));
  assert.deepEqual(await libraries.locator('tbody tr').last().locator('td').allTextContents(), ['864', '1,507']);
  assert.ok(await libraries.getByRole('link', { name: '2017 library directory' }).isVisible());
  await fits();
  await capture(libraries, 'libraries');
  await pair('Sathon', 'Khlong Toei', offline);
  const single = await report('Recreation centre attendance');
  await press(single.locator('.mu-months summary'));
  assert.equal(await single.locator('.mu-months tr').last().locator('td').count(), 1);
  assert.match(await single.locator('.mu-plot').first().innerText(), /No reading/);
  await fits();
  assert.deepEqual(errors, []);
  assert.ok(!requests.some(u => /(?:drive\.google\.com|pubat\.or\.th|openstreetmap\.org|webportal\.bangkok\.go\.th)$/.test(u.hostname)));
  console.log(origin, phone ? 'WebKit touch' : 'Chrome', live ? 'live' : 'saved and fixtures',
    'Bangkok paired histories, missing months, historical directory, survey bands, sales, visits and phone layout passed.');
} catch (error) {
  console.error('Last page:', page.url(), 'errors:', errors, 'requests:', scripts().map(u => u.pathname));
  if (process.env.FLOW_BKK_SCREEN) await page.screenshot({ path: process.env.FLOW_BKK_SCREEN + '-failure.png' }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
