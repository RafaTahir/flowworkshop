// Run against a local Vite build or the production domain with FLOW_TEST_URL.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { comparison, dayView, sites, dateLabel, links } from '../src/features/cities/localMarkets/berlinTraffic.ts';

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
const scripts = () => requests.filter(url => /BerlinStreets.*\.(?:js|tsx)$/i.test(url.pathname));
const shot = async (panel, label) => {
  const prefix = process.env.FLOW_BER_SCREEN;
  if (prefix) await panel.screenshot({ path: prefix + '-' + label + '.png', animations: 'disabled' });
};
const press = locator => phone ? locator.tap() : locator.click();
const fits = async panel => {
  const issues = await panel.evaluate(node => {
    const all = [node, ...node.querySelectorAll('button,summary,a,table,.sx-visual,.sx-map,.sx-cards,.sx-table,.sx-areas,.sx-list')];
    return all.filter(item => item.getClientRects().length && (item.scrollWidth > item.clientWidth + 1 ||
      (item.matches('button,summary,a') && item.getBoundingClientRect().height < 43.95)))
      .map(item => [item.outerHTML.slice(0, 100), item.clientWidth, item.scrollWidth, item.getBoundingClientRect().height]);
  });
  assert.deepEqual(issues, []);
};
const root = page.locator('.nm-panel > .sx');
const toggle = root.locator('.sx-launch');
const card = (panel, i) => panel.locator('.sx-cards button').nth(i);
const clickText = (panel, text) => press(panel.getByRole('button', { name: text, exact: true }));
const amounts = async (panel, expected) => assert.deepEqual(await panel.locator('.sx-total strong').allTextContents(), expected);

const endpoint = '/api/berlin-footfall';
const live = process.env.FLOW_FEED_LIVE === '1';
const calls = () => requests.filter(url => url.pathname === endpoint).length;
const number = new Intl.NumberFormat('en-GB').format;
const show = n => n === null ? 'No count' : number(n);
const names = list => list.map(s => s.name);
const ids = [9000009135, 9000008993, 9000001833];
function sample() {
  const hour = 3600000;
  const formatter = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hourCycle: 'h23', hour: '2-digit' });
  const starts = [];
  for (let time = Math.floor(Date.now() / hour) * hour - hour; starts.length < 7; time -= hour) {
    if (formatter.format(time) === '12') starts.unshift(new Date(time).toISOString());
  }
  const channels = sites.map(({ id }, i) => ({ id, counts: starts.map((_, j) => (i + j) * 9) }));
  channels[0].counts[2] = 0;
  channels.find(c => c.id === ids[0]).counts[2] = null;
  channels.find(c => c.id === ids[1]).counts[6] = null;
  const ending = i => new Date(Date.parse(starts[i]) + hour).toISOString();
  return { asOf: ending(5), network: { starts, channels, asOf: ending(6) }, sites: ids.map(id => {
    const { name, point } = sites.find(s => s.id === id);
    return { name: name + ' · Reference', lat: point[0], lon: point[1], count: channels.find(c => c.id === id).counts[5] };
  }) };
}
const choose = async (panel, side, site) => {
  await press(card(panel, side));
  await press(panel.locator('[data-area="' + site.district + '"]'));
  await press(panel.locator('[data-site="' + site.id + '"]'));
  assert.ok(await card(panel, side).evaluate(el => el === document.activeElement));
};

try {
  let response;
  let attempt = 0, mode = 'complete';
  if (!live) await page.route('**' + endpoint, async route => {
    if (attempt++ === 0) return route.fulfill({ status: 503, json: {} });
    const json = sample();
    if (mode === 'limited') delete json.network;
    if (mode === 'network') { json.sites = []; json.asOf = json.network.asOf; }
    await route.fulfill({ json });
  });
  page.on('response', res => {
    if (new URL(res.url()).pathname === endpoint && res.ok()) response = res;
  });
  const open = async () => {
    // Same-fragment navigation can reuse the open panel and its cached
    // payload. Each failure scenario needs a new page and a fresh request.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await toggle.waitFor();
    await press(toggle);
  };
  await page.goto(origin + '/cities/berlin#market-map', { waitUntil: 'domcontentloaded' });
  await toggle.waitFor();
  assert.equal(scripts().length, 0);
  assert.equal(calls(), 0);
  await press(toggle);
  if (!live) await clickText(root, 'Retry');
  await card(root, 0).waitFor();
  assert.equal(scripts().length, 1);
  assert.equal(calls(), live ? 1 : 2);
  const payload = await response.json();
  const network = comparison(payload);
  assert.equal(network.limited, false);
  const { pair, available, groups } = dayView(network, [], null);
  assert.equal(network.channels.length, 34);
  assert.deepEqual(await root.locator('.sx-name').allTextContents(), names(pair));
  await amounts(root, pair.map(s => show(s.counts[6])));
  assert.match(await root.locator('.sx-date').innerText(), new RegExp(available + ' of 34'));
  assert.ok((await root.locator('.sx-caption').innerText()).includes(dateLabel(network.starts[6])));
  assert.equal(await root.locator('.sx-map .sx-dots circle').count(), 34);
  assert.equal(await root.locator('.sx-map .sx-land path').count(), 97);
  assert.equal(await root.locator('.sx-map [data-series] text').count(), 2);
  assert.equal(await root.locator('.sx-bars button').count(), 7);
  await fits(root);
  await shot(root, 'initial');
  await press(root.locator('.sx-bars button').nth(2));
  await amounts(root, pair.map(s => show(s.counts[2])));
  await press(root.locator('.sx-table summary'));
  await press(root.locator('.sx-source summary'));
  assert.equal(await root.locator('tbody tr').count(), 7);
  assert.deepEqual(await root.locator('tr[data-highlight=true] td').allTextContents(), pair.map(s => show(s.counts[2])));
  assert.deepEqual(await root.locator('.sx-source a').evaluateAll(nodes => nodes.map(a => a.href).sort()),
    Object.values(links).sort());
  await fits(root);
  await shot(root, 'table');
  await clickText(root, 'Latest day');
  await press(card(root, 0));
  assert.equal(await root.locator('[data-area]').count(), 9);
  await fits(root);
  await shot(root, 'districts');
  for (const group of groups) {
    const button = root.locator('[data-area="' + group.code + '"]');
    await press(button);
    const order = group.sites.slice().sort((a, b) => (b.counts[6] ?? -1) - (a.counts[6] ?? -1) || a.id - b.id);
    assert.deepEqual(await root.locator('[data-site]').evaluateAll(rows => rows.map(el => Number(el.dataset.site))),
      order.map(s => s.id));
    if (group.name === pair[1].district) assert.ok(await root.locator('[data-site="' + pair[1].id + '"]').isDisabled());
    await fits(root);
    await page.keyboard.press('Escape');
    assert.ok(await button.evaluate(el => el === document.activeElement));
  }
  await page.keyboard.press('Escape');
  assert.ok(await card(root, 0).evaluate(el => el === document.activeElement));

  await page.setViewportSize(phone ? { width: 375, height: 812 } : { width: 768, height: 960 });
  const other = network.channels.find(s => s.id === ids[2]);
  if (!pair.includes(other)) await choose(root, 0, other);
  assert.match(await root.locator('.sx-cards').innerText(), /Street name uncertain/);
  assert.doesNotMatch(await root.locator('.sx-cards').innerText(), /Nipkowstraße/);
  await press(root.locator('.sx-bars button').nth(4));
  await fits(root);
  const selected = await root.locator('.sx-name').allTextContents();
  await press(toggle);
  await press(toggle);
  assert.deepEqual(await root.locator('.sx-name').allTextContents(), selected);

  await press(page.locator('.nm-field-open'));
  const dialog = page.locator('.ft-dialog[open]');
  const field = dialog.locator('.sx');
  await press(field.locator('.sx-launch'));
  await card(field, 0).waitFor();
  assert.deepEqual(await field.locator('.sx-name').allTextContents(), selected);
  assert.equal(await field.locator('.sx-bars button').nth(4).getAttribute('aria-pressed'), 'true');
  assert.equal(await dialog.locator('.ft-reading').count(), payload.sites.length);
  assert.match(await dialog.locator('.ft-context').innerText(), /excluded from your results/);
  const alternative = network.channels.find(s => !selected.includes(s.name));
  await choose(field, 1, alternative);
  await fits(field);
  await clickText(dialog, 'Close field test');
  assert.equal(await root.locator('.sx-name').nth(1).innerText(), alternative.name);
  assert.equal(calls(), live ? 1 : 2);
  if (!live) {
    mode = 'limited';
    await open();
    await card(root, 0).waitFor();
    assert.equal(await root.locator('.sx-bars button').count(), 1);
    assert.equal(await root.locator('.sx-dots circle').count(), 3);
    assert.match(await root.locator('.sx-notice').innerText(), /three reference streets/);
    await fits(root);
    mode = 'network';
    await open();
    await card(root, 0).waitFor();
    await press(page.locator('.nm-field-open'));
    await dialog.locator('.ft-public').getByText(/No shared noon reading/).waitFor();
    assert.equal(await dialog.locator('.ft-reading').count(), 0);
    await press(field.locator('.sx-launch'));
    await card(field, 0).waitFor();
    assert.equal(await field.locator('.sx-bars button').count(), 7);
  }
  assert.ok(!requests.some(u => /(?:openstreetmap\.org|berlin-zaehlt\.de|gdi\.berlin\.de)$/.test(u.hostname)));
  assert.ok(!requests.some(u => /(?:Sydney|Auckland|NewYork)Streets.*\.(?:js|tsx)$/i.test(u.pathname)));
  assert.deepEqual(errors, []);
  console.log(origin, phone ? 'WebKit touch at 320/375' : 'Chrome desktop/tablet', live ? 'live feed' : 'fixtures',
    'Berlin · 34 segments, 9 boroughs, keyboard, map, field sharing and daily table passed.', network.asOf ?? network.starts[6], available);
} catch (error) {
  console.error('Last page:', page.url(), 'errors:', errors, 'requests:', scripts().map(u => u.pathname));
  if (process.env.FLOW_BER_SCREEN) await page.screenshot({ path: process.env.FLOW_BER_SCREEN + '-failure.png' }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
