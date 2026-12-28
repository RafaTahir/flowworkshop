import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { counters } from '../server/marketFeeds/aucklandCounters.js';

const api = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const phone = process.env.FLOW_ENGINE === 'webkit';
const timeout = Number(process.env.FLOW_BROWSER_TIMEOUT || 45000);
const live = process.env.FLOW_FEED_LIVE === '1';
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await (phone ? api.webkit.launch({ timeout }) :
  api.chromium.launch({ timeout, channel: process.env.FLOW_BROWSER_CHANNEL }));
const page = await browser.newPage({
  viewport: phone ? { width: 320, height: 740 } : { width: 1366, height: 840 },
  isMobile: phone, hasTouch: phone, reducedMotion: 'reduce', serviceWorkers: 'block',
});
const problems = [];
let requests = 0, chunks = 0;
page.setDefaultTimeout(timeout);
page.on('pageerror', e => problems.push(e.message));
page.on('request', r => {
  const u = new URL(r.url());
  if (u.pathname === '/api/auckland-footfall') requests++;
  if (/AucklandStreets.*\.(?:js|tsx)$/.test(u.pathname)) chunks++;
  if (['www.openstreetmap.org', 'heartofthecity.co.nz', 'www.hotcity.co.nz'].includes(u.hostname)) problems.push(u.hostname);
});
const root = page.locator('.nm-panel > .sx');
const tap = node => phone ? node.tap() : node.click();
const card = (element, i) => element.locator('.sx-cards button').nth(i);
const shot = async (element, label) => {
  if (process.env.FLOW_AKL_SCREEN) await element.screenshot({ path: process.env.FLOW_AKL_SCREEN + '-' + label + '.png' });
};
const fits = async panel => {
  const errors = await panel.evaluate(node => [node, ...node.querySelectorAll('button,a,summary,.sx-card,.sx-bars,.sx-row,.sx-list')]
    .filter(x => x.getClientRects().length && (x.scrollWidth > x.clientWidth + 1 ||
      (x.matches('button,summary,a') && x.getBoundingClientRect().height < 43.95)))
    .map(x => [x.outerHTML.slice(0,90), x.scrollWidth, x.clientWidth, x.getBoundingClientRect().height]));
  assert.deepEqual(errors, []);
};
const end = Date.now() - 3600000;
const fixture = {
  asOf: new Date(end).toISOString(),
  sites: counters.slice(0, 3).map(({ name, lat, lon }, i) => ({ name, lat, lon, count: i * 200 })),
  network: {
    starts: Array.from({ length: 6 }, (_, i) => new Date(end - (6 - i) * 3600000).toISOString()),
    channels: counters.map(({ code, name, lat, lon }, i) => ({
      code, name, ...(lat ? { point: [lat, lon] } : {}), counts: [i, 0, null, 12 + i, 101 + i, i * 200],
    })),
  },
};

try {
  if (!live) {
    let failed = false;
    await page.route('**/api/auckland-footfall', async route => {
      if (!failed) {
        failed = true;
        await route.fulfill({ status: 503, json: {} });
      } else await route.fulfill({ json: fixture });
    });
  }
  await page.goto(origin + '/cities/auckland#market-map', { waitUntil: 'domcontentloaded' });
  const toggle = root.locator('.sx-launch');
  await toggle.waitFor();
  assert.equal(requests, 0);
  assert.equal(chunks, 0);
  await tap(toggle);
  if (!live) await tap(root.getByRole('button', { name: 'Retry', exact: true }));
  await card(root, 0).waitFor();
  assert.equal(requests, live ? 1 : 2);
  assert.equal(chunks, 1);
  assert.deepEqual(await root.locator('.sx-name').allTextContents(), ['210 Queen Street', '107 Quay Street']);
  assert.equal(await root.locator('.mu-site').count(), 2);
  await fits(root);
  await shot(root, 'initial');
  if (!live) {
    assert.deepEqual(await root.locator('.sx-total strong').allTextContents(), ['200', '400']);
    await tap(root.locator('.sx-bars button').nth(2));
    assert.deepEqual(await root.locator('.sx-total strong').allTextContents(), ['No reading', 'No reading']);
    await fits(root);
    await tap(root.locator('.sx-bars button').nth(1));
    assert.deepEqual(await root.locator('.sx-total strong').allTextContents(), ['0', '0']);
    await tap(root.getByRole('button', { name: 'Latest hour', exact: true }));
    assert.deepEqual(await root.locator('.sx-total strong').allTextContents(), ['200', '400']);
  }
  await tap(card(root, 0));
  await tap(root.locator('.sx-picker summary').filter({ hasText: 'Quay Street' }));
  assert.ok(await root.locator('[data-counter=CL14]').isDisabled());
  await fits(root);
  await page.keyboard.press('Escape');
  assert.ok(await card(root, 0).evaluate(n => n === document.activeElement));
  await tap(card(root, 0));
  await tap(root.locator('.sx-picker summary').filter({ hasText: 'Queen Street' }));
  await shot(root, 'picker');
  await tap(root.locator('[data-counter=L1NS]'));
  assert.match(await root.locator('.sx-cards').innerText(), /No verified map pin/);
  assert.equal(await root.locator('.mu-site').count(), 1);
  await tap(root.locator('.sx-source summary'));
  await fits(root);
  assert.ok(await root.getByRole('link', { name: 'CC BY 4.0' }).isVisible());
  if (phone) await page.setViewportSize({ width: 375, height: 810 });
  else await page.setViewportSize({ width: 768, height: 940 });
  await fits(root);
  await tap(page.locator('.nm-field-open'));
  const dialog = page.locator('.ft-dialog[open]');
  const field = dialog.locator('.sx');
  await dialog.locator('.ft-reading').first().waitFor();
  assert.equal(await dialog.locator('.ft-reading').count(), 3);
  await tap(field.locator('.sx-launch'));
  await card(field, 0).waitFor();
  assert.equal(await field.locator('.sx-name').first().innerText(), '171 Queen St (NS)');
  await fits(field);
  await tap(card(field, 1));
  await tap(field.locator('.sx-picker summary').filter({ hasText: 'Queen Street' }));
  await tap(field.locator('[data-counter=CL3]'));
  assert.equal(await field.locator('.sx-name').last().innerText(), '45 Queen Street');
  await tap(dialog.getByRole('button', { name: 'Close field test' }));
  assert.equal(await root.locator('.sx-name').last().innerText(), '45 Queen Street');
  assert.equal(requests, live ? 1 : 2);
  assert.equal(chunks, 1);
  assert.deepEqual(problems, []);
  console.log(origin, phone ? 'WebKit touch' : 'Chrome', live ? 'production data' : 'fixtures',
    'Auckland comparison, separate channels, map links, touch sizes, keyboard and shared request passed.');
} catch (error) {
  console.error(page.url(), problems, requests, chunks);
  if (process.env.FLOW_AKL_SCREEN) await page.screenshot({ path: process.env.FLOW_AKL_SCREEN + '-failure.png' }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
