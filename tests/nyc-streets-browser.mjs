// Run against a local Vite build or the production domain with FLOW_TEST_URL.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { groups, links } from '../src/features/cities/localMarkets/nycTraffic.ts';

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
const scripts = () => requests.filter(url => /NewYorkStreets.*\.(?:js|tsx)$/i.test(url.pathname));
const shot = async (panel, label) => {
  const prefix = process.env.FLOW_NYC_SCREEN;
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

try {
  // This comparison works even when the separate transit report is offline.
  if (!process.env.FLOW_FEED_LIVE) await page.route('**/api/nyc-entries', r => r.fulfill({ status: 503, json: {} }));
  await page.goto(origin + '/cities/new-york#market-map', { waitUntil: 'domcontentloaded' });
  await toggle.waitFor();
  assert.equal(scripts().length, 0);
  await press(toggle);
  await card(root, 0).waitFor();
  assert.equal(scripts().length, 1);
  assert.ok(!requests.some(u => u.pathname === '/api/nyc-entries'));
  await fits(root);
  await amounts(root, ['7,668', '7,469']);
  assert.deepEqual(await root.locator('.sx-name').allTextContents(), ['Wall Street', 'Fulton Street']);
  assert.equal(await root.locator('.sx-dots circle').count(), 113);
  assert.equal(await root.locator('.sx-map [data-series] text').count(), 2);
  assert.equal(await root.locator('.sx-land [data-active=true]').count(), 1);
  assert.equal(await root.locator('.sx-bars button').count(), 3);
  const evening = root.locator('.sx-bars button').nth(1);
  assert.match(await evening.getAttribute('aria-label'), /16:00–19:00 · A 2,556 · B 2,490 per hour/);
  assert.equal(await evening.locator('[data-series=A] i i').evaluate(n => n.style.width), '100%');
  assert.ok((await root.locator('.sx-map .mu-site').first().getAttribute('href')).includes('mlat=40.7073354&mlon=-74.0109865'));
  await shot(root, 'initial');
  await press(root.locator('.sx-bars button').nth(2));
  await amounts(root, ['5,044', '4,188']);
  await clickText(root, 'May 2026');
  await amounts(root, ['4,818', '3,910']);
  await press(root.locator('.sx-table summary'));
  assert.equal(await root.locator('tbody tr').count(), 6);
  assert.deepEqual(await root.locator('tr[data-highlight=true] td').allTextContents(), ['4,818', '3,910']);
  await press(root.locator('.sx-source summary'));
  assert.deepEqual(await root.locator('.sx-source a').evaluateAll(nodes => nodes.map(a => a.href).sort()),
    Object.values(links).sort());
  await fits(root);
  await shot(root, 'totals');

  // Open every group from the real guide, including both sets of bridges.
  await press(card(root, 0));
  for (const group of groups) {
    const target = root.locator('[data-area="' + group.code + '"]');
    await press(target);
    const records = root.locator('[data-site]');
    assert.equal(await records.count(), group.sites.length);
    const order = group.sites.slice().sort((a, b) => (b.counts[2] ?? -1) - (a.counts[2] ?? -1) || a.id - b.id);
    assert.deepEqual(await records.evaluateAll(list => list.map(item => Number(item.dataset.site))), order.map(s => s.id));
    if (group.code === 'manhattan') assert.ok(await root.locator('[data-site="47"]').isDisabled());
    await fits(root);
    await page.keyboard.press('Escape');
    assert.ok(await target.evaluate(el => el === document.activeElement));
  }
  await page.keyboard.press('Escape');
  assert.ok(await card(root, 0).evaluate(el => el === document.activeElement));
  const choose = async (panel, i, group, site) => {
    await press(card(panel, i));
    await press(panel.locator('[data-area="' + group + '"]'));
    await press(panel.locator('[data-site="' + site + '"]'));
  };
  await choose(root, 0, 'brooklyn', 26);
  await choose(root, 1, 'staten-island', 99);
  await amounts(root, ['No count', '47']);
  assert.equal(await root.locator('.sx-map .mu-site').count(), 1);
  assert.equal(await root.locator('.sx-bars [data-series=A] i i').count(), 0);
  assert.match(await root.locator('.sx-map').innerText(), /No map pin/);
  await fits(root);
  await shot(root, 'missing');
  await page.setViewportSize(phone ? { width: 375, height: 812 } : { width: 768, height: 960 });
  await choose(root, 0, 'east-river-bridges', 101);
  await choose(root, 1, 'harlem-river-bridges', 114);
  await fits(root);
  await amounts(root, ['3,463', '266']);
  await press(toggle);
  await press(toggle);
  await amounts(root, ['3,463', '266']);

  await press(page.locator('.nm-field-open'));
  const dialog = page.locator('.ft-dialog[open]');
  const field = dialog.locator('.sx');
  await press(field.locator('.sx-launch'));
  await card(field, 0).waitFor();
  await amounts(field, ['3,463', '266']);
  assert.match(await dialog.locator('.ft-context').innerText(), /excluded from your results/);
  await fits(field);
  await press(card(field, 0));
  await page.keyboard.press('Escape');
  assert.ok(await dialog.isVisible());
  await choose(field, 1, 'queens', 83);
  await clickText(dialog, 'Close field test');
  await amounts(root, ['3,463', '106']);
  assert.equal(scripts().length, 1);
  assert.ok(!requests.some(u => /(?:openstreetmap\.org|data\.cityofnewyork\.us|nyc\.gov)$/.test(u.hostname)));
  assert.ok(!requests.some(u => /(?:Sydney|Auckland)Streets.*\.(?:js|tsx)$/i.test(u.pathname)));
  assert.deepEqual(errors, []);
  console.log(origin, phone ? 'WebKit touch at 320/375' : 'Chrome desktop/tablet',
    'All five NYC boroughs, bridge paths, keyboard, rates, missing readings, map pins and shared field view passed.');
} catch (error) {
  console.error('Last page:', page.url(), 'errors:', errors, 'requests:', scripts().map(u => u.pathname));
  if (process.env.FLOW_NYC_SCREEN) await page.screenshot({ path: process.env.FLOW_NYC_SCREEN + '-failure.png' }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
