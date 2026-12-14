/** Verify the static and interactive employer dynamics views on a built Flow preview. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const sectorPath = '/nyc/industries/';
const openings = '?measure=openings';
const sources = [
  'https://www.census.gov/programs-surveys/bds/data.Datasets.html',
  'https://www.census.gov/programs-surveys/bds/documentation/methodology.html',
];
const expectedFoodRows = [
  ['Bronx', '215', '206'],
  ['Brooklyn', '793', '631'],
  ['Manhattan', '1,136', '899'],
  ['Queens', '759', '581'],
  ['Staten Island', '129', '94'],
];
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

const address = (code, query = openings) => origin + sectorPath + code + query;
const text = value => value.normalize('NFC').replace(/\s+/g, ' ').trim();
const measureGroup = page => page.getByRole('group', { name: 'Business activity measures', exact: true });
const measures = page => page.getByRole('region', { name: 'Industry measurements', exact: true });
const dynamics = page => page.getByRole('region', { name: 'Employer openings and closings by borough', exact: true });
const staticDisclosure = page => page.locator('details > summary').filter({ hasText: /^Employer openings and closings$/ });

async function withPage(options, exercise) {
  const context = await browser.newContext({ ...options, acceptDownloads: true, serviceWorkers: 'block', reducedMotion: 'reduce' });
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

async function expectSources(scope) {
  for (const url of sources) {
    const link = scope.getByRole('link').and(scope.locator(`a[href="${url}"]`));
    await link.waitFor();
    assert.ok(text(await link.innerText()), `Source link must have a readable label for ${url}`);
  }
}

async function expectFoodData(scope) {
  const table = scope.getByRole('table');
  await table.waitFor();
  assert.match(await table.locator('caption').innerText(), /March 2022 to March 2023.*Employer locations/);
  assert.deepEqual((await table.getByRole('columnheader').allTextContents()).map(text), ['Borough', 'Openings', 'Closings']);
  const matrix = [];
  for (const row of await table.locator('tbody').getByRole('row').all()) {
    const borough = text(await row.getByRole('rowheader').innerText());
    const counts = (await row.getByRole('cell').allTextContents()).map(text);
    matrix.push([borough, ...counts]);
  }
  assert.deepEqual(matrix, expectedFoodRows);
  const footer = table.locator('tfoot');
  await footer.getByRole('rowheader', { name: 'Five-borough sum', exact: true }).waitFor();
  assert.deepEqual((await footer.getByRole('cell').allTextContents()).map(text), ['3,032', '2,411']);
}

async function expectAgricultureFlags(scope) {
  const queens = scope.getByRole('row').filter({ has: scope.page().getByRole('rowheader', { name: 'Queens', exact: true }) });
  const [open, close] = (await queens.getByRole('cell').allTextContents()).map(text);
  assert.equal(open, '0');
  assert.equal(close, 'Withheld for confidentiality');
  assert.equal(text(await scope.locator('tfoot').getByRole('cell').nth(1).innerText()), 'Incomplete');
}

async function expectPublicAdministrationScope(scope) {
  await scope.getByText(/Public Administration.*(?:outside|not covered)|(?:outside|excludes|does not include|does not cover).*Public Administration/i).waitFor();
  assert.match(await scope.innerText(), /Census|BDS/i);
  assert.equal(await scope.getByRole('table').count(), 0);
}

async function openStaticDisclosure(page, code) {
  const response = await page.goto(address(code), { waitUntil: 'domcontentloaded' });
  assert.equal(response?.status(), 200);
  assert.match(response.headers()['content-type'] ?? '', /^text\/html\b/i);
  assert.doesNotMatch(await response.text(), /\/@vite\/client/, 'Use a built Vite preview or Vercel for static coverage');
  const summary = staticDisclosure(page);
  await summary.waitFor();
  const details = summary.locator('..');
  assert.equal(await details.getAttribute('open'), null);
  await summary.press('Enter');
  assert.equal(await details.getAttribute('open'), '');
  assert.equal(await summary.evaluate(el => el === document.activeElement), true);
  return details;
}

async function expectRoute(page, code, heading) {
  await page.waitForURL(address(code));
  await page.getByRole('heading', { name: heading, exact: true, level: 2 }).waitFor();
  await measureGroup(page).getByRole('button', { name: 'Openings and closings', exact: true, pressed: true }).waitFor();
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://flowworkshop.vercel.app' + sectorPath + code);
}

async function expectNarrowTable(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 321), 'The sector page must fit on a 320px phone');
  assert.ok(await dynamics(page).evaluate(region => region.scrollWidth <= region.clientWidth + 1), 'The borough table must fit inside its region');
}

async function verifyFoodDownload(page, activate) {
  const brief = page.getByRole('link', { name: 'Download brief (PDF)', exact: true });
  await brief.waitFor();
  const filename = 'flow-nyc-industry-72.pdf';
  const path = sectorPath + '72/' + filename;
  assert.equal(await brief.getAttribute('href'), path);
  assert.equal(await brief.getAttribute('download'), filename);
  const [download] = await Promise.all([page.waitForEvent('download'), activate(brief)]);
  assert.equal(download.suggestedFilename(), filename);
  assert.equal(await download.failure(), null);
  const bytes = await readFile(await download.path());
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  assert.match(bytes.subarray(-100).toString(), /%%EOF/);
  for (const url of sources) assert.ok(bytes.includes('/URI (' + url + ')'), url);

  const companion = await page.request.get(origin + path.replace(/\.pdf$/, '.txt'));
  assert.equal(companion.status(), 200);
  const exported = await companion.text();
  const section = exported.match(/EMPLOYER (?:ESTABLISHMENT )?OPENINGS AND CLOSINGS[\s\S]*/i)?.[0];
  assert.ok(section, 'The brief needs the employer openings and closings data');
  for (const [name, open, close] of expectedFoodRows) {
    assert.match(section, new RegExp(`${name}[^\\n]*${open}[^\\n]*${close}`));
  }
  for (const url of sources) assert.ok(exported.includes(url));
}

try {
  await withPage({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } }, async page => {
    const food = await openStaticDisclosure(page, '72');
    await expectFoodData(food);
    await expectSources(food);
    await verifyFoodDownload(page, link => link.press('Enter'));
    await staticDisclosure(page).press('Space');
    await food.getByRole('table').waitFor({ state: 'hidden' });
    const agriculture = await openStaticDisclosure(page, '11');
    await expectAgricultureFlags(agriculture);
    const administration = await openStaticDisclosure(page, '92');
    await expectPublicAdministrationScope(administration);
  });
  console.log('JavaScript-disabled disclosure, five boroughs, totals, sources, real zero and withheld cell, and NAICS 92 scope passed.');

  await withPage({ viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true }, async page => {
    await page.goto(address('72', ''), { waitUntil: 'domcontentloaded' });
    await measureGroup(page).getByRole('button', { name: 'Payroll employers', exact: true, pressed: true }).waitFor();
    const button = measureGroup(page).getByRole('button', { name: 'Openings and closings', exact: true });
    await button.press('Space');
    await expectRoute(page, '72', 'Accommodation and Food Services');
    assert.equal(await button.evaluate(el => el === document.activeElement), true);
    await expectFoodData(dynamics(page));
    await expectSources(measures(page));
    await expectNarrowTable(page);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectRoute(page, '72', 'Accommodation and Food Services');
    await expectFoodData(dynamics(page));
    await verifyFoodDownload(page, link => link.tap());

    await page.locator('summary').filter({ hasText: /^Choose an industry$/ }).press('Enter');
    await page.getByRole('group', { name: 'Industry sector', exact: true })
      .getByRole('button', { name: 'NAICS 92 Public Administration', exact: true }).press('Enter');
    await expectRoute(page, '92', 'Public Administration');
    await expectPublicAdministrationScope(measures(page));
    await page.goBack();
    await expectRoute(page, '72', 'Accommodation and Food Services');
    await expectFoodData(dynamics(page));
    await page.goBack();
    await page.waitForURL(address('72', ''));
    await measureGroup(page).getByRole('button', { name: 'Payroll employers', exact: true, pressed: true }).waitFor();
    await page.goForward();
    await expectRoute(page, '72', 'Accommodation and Food Services');

    await page.goto(address('11'), { waitUntil: 'domcontentloaded' });
    await expectRoute(page, '11', 'Agriculture, Forestry, Fishing and Hunting');
    await expectAgricultureFlags(dynamics(page));
    await expectNarrowTable(page);
  });
  console.log('320px live table, keyboard selection, share/reload/history, sector transition, actual export and source links passed.');
} finally {
  await browser.close();
}
