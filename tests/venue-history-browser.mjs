// Run against a local Vite build or the production domain with FLOW_TEST_URL.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { pairPath } from '../src/features/cities/localMarkets/pairSelection.ts';
import { markets } from '../src/features/cities/localMarkets/data.ts';
import { studies, displayReading, startingPair } from '../src/features/cities/localMarkets/venueHistory.ts';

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
const scripts = () => requests.filter(url => /VenueHistory.*\.(?:js|tsx)$/i.test(url.pathname));
const press = locator => phone ? locator.tap() : locator.click();
const capture = async (panel, suffix) => {
  if (process.env.FLOW_HISTORY_SCREEN) await panel.screenshot({ path: process.env.FLOW_HISTORY_SCREEN + '-' + suffix + '.png' });
};
const live = process.env.FLOW_FEED_LIVE === '1';
const guide = page.locator('.nm-panel .mu');
const expand = async context => {
  const panel = context.locator('.mu-history-study');
  await press(panel.locator('summary'));
  await panel.locator('.vh-body').waitFor();
  return panel;
};
const fits = async panel => {
  const bad = await panel.evaluate(el => [el, ...el.querySelectorAll('button,summary,a,.vh,.vh-pair,.vh-body,td,th,strong')]
    .filter(x => x.clientWidth && (x.scrollWidth > x.clientWidth + 1 ||
      (x.matches('button,summary,a') && x.getBoundingClientRect().height < 43.9)))
    .map(x => [x.outerHTML.slice(0, 68), x.clientWidth, x.scrollWidth, x.getBoundingClientRect().height]));
  assert.deepEqual(bad, []);
  assert.ok(await panel.evaluate(el => el.getBoundingClientRect().right <= innerWidth + 1));
};
const button = (context, name) => context.getByRole('button', { name, exact: true });
const expected = async (panel, city, pair, view) => {
  const example = studies[city], metric = example.measures[view];
  const show = value => displayReading(city, value);
  await panel.locator('h5').filter({ hasText: metric.unit }).waitFor();
  const [rows, widths, labels] = await panel.evaluate(root => [
    [...root.querySelectorAll('tbody tr')].map(r => [...r.children].map(c => c.textContent)),
    [...root.querySelectorAll('td')].map(cell => cell.querySelector('i')?.style.width ?? null),
    [...root.querySelectorAll('.vh-pair button')].map(node => node.getAttribute('aria-label')),
  ]);
  assert.deepEqual(rows, example.years.map((year, i) => [String(year), ...pair.map(id => show(metric.history[id][i]))]));
  for (const [i, id] of pair.entries()) assert.ok(labels[i].includes(example.sites[id].name));
  const top = Math.max(...pair.flatMap(n => metric.history[n]));
  widths.forEach((width, i) => {
    const n = metric.history[pair[i%2]][Math.floor(i/2)];
    if (n === null) return assert.equal(width, null);
    assert.ok(Math.abs(parseFloat(width) - 100 * n / top) < .001);
  });
  assert.deepEqual(await panel.locator('.vh-links a').evaluateAll(links => links.map(a => a.href)),
    example.sources.map(([, url]) => new URL(url).href));
  await fits(panel);
};
const scenarios = [
  ['ho-chi-minh-city', 0, 1],
  ['lagos', ...['Ikota', 'Festac'].map(area => markets.lagos.places.findIndex(p => p[0] === area))],
  ['nairobi', 0, 1],
];
const focused = node => node.evaluate(el => el === document.activeElement);

try {
  if (!live) await page.route('**/api/market-*', route => {
    const url = new URL(route.request().url()), city = url.searchParams.get('city');
    if (url.pathname === '/api/market-activity' && scenarios.some(test => test[0] === city)) {
      if (city === 'nairobi') return route.fulfill({ status: 503, json: {} });
      const sample = JSON.parse(readFileSync(new URL('../src/features/cities/localMarkets/venueSamples/' + city + '.json',
        import.meta.url), 'utf8'));
      return route.fulfill({ json: sample });
    }
    return route.fulfill({ json: { city, checked: new Date().toISOString(), series: [] } });
  });
  for (const [city, first, second] of scenarios) {
    const sources = studies[city], places = markets[city].places;
    const before = scripts().length;
    const initial = startingPair(city, [places[first][0], places[second][0]]);
    await page.goto(origin + pairPath({ city, first, second }), { waitUntil: 'domcontentloaded' });
    await press(guide.locator('.mu-toggle'));
    await guide.locator('.mu-scope').getByText(!live && city === 'nairobi' ? /^Saved/ : /^Checked/).waitFor();
    assert.equal(scripts().length, before, 'comparison should not preload');
    const panel = await expand(guide);
    await expected(panel, city, initial, 0);
    const triggers = panel.locator('.vh-pair button');
    await press(triggers.first());
    const list = panel.locator('.vh-list button');
    await list.first().waitFor();
    assert.equal(await list.count(), sources.sites.length);
    assert.ok(await focused(panel.locator('.vh-back')));
    await fits(panel);
    await page.keyboard.press('Escape');
    await triggers.first().waitFor();
    assert.ok(await focused(triggers.first()));
    await press(triggers.first());
    const replacement = city === 'ho-chi-minh-city' ? 2 : city === 'nairobi' ? 4 : 0;
    await press(list.nth(replacement));
    const ids = [replacement, initial[1]];
    await expected(panel, city, ids, 0);
    assert.ok(await focused(triggers.first()));
    if (city === 'nairobi') {
      assert.equal(await panel.locator('td[aria-label="No published count"]').count(), 3);
      assert.match(await panel.innerText(), /provisional/);
    } else if (city === 'ho-chi-minh-city') {
      assert.match(await panel.innerText(), /157,000/);
      assert.match(await panel.innerText(), /156,000/);
    }
    await capture(panel, city + '-visits');
    if (city !== 'nairobi') {
      await press(button(guide.locator('.mu-tabs').first(), 'Spending'));
      await expected(panel, city, ids, 1);
      if (city === 'ho-chi-minh-city') assert.match(await panel.innerText(), /48,006/);
      await capture(panel, city + '-receipts');
      for (const [i, metric] of sources.measures.entries()) {
        await press(button(panel, metric.label));
        await expected(panel, city, ids, i);
      }
    }
    await press(triggers.first());
    await press(list.nth(ids[1]));
    await expected(panel, city, [...ids].reverse(), sources.measures.length - 1);
    await page.setViewportSize(phone ? { width: 375, height: 812 } : { width: 810, height: 820 });
    await fits(panel);
    if (city === 'lagos') {
      await press(page.locator('.nm-field-open'));
      const field = page.locator('.ft-dialog[open] .ft-context .mu');
      await press(field.locator('.mu-toggle'));
      const fieldPanel = await expand(field);
      await expected(fieldPanel, city, initial, 0);
      await press(button(page.locator('.ft-dialog[open]'), 'Close field test'));
    }
    await page.setViewportSize(phone ? { width: 320, height: 720 } : { width: 1366, height: 850 });
    console.log(city, 'all series, selection, swap, links, keyboard and layout passed');
  }
  assert.deepEqual(errors, []);
  assert.ok(!requests.some(url => /fliphtml5\.com$|knbs\.or\.ke$|hochiminhcity\.gov\.vn$/.test(url.hostname)));
  console.log(origin, phone ? 'WebKit touch' : 'Chrome', live ? 'live' : 'fixtures and saved', 'venue comparisons passed');
} catch (error) {
  console.error('Last page', page.url(), 'errors', errors, 'scripts', scripts().map(u => u.pathname));
  if (process.env.FLOW_HISTORY_SCREEN)
    await page.screenshot({ path: process.env.FLOW_HISTORY_SCREEN + '-failure.png' }).catch(() => {});
  throw error;
} finally { await browser.close(); }
