// Run against a local Vite build or the production domain with FLOW_TEST_URL.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { areas, areaView, latest, sources } from '../src/features/cities/localMarkets/sanFranciscoCommerce.ts';
import { pairPath } from '../src/features/cities/localMarkets/pairSelection.ts';
import { markets } from '../src/features/cities/localMarkets/data.ts';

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
const scripts = () => requests.filter(url => /SanFranciscoAreas.*\.(?:js|tsx)$/i.test(url.pathname));
const shot = async (panel, label) => {
  const prefix = process.env.FLOW_SF_SCREEN;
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

const find = name => areas.find(a => a.name === name);
const index = name => markets['san-francisco'].places.findIndex(row => row[0] === name);
const visit = async (first, second) => {
  await page.goto(origin + pairPath({ city: 'san-francisco', first: index(first), second: index(second) }),
    { waitUntil: 'domcontentloaded' });
  await toggle.waitFor();
  await press(toggle);
  await card(root, 0).waitFor();
};
const groups = areaView([find('Mission').id, find('Marina').id], latest - 2, null).groups;
const choose = async (panel, side, name) => {
  await press(card(panel, side));
  const group = groups.find(g => g.sites.some(s => s.name === name));
  await press(panel.locator('[data-area="' + group.code + '"]'));
  await press(panel.locator('[data-site="' + find(name).id + '"]'));
  assert.ok(await card(panel, side).evaluate(el => el === document.activeElement));
};

try {
  if (!process.env.FLOW_FEED_LIVE) await page.route('**/api/sf-meter-payments', r => r.fulfill({ status: 503, json: {} }));
  await page.goto(origin + pairPath({ city: 'san-francisco', first: index('Mission'), second: index('Marina') }),
    { waitUntil: 'domcontentloaded' });
  await toggle.waitFor();
  assert.equal(scripts().length, 0);
  assert.match(await toggle.innerText(), /Compare local trade/);
  await press(toggle);
  await card(root, 0).waitFor();
  assert.equal(scripts().length, 1);
  assert.ok(!requests.some(u => u.pathname === '/api/sf-meter-payments'));
  await fits(root);
  await amounts(root, ['$3.85M', '$1.94M']);
  assert.deepEqual(await root.locator('.sx-name').allTextContents(), ['Mission', 'Marina']);
  assert.equal(await root.locator('.sx-land path').count(), 41);
  assert.equal(await root.locator('.sx-land [data-series]').count(), 2);
  assert.equal(await root.locator('.sx-bars button').count(), 8);
  assert.match(await card(root, 0).innerText(), /\+5\.2% vs Q2 2025/);
  await shot(root, 'quarter');
  await press(root.locator('.sx-bars button').nth(5));
  await press(root.locator('.sx-table summary'));
  assert.equal(await root.locator('tbody tr').count(), 8);
  assert.deepEqual(await root.locator('tr[data-highlight=true] td').allTextContents(), ['$4,189,620.11', '$1,703,500.91']);
  await press(root.locator('.sx-source summary'));
  assert.deepEqual(await root.locator('.sx-source a').evaluateAll(nodes => nodes.map(a => a.href).sort()), Object.values(sources).sort());
  await fits(root);
  await shot(root, 'table');
  await press(card(root, 0));
  for (const group of groups) {
    const target = root.locator('[data-area="' + group.code + '"]');
    await press(target);
    assert.equal(await root.locator('[data-site]').count(), group.sites.length);
    const order = group.sites.slice().sort((a, b) => (b.value ?? -1) - (a.value ?? -1) || a.id - b.id);
    const ids = await root.locator('[data-site]').evaluateAll(nodes => nodes.map(el => Number(el.dataset.site)));
    assert.deepEqual(ids, order.map(s => s.id));
    await fits(root);
    await page.keyboard.press('Escape');
    assert.ok(await target.evaluate(el => el === document.activeElement));
  }
  await page.keyboard.press('Escape');
  await choose(root, 0, 'Lincoln Park');
  await choose(root, 1, 'McLaren Park');
  await amounts(root, ['No data', 'No data']);
  assert.equal(await root.locator('.sx-bars i i').count(), 0);
  await fits(root);
  await clickText(root, 'Reset areas');

  await clickText(root, 'Business mix');
  await amounts(root, ['467','181']);
  assert.equal(await root.locator('.sf-sectors button').count(), 6);
  assert.match(await card(root, 0).innerText(), /5,384 of 7,884 locations classified/);
  await press(root.locator('.sx-table summary'));
  assert.deepEqual(await root.locator('tbody tr').last().locator('td').allTextContents(), ['7,884', '3,364']);
  await fits(root);
  await shot(root, 'industry');
  await clickText(root, 'See all industries');
  assert.equal(await root.locator('.sf-sectors button').count(), 22);
  await press(root.locator('.sf-sectors button').filter({ hasText: 'Retail' }));
  await amounts(root, ['418', '118']);
  await fits(root);
  await page.setViewportSize(phone ? { width: 375, height: 812 } : { width: 768, height: 960 });
  await choose(root, 0, 'Financial District/South Beach');
  await choose(root, 1, 'Oceanview/Merced/Ingleside');
  await fits(root);
  await press(page.locator('.nm-field-open'));
  const dialog = page.locator('.ft-dialog[open]');
  const field = dialog.locator('.sx');
  await press(field.locator('.sx-launch'));
  await card(field, 0).waitFor();
  assert.deepEqual(await field.locator('.sx-name').allTextContents(), ['Financial District/South Beach', 'Oceanview/Merced/Ingleside']);
  assert.match(await field.locator('.sx-caption').innerText(), /Retail/);
  assert.match(await dialog.locator('.ft-context').innerText(), /excluded from your results/);
  await fits(field);
  await choose(field, 1, 'Chinatown');
  await clickText(dialog, 'Close field test');
  await amounts(root, ['357', '250']);
  await clickText(root, 'Sales tax');
  assert.match(await root.locator('.sx-caption').innerText(), /Q4 2025/);
  await visit('Marina', 'Cow Hollow');
  assert.match(await root.locator('.sf-scope').innerText(), /share Marina/);
  assert.deepEqual(await root.locator('.sx-name').allTextContents(), ['Marina', 'Mission']);
  await visit('North Beach', 'Chinatown');
  assert.match(await root.locator('.sf-scope').innerText(), /Chinatown side/);
  await amounts(root, ['$1.47M', '$1.28M']);
  await fits(root);
  assert.ok(!requests.some(u => /(?:data\.sf\.gov|census\.gov)$/.test(u.hostname)));
  assert.ok(!requests.some(u => /(?:Sydney|Auckland|NewYork|Berlin)Streets.*\.(?:js|tsx)$/i.test(u.pathname)));
  assert.deepEqual(errors, []);
  console.log(origin, phone ? 'WebKit touch at 320/375' : 'Chrome desktop/tablet',
    'San Francisco · 41 areas, eight quarters, 22 industry rows, missing totals, map and field controls passed.');
} catch (error) {
  console.error('Last page:', page.url(), 'errors:', errors, 'requests:', scripts().map(u => u.pathname));
  if (process.env.FLOW_SF_SCREEN) await page.screenshot({ path: process.env.FLOW_SF_SCREEN + '-failure.png' }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
