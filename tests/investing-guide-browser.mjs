/** Verify investing guide navigation and product disclosures against a running Flow preview. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const guide = origin + '/nyc/investing';
const canonical = 'https://flowworkshop.vercel.app/nyc/investing';
const sections = { Products: 'fi-products', 'NYC demand': 'fi-demand', 'Launch checks': 'fi-checks' };
const zoyaPrice = '$9.99 or $14.99 for one month';
const zoyaSummary = 'Stock status is free. Pro adds screening reports and alerts when a status changes.';
const storeUrl = 'https://apps.apple.com/us/app/zoya-halal-investing-app/id1447547610';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

function nav(page) {
  return page.getByRole('navigation', { name: 'In this guide', exact: true });
}

function cards(page) {
  return page.getByRole('list', { name: 'Product comparison', exact: true }).locator(':scope > li');
}

function zoya(page) {
  return cards(page).filter({ has: page.getByRole('heading', { name: 'Zoya Pro', exact: true }) });
}

function disclosure(card) {
  return card.locator('details > summary').filter({ hasText: /^Costs and sources for Zoya Pro$/ });
}

async function withPhone(width, exercise) {
  const context = await browser.newContext({
    viewport: { width, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
    serviceWorkers: 'block', reducedMotion: 'reduce',
  });
  try {
    await context.route('**/*', route => {
      const request = route.request();
      return new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    const errors = [];
    page.setDefaultTimeout(30_000);
    page.setDefaultNavigationTimeout(45_000);
    page.on('pageerror', error => errors.push(error.message));
    await exercise(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function expectDestination(page, label, query = '') {
  const id = sections[label];
  await page.waitForURL(`${guide}${query}#${id}`);
  const heading = page.locator('h2#' + id);
  await heading.waitFor();
  await page.waitForFunction(target => document.activeElement?.id === target, id);
  await page.waitForFunction(target => {
    const heading = document.getElementById(target);
    const bounds = heading?.getBoundingClientRect();
    const stickyBottom = document.querySelector('nav[aria-label="In this guide"]')?.getBoundingClientRect().bottom ?? 0;
    return bounds && bounds.top >= stickyBottom && bounds.bottom <= innerHeight &&
      heading.contains(document.elementFromPoint(bounds.left + 8, bounds.top + bounds.height / 2));
  }, id);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), canonical);
  assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), canonical);
}

async function measureOverview(page, width) {
  await page.goto(guide, { waitUntil: 'domcontentloaded' });
  await nav(page).waitFor();
  for (const [label, id] of Object.entries(sections)) {
    const link = nav(page).getByRole('link', { name: label, exact: true });
    assert.equal(new URL(await link.getAttribute('href'), page.url()).hash, '#' + id);
  }
  const introLinks = await nav(page).boundingBox();
  assert.ok(introLinks && introLinks.y >= 0 && introLinks.y + introLinks.height <= 845, 'Section navigation must be reachable in the first phone viewport');
  const cardCount = await cards(page).count();
  assert.ok(cardCount > 1, 'All products must show multiple providers');
  assert.equal(await cards(page).locator('details:not([open])').count(), cardCount);
  assert.equal(await cards(page).locator('summary').count(), cardCount);
  await zoya(page).getByRole('heading', { name: 'Zoya Pro', exact: true }).waitFor();
  await zoya(page).locator('header').getByText(zoyaPrice, { exact: true }).waitFor();
  await zoya(page).locator('header').getByText(zoyaSummary, { exact: true }).waitFor();
  const measure = await page.evaluate(() => {
    const absoluteTop = selector => Math.round(document.querySelector(selector).getBoundingClientRect().top + scrollY);
    const introBottom = Math.round(document.querySelector('.fi-intro').getBoundingClientRect().bottom + scrollY);
    const listHeight = Math.round(document.getElementById('fi-results').getBoundingClientRect().height);
    return {
      documentWidth: document.documentElement.scrollWidth,
      introBottom,
      listTop: absoluteTop('#fi-results'),
      listHeight,
      demandTop: absoluteTop('#fi-demand'),
      checksTop: absoluteTop('#fi-checks'),
    };
  });
  assert.ok(measure.documentWidth <= width + 1, 'The overview must not overflow horizontally');
  console.log(`${width}px collapsed overview`, JSON.stringify({ cardCount, ...measure }));
}

try {
  await withPhone(390, async page => {
    await measureOverview(page, 390);
    const card = zoya(page);
    const summary = disclosure(card);
    const store = card.getByRole('link', { name: 'US App Store prices', exact: true });
    await card.getByText('Costs to check', { exact: true }).waitFor({ state: 'hidden' });
    await store.waitFor({ state: 'hidden' });
    await summary.press('Enter');
    await card.getByText('Costs to check', { exact: true }).waitFor();
    await card.getByText('Ask before choosing', { exact: true }).waitFor();
    await card.getByText(/Twelve renewals at the listed monthly rates total \$119\.88 or \$179\.88/).waitFor();
    assert.equal(await store.getAttribute('href'), storeUrl);
    await page.keyboard.press('Tab');
    assert.equal(await store.evaluate(el => el === document.activeElement), true);
    await summary.press('Space');
    await store.waitFor({ state: 'hidden' });
    await card.getByText(zoyaPrice, { exact: true }).waitFor();

    await nav(page).getByRole('link', { name: 'NYC demand', exact: true }).press('Enter');
    await expectDestination(page, 'NYC demand');
    await nav(page).getByRole('link', { name: 'Launch checks', exact: true }).press('Enter');
    await expectDestination(page, 'Launch checks');
    await page.goBack();
    await expectDestination(page, 'NYC demand');
    await page.goForward();
    await expectDestination(page, 'Launch checks');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForFunction(() => window.scrollY === 0);
    await nav(page).getByRole('link', { name: 'Launch checks', exact: true }).press('Enter');
    await expectDestination(page, 'Launch checks');
  });

  await withPhone(320, async page => {
    await measureOverview(page, 320);
    const query = '?filter=screening';
    await page.goto(`${guide}${query}#fi-demand`, { waitUntil: 'domcontentloaded' });
    await expectDestination(page, 'NYC demand', query);
    await page.getByRole('button', { name: 'Screening', exact: true, pressed: true }).waitFor();
    assert.equal(await cards(page).count(), 2);
    await cards(page).getByRole('heading', { name: 'Musaffa Premium', exact: true }).waitFor();
    assert.equal(await zoya(page).locator('details[open]').count(), 1);
    await nav(page).getByRole('link', { name: 'Products', exact: true }).tap();
    await expectDestination(page, 'Products', query);
    const summary = disclosure(zoya(page));
    const store = zoya(page).getByRole('link', { name: 'US App Store prices', exact: true });
    await store.waitFor();
    await summary.tap();
    await store.waitFor({ state: 'hidden' });
    await summary.tap();
    await store.waitFor();
    assert.equal(await store.getAttribute('href'), storeUrl);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 321));
    await nav(page).getByRole('link', { name: 'Launch checks', exact: true }).tap();
    await expectDestination(page, 'Launch checks', query);
    await page.goBack();
    await expectDestination(page, 'Products', query);
    await page.goForward();
    await expectDestination(page, 'Launch checks', query);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectDestination(page, 'Launch checks', query);
    await page.getByRole('button', { name: 'Screening', exact: true, pressed: true }).waitFor();
  });
  console.log('Phone overview, publisher-link keyboard access, touch disclosure, focused section jumps, filtered deep links and history passed.');
} finally {
  await browser.close();
}
