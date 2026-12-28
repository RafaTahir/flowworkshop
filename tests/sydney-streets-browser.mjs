// Run against a local Vite build or the production domain with FLOW_TEST_URL.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import data from '../src/features/cities/localMarkets/sydneyStreets.json' with { type: 'json' };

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
const scripts = () => requests.filter(url => /SydneyStreets.*\.(?:js|tsx)$/i.test(url.pathname));
const shot = async (panel, label) => {
  const prefix = process.env.FLOW_SYD_SCREEN;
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
  await page.goto(origin + '/cities/london#market-map', { waitUntil: 'domcontentloaded' });
  await page.locator('.nm-panel .mu-toggle').waitFor();
  assert.equal(await page.locator('.sx-launch').count(), 0);
  assert.equal(scripts().length, 0);
  await page.goto(origin + '/cities/sydney#market-map', { waitUntil: 'domcontentloaded' });
  await toggle.waitFor();
  assert.equal(scripts().length, 0);
  await press(toggle);
  await card(root, 0).waitFor();
  assert.equal(scripts().length, 1);
  assert.ok(!requests.some(u => u.pathname === '/api/market-activity'));
  await fits(root);
  await amounts(root, ['51,504', '63,924']);
  assert.equal(await root.locator('.sx-dots circle').count(), 115);
  assert.equal(await root.locator('.sx-map [data-series] text').count(), 2);
  assert.equal(await root.locator('.sx-bars button').count(), 6);
  assert.equal(await root.locator('.sx-bars button').nth(2).locator('[data-series=B] i i').evaluate(n => n.style.width), '100%');
  assert.ok((await root.locator('.sx-map .mu-site').first().getAttribute('href')).includes('mlat=-33.870168&mlon=151.208257'));
  await shot(root, 'initial');
  if (!phone) {
    await page.setViewportSize({ width: 768, height: 900 });
    await fits(root);
    await shot(root, 'tablet');
    await page.setViewportSize({ width: 1366, height: 850 });
  }
  await press(root.locator('.sx-bars button').nth(2));
  await amounts(root, ['17,166', '25,968']);
  await press(root.locator('.sx-table summary'));
  assert.equal(await root.locator('tbody tr').count(), 18);
  assert.equal(await root.locator('tr[data-highlight=true]').count(), 3);
  assert.deepEqual(await root.locator('tbody tr').nth(7).locator('td').allTextContents(), ['6,078', '10,584']);
  await fits(root);
  await press(root.locator('.sx-table summary'));
  await clickText(root, 'Weekend');
  await amounts(root, ['14,064', '14,274']);
  await clickText(root, 'Mar 2026');
  await amounts(root, ['16,452', '14,178']);
  await clickText(root, 'Full day');
  await amounts(root, ['59,502', '75,204']);
  await clickText(root, 'Weekday');
  await amounts(root, ['48,982', '45,750']);
  await clickText(root, 'Oct 2026');
  await press(root.locator('.sx-source summary'));
  assert.deepEqual(await root.locator('.sx-source a').evaluateAll(links => links.map(link => link.href)),
    [data.method, ...Object.values(data.links), data.licence]);
  await fits(root);
  await press(root.locator('.sx-source summary'));
  if (phone) await page.setViewportSize({ width: 375, height: 812 });
  await fits(root);
  await shot(root, 'cards');
  await card(root, 0).focus();
  await page.keyboard.press('Enter');
  await root.locator('.sx-picker').waitFor();
  assert.equal(await root.locator('.sx-areas button').count(), 12);
  await fits(root);
  await shot(root, 'picker');
  await press(root.locator('[data-area=HR]'));
  assert.equal(await root.locator('.sx-list button').count(), 35);
  assert.ok(await root.locator('[data-site="38"]').isDisabled());
  await fits(root);
  await page.keyboard.press('Escape');
  assert.ok(await root.locator('[data-area=HR]').evaluate(n => n === document.activeElement));
  await page.keyboard.press('Escape');
  assert.ok(await card(root, 0).evaluate(n => n === document.activeElement));
  await press(card(root, 0));
  await press(root.locator('[data-area=HM]'));
  await press(root.locator('[data-site="105"]'));
  await amounts(root, ['88,134', '63,924']);
  await press(card(root, 1));
  await press(root.locator('[data-area=unmapped]'));
  assert.equal(await root.locator('.sx-list button').count(), 10);
  await press(root.locator('[data-site="123"]'));
  assert.equal(await root.locator('.sx-map a').count(), 1);
  assert.match(await root.locator('.sx-map').innerText(), /No map pin/);
  await press(toggle);
  await press(toggle);
  assert.equal(await root.locator('.sx-name').last().innerText(), 'Bourke Street');
  const dialog = page.locator('.ft-dialog[open]');
  await press(page.locator('.nm-field-open'));
  await dialog.locator('.sx-launch').waitFor();
  await press(dialog.locator('.sx-launch'));
  const field = dialog.locator('.sx');
  await card(field, 0).waitFor();
  assert.match(await dialog.locator('.ft-context').innerText(), /excluded from your results/);
  assert.deepEqual(await field.locator('.sx-name').allTextContents(), ['George Street', 'Bourke Street']);
  await fits(field);
  await press(card(field, 0));
  await page.keyboard.press('Escape');
  assert.ok(await dialog.isVisible());
  await press(card(field, 0));
  await press(field.locator('[data-area=unmapped]'));
  await press(field.locator('[data-site="132"]'));
  assert.equal(await field.locator('.sx-map a, .sx-map > svg').count(), 0);
  assert.match(await field.locator('.sx-map').innerText(), /Street descriptions only/);
  await fits(field);
  await clickText(dialog, 'Close field test');
  assert.equal(await root.locator('.sx-name').first().innerText(), 'Hunter Street');
  assert.equal(scripts().length, 1);
  assert.ok(!requests.some(u => /(?:openstreetmap\.org|arcgis\.com)$/.test(u.hostname)));
  assert.deepEqual(errors, []);
  console.log(origin, phone ? 'WebKit touch at 320/375' : 'Chrome desktop/tablet',
    'Sydney guide, chart, map, keyboard, field handoff, lazy load and source links passed.');
} catch (error) {
  console.error('Last page:', page.url(), 'errors:', errors, 'requests:', scripts().map(u => u.pathname));
  if (process.env.FLOW_SYD_SCREEN) await page.screenshot({ path: process.env.FLOW_SYD_SCREEN + '-failure.png' }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
