/** Run against a built Vite preview, then rerun the same check on Vercel production. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173');
const publicOrigin = 'https://flowworkshop.vercel.app';
const investing = '/nyc/investing';
const boroughs = '/nyc/muslim-markets';
const industries = '/nyc/industries';
const finance = '/nyc/industries/52';
const manufacturing = '/nyc/industries/31-33';
const routes = [
  { path: investing, title: /halal investing in new york/i, heading: /^Halal investing in New York(?: City)?$/i },
  { path: boroughs, title: /muslim markets in new york/i, heading: /^Muslim markets in New York(?: City)?$/i },
  { path: finance, title: /finance and insurance.*new york|new york.*finance and insurance/i, heading: 'Finance and Insurance' },
  { path: manufacturing, title: /manufacturing.*new york|new york.*manufacturing/i, heading: 'Manufacturing' },
  { path: industries, title: /new york city industry research/i, heading: 'New York City industry research' },
];
const [investingPage, , financePage, manufacturingPage, industryPage] = routes;
const socialSelector = 'meta[property^="og:"], meta[name^="twitter:"]';
const previewHeads = new Map();
let defaultDescription;
const privateContent = /private client workspace|nyc-strategy\.json|\.flow-client-private|(?:token_hash|access_token|refresh_token)=/i;
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});
const errors = [];

function address(path) {
  return new URL(path, base).href;
}

function cleanPath(url) {
  return url.pathname.replace(/\/$/, '') || '/';
}

async function inIsolatedPage(javaScriptEnabled, exercise) {
  const context = await browser.newContext({ javaScriptEnabled, serviceWorkers: 'block', viewport: { width: 390, height: 900 } });
  try {
    await context.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      return url.origin === base.origin && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12_000);
    page.on('pageerror', error => errors.push(error.message));
    await exercise(page);
  } finally {
    await context.close();
  }
}

async function expectAddress(page, path, search = '', hash = '') {
  await page.waitForURL(url => url.origin === base.origin && cleanPath(url) === path && url.search === search && url.hash === hash);
}

function readHead(page) {
  return page.locator('head').evaluate((head, selector) => ({
    title: document.title,
    description: head.querySelector('meta[name="description"]')?.getAttribute('content'),
    canonical: head.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    social: [...head.querySelectorAll(selector)].map(tag => [tag.getAttribute('name') || tag.getAttribute('property'), tag.getAttribute('content')]).sort(),
  }), socialSelector);
}

async function expectResearch(page, route) {
  await page.getByRole('heading', { name: route.heading, exact: true }).waitFor();
  if (route.path.startsWith('/nyc/industries/')) {
    await page.getByRole('heading', { name: 'NYC industries', exact: true }).waitFor();
    await page.getByRole('region', { name: 'Borough industry table' }).waitFor();
  }
  if (route.path === boroughs) await page.getByRole('region', { name: 'Borough map' }).waitFor();
  assert.doesNotMatch(await page.getByRole('main').innerText(), privateContent);
  const expected = previewHeads.get(route.path);
  await page.waitForFunction(canonical => document.querySelector('link[rel="canonical"]')?.getAttribute('href') === canonical, expected.canonical);
  assert.deepEqual(await readHead(page), expected, 'Interactive and static previews must agree ' + route.path);
}

async function expectGenericHead(page) {
  await page.locator('link[rel="canonical"]').waitFor({ state: 'detached' });
  const head = await readHead(page);
  assert.equal(head.description, defaultDescription);
  assert.deepEqual(head.social, [], 'Leaving research must clear its social preview tags');
}

async function expectFilter(page, id, label) {
  await expectAddress(page, investing, id ? `?filter=${id}` : '');
  await expectResearch(page, investingPage);
  await page.getByRole('button', { name: label, exact: true, pressed: true }).waitFor();
  const displayed = await page.getByRole('list', { name: 'Product comparison' }).locator('.fi-label').allTextContents();
  assert.ok(displayed.length > 0, 'The selected service category must display products');
  if (id) assert.deepEqual([...new Set(displayed.map(text => text.trim()))], [label]);
  else assert.ok(new Set(displayed).size > 1, 'All products must restore multiple service categories');
}

try {
  await inIsolatedPage(false, async page => {
    await page.goto(address('/'), { waitUntil: 'domcontentloaded' });
    defaultDescription = (await readHead(page)).description;
    assert.ok(defaultDescription, 'The generic Flow page must provide its description');
    const titles = new Set();
    const descriptions = new Set();
    const previews = routes.map(route => ({ route, path: route.path }));
    previews.push({ route: investingPage, path: investing + '?filter=selfDirected' });
    previews.push({ route: manufacturingPage, path: manufacturing + '/' });
    for (const { route, path } of previews) {
      const response = await page.goto(address(path), { waitUntil: 'domcontentloaded' });
      assert.equal(response?.status(), 200, 'Static research route must resolve ' + path);
      assert.match(response.headers()['content-type'] ?? '', /text\/html/);
      await expectAddress(page, route.path, new URL(address(path)).search);
      const html = await response.text();
      assert.doesNotMatch(html, /\/@vite\/client/, 'Run the metadata regression against a built Vite preview or Vercel');
      assert.doesNotMatch(html, privateContent);
      const head = await readHead(page);
      const { title, description } = head;
      const canonical = new URL(route.path, publicOrigin).href;
      assert.match(title, route.title);
      assert.ok(description?.trim(), 'Research preview needs a description ' + path);
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), canonical);
      assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), canonical);
      assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'), title);
      assert.equal(await page.locator('meta[property="og:description"]').getAttribute('content'), description);
      assert.equal(await page.locator('meta[property="og:type"]').getAttribute('content'), 'website');
      assert.match(await page.locator('meta[name="twitter:card"]').getAttribute('content') ?? '', /^summary/);
      assert.equal(await page.locator('meta[name="twitter:title"]').getAttribute('content'), title);
      assert.equal(await page.locator('meta[name="twitter:description"]').getAttribute('content'), description);
      const image = await page.locator('meta[property="og:image"]').getAttribute('content');
      assert.equal(new URL(image).origin, publicOrigin);
      assert.equal(await page.locator('meta[name="twitter:image"]').getAttribute('content'), image);
      assert.match(await page.locator('h1').innerText(), route.title);
      await page.getByRole('heading', { name: 'Primary sources', exact: true }).waitFor();
      if (previewHeads.has(route.path)) assert.deepEqual(head, previewHeads.get(route.path));
      else previewHeads.set(route.path, head);
      titles.add(title);
      descriptions.add(description);
    }
    assert.equal(titles.size, routes.length);
    assert.equal(descriptions.size, routes.length);
  });
  console.log('Static HTML passed for the five clean research routes and a filtered recipient URL.');

  let filteredAddress;
  let sectorAddress;
  await inIsolatedPage(true, async page => {
    for (const route of routes) {
      await page.goto(address(route.path), { waitUntil: 'domcontentloaded' });
      await expectAddress(page, route.path);
      await expectResearch(page, route);
      await page.goto(address('/#' + route.path), { waitUntil: 'domcontentloaded' });
      await expectAddress(page, route.path);
      await expectResearch(page, route);
    }
    await page.goto(address('/#' + investing + '?filter=managed'), { waitUntil: 'domcontentloaded' });
    await expectFilter(page, 'managed', 'Managed');

    await page.goto(address('/#/nyc'), { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: /^NYC industries\b/ }).click();
    await expectAddress(page, industries);
    await expectResearch(page, industryPage);
    await page.goBack();
    await expectAddress(page, '/', '', '#/nyc');
    await page.getByRole('link', { name: /^NYC industries\b/ }).waitFor();
    await expectGenericHead(page);
    await page.goForward();
    await expectAddress(page, industries);
    await expectResearch(page, industryPage);

    await page.goto(address(boroughs), { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Open the investing guide', exact: true }).click();
    await expectFilter(page, '', 'All products');
    await page.getByRole('button', { name: 'Self-directed', exact: true }).click();
    await expectFilter(page, 'selfDirected', 'Self-directed');
    filteredAddress = page.url();
    await page.getByRole('button', { name: 'Managed', exact: true }).click();
    await expectFilter(page, 'managed', 'Managed');
    await page.goBack();
    await expectFilter(page, 'selfDirected', 'Self-directed');
    await page.goForward();
    await expectFilter(page, 'managed', 'Managed');
    await page.getByRole('button', { name: 'All products', exact: true }).click();
    await expectFilter(page, '', 'All products');

    const markets = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Markets', exact: true });
    await markets.click();
    await expectAddress(page, '/', '', '#/markets');
    await page.getByRole('heading', { name: 'Which market?', exact: true }).waitFor();
    await expectGenericHead(page);
    await page.goBack();
    await expectFilter(page, '', 'All products');
    await page.goForward();
    await expectAddress(page, '/', '', '#/markets');
    await page.getByRole('heading', { name: 'Which market?', exact: true }).waitFor();
    await expectGenericHead(page);

    await page.evaluate(path => {
      window.addEventListener('flow:before-navigate', event => {
        event.preventDefault();
        document.documentElement.dataset.testBlockedRoute = event.detail;
      }, { once: true });
      window.location.hash = path;
    }, investing);
    await page.waitForFunction(route => document.documentElement.dataset.testBlockedRoute === route, '#' + investing);
    await expectAddress(page, '/', '', '#/markets');
    await page.getByRole('heading', { name: 'Which market?', exact: true }).waitFor();
    await expectGenericHead(page);

    await page.goto(address(finance), { waitUntil: 'domcontentloaded' });
    await expectResearch(page, financePage);
    await page.getByText('Choose an industry', { exact: true }).press('Enter');
    await page.getByRole('group', { name: 'Industry sector' }).getByRole('button', { name: /^NAICS 31-33 Manufacturing$/ }).press('Enter');
    await expectAddress(page, manufacturing);
    await expectResearch(page, manufacturingPage);
    sectorAddress = page.url();
    await page.goBack();
    await expectAddress(page, finance);
    await expectResearch(page, financePage);
    await page.goForward();
    await expectAddress(page, manufacturing);
    await expectResearch(page, manufacturingPage);

    await page.evaluate(() => { window.location.hash = '/client'; });
    await expectAddress(page, '/', '', '#/client');
    await page.getByRole('heading', { name: 'Private client workspace', exact: true }).waitFor();
    await expectGenericHead(page);
    await page.goBack();
    await expectAddress(page, manufacturing);
    await expectResearch(page, manufacturingPage);
  });

  await inIsolatedPage(true, async page => {
    await page.goto(filteredAddress, { waitUntil: 'domcontentloaded' });
    await expectFilter(page, 'selfDirected', 'Self-directed');
    await page.reload();
    await expectFilter(page, 'selfDirected', 'Self-directed');
    await page.goto(sectorAddress, { waitUntil: 'domcontentloaded' });
    await expectAddress(page, manufacturing);
    await expectResearch(page, manufacturingPage);
    await page.reload();
    await expectAddress(page, manufacturing);
    await expectResearch(page, manufacturingPage);
  });
  assert.deepEqual(errors, []);
  console.log('Clean and legacy navigation, filter history, and fresh-recipient links passed.');
} finally {
  await browser.close();
}
