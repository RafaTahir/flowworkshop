/** Verify the borough jobs comparison and downloaded notes on a built Flow preview. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const directory = '/nyc/industries';
const canonical = 'https://flowworkshop.vercel.app';
const query = '?measure=jobsTrend';
const fips = ['36005', '36047', '36061', '36081', '36085'];
const sources = [
  'https://www.bls.gov/news.release/archives/cewqtr_12022026.htm',
  'https://www.bls.gov/cew/additional-resources/open-data/csv-data-slices.htm',
  'https://www.bls.gov/cew/about-data/over-the-year-calculations.htm',
  ...fips.flatMap(county => [2025, 2026].map(year => `https://data.bls.gov/cew/data/api/${year}/2/area/${county}.csv`)),
];

// BLS Q2 area CSVs, month3_emplvl, size 0 and aggregation 74.
// Finance and Construction use private ownership. Public Administration combines disclosed government ownerships.
const finance = [
  ['Bronx', '2,734', '2,871', '+137'],
  ['Brooklyn', '13,036', '13,124', '+88'],
  ['Manhattan', '334,321', '347,464', '+13,143'],
  ['Queens', '12,052', '11,875', '−177'],
  ['Staten Island', '2,486', '2,182', '−304'],
];
const construction = [
  ['Bronx', '10,426', '10,253', '−173'],
  ['Brooklyn', '29,686', '27,879', '−1,807'],
  ['Manhattan', '36,276', '36,822', '+546'],
  ['Queens', '49,476', '48,082', '−1,394'],
  ['Staten Island', '9,503', '9,318', '−185'],
];
const financeTotal = ['364,629', '377,516', '+12,887 (+3.5%)'];
const constructionTotal = ['135,367', '132,354', '−3,013 (−2.2%)'];
const incomplete = ['Incomplete', 'Incomplete', 'Unavailable'];
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

const address = (code, search = query) => `${origin}${directory}/${code}${search}`;
const normalize = text => text.normalize('NFC').replace(/\s+/g, ' ').trim();
const measureGroup = page => page.getByRole('group', { name: 'Business activity measures', exact: true });
const measurements = page => page.getByRole('region', { name: 'Industry measurements', exact: true });
const trendTable = page => page.getByRole('region', { name: 'Change in payroll jobs by borough', exact: true });
const staticSummary = page => page.locator('details > summary').filter({ hasText: /^Change in payroll jobs$/ });
const load = (page, url) => page.goto(url, { waitUntil: 'domcontentloaded' });
const keyboard = control => control.press('Enter');
const touch = control => control.tap();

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

async function expectRoute(page, code, heading) {
  await page.waitForURL(address(code));
  await page.getByRole('heading', { name: heading, exact: true, level: 2 }).waitFor();
  await measureGroup(page).getByRole('button', { name: 'Change in jobs', exact: true, pressed: true }).waitFor();
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), `${canonical}${directory}/${code}`);
}

async function chooseSector(page, code, title, activate) {
  const picker = page.locator('summary').filter({ hasText: /^Choose an industry$/ });
  await picker.waitFor();
  if (await picker.locator('..').getAttribute('open') === null) await activate(picker);
  await activate(page.getByRole('group', { name: 'Industry sector', exact: true })
    .getByRole('button', { name: `NAICS ${code} ${title}`, exact: true }));
}

async function readTable(scope) {
  const table = scope.getByRole('table');
  await table.waitFor();
  assert.deepEqual((await table.getByRole('columnheader').allTextContents()).map(normalize), ['Borough', 'June 2025', 'June 2026', 'Change']);
  const rows = new Map();
  for (const row of await table.locator('tbody').getByRole('row').all()) {
    const borough = normalize(await row.getByRole('rowheader').innerText());
    rows.set(borough, (await row.getByRole('cell').allTextContents()).map(normalize));
  }
  assert.deepEqual([...rows.keys()], finance.map(([borough]) => borough));
  await table.locator('tfoot').getByRole('rowheader', { name: 'Five-borough sum', exact: true }).waitFor();
  const totals = (await table.locator('tfoot').getByRole('cell').allTextContents()).map(normalize);
  return { rows, totals };
}

async function expectFigures(scope, expectedRows, expectedTotal) {
  const { rows, totals } = await readTable(scope);
  for (const [borough, before, after, delta] of expectedRows) {
    const [oldJobs, newJobs, change] = rows.get(borough);
    assert.deepEqual([oldJobs, newJobs], [before, after], borough);
    assert.equal(change.split(' ')[0], delta, borough);
  }
  assert.deepEqual(totals, expectedTotal);
}

async function expectSources(scope) {
  const summary = scope.locator('summary').filter({ hasText: /^(?:Sources for the jobs comparison|Employment sources)$/ });
  await summary.waitFor();
  if (await summary.locator('..').getAttribute('open') === null) await keyboard(summary);
  for (const url of sources) {
    const link = scope.getByRole('link').and(scope.locator(`a[href="${url}"]`));
    await link.first().waitFor();
    assert.ok(normalize(await link.first().innerText()), `Readable source label required for ${url}`);
  }
}

async function openStaticTrend(page, code) {
  const response = await load(page, address(code));
  assert.equal(response?.status(), 200);
  assert.match(response.headers()['content-type'] ?? '', /^text\/html\b/i);
  assert.doesNotMatch(await response.text(), /\/@vite\/client/, 'Use a built Vite preview or Vercel for static coverage');
  const summary = staticSummary(page);
  await summary.waitFor();
  const details = summary.locator('..');
  assert.equal(await details.getAttribute('open'), null);
  assert.equal(await details.getByRole('table').count(), 0);
  await summary.press('Space');
  assert.equal(await details.getAttribute('open'), '');
  assert.ok(await summary.evaluate(el => el === document.activeElement));
  return details;
}

async function expectPhoneFit(page) {
  const width = await page.evaluate(() => ({ layout: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  assert.equal(width.layout, 320);
  assert.ok(width.content <= 321, 'The industry page must fit a 320px phone');
}

async function expectGovernment(scope) {
  const { rows, totals } = await readTable(scope);
  assert.match(normalize(await scope.innerText()), /Federal, state and local government jobs/);
  assert.deepEqual(rows.get('Manhattan'), ['88,765', '90,805', '+2,040 (+2.3%)']);
  for (const borough of ['Bronx', 'Brooklyn', 'Queens', 'Staten Island']) {
    assert.deepEqual(rows.get(borough), ['Withheld', 'Withheld', 'Unavailable'], borough);
  }
  assert.deepEqual(totals, incomplete);
}

async function expectSuppression(scope, absent = false) {
  const { rows, totals } = await readTable(scope);
  assert.deepEqual(rows.get('Bronx'), ['Withheld', 'Withheld', 'Unavailable']);
  assert.deepEqual(rows.get('Staten Island'), absent ? ['No published row', 'No published row', 'Unavailable'] :
    ['Withheld', 'Withheld', 'Unavailable']);
  assert.deepEqual(totals, incomplete);
}

async function verifyFinanceDownload(page, activate = touch) {
  const link = page.getByRole('link', { name: 'Download brief (PDF)', exact: true });
  await link.waitFor();
  const filename = 'flow-nyc-industry-52.pdf';
  const path = `${directory}/52/${filename}`;
  assert.equal(await link.getAttribute('href'), path);
  assert.equal(await link.getAttribute('download'), filename);
  const [download] = await Promise.all([
    page.waitForEvent('download'), activate(link),
  ]);
  assert.equal(download.suggestedFilename(), filename);
  assert.equal(await download.failure(), null);
  await page.waitForURL(address('52'));
  const bytes = await readFile(await download.path());
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  assert.match(bytes.subarray(-100).toString(), /%%EOF/);
  for (const url of sources) assert.ok(bytes.includes('/URI (' + url + ')'), url);

  const companion = await page.request.get(origin + path.replace(/\.pdf$/, '.txt'));
  assert.equal(companion.status(), 200);
  const exported = await companion.text();
  const trend = exported.split('\nChange in payroll jobs · ')[1];
  assert.ok(trend, 'The brief must contain a separate payroll jobs comparison');
  assert.match(trend, /^Private payroll jobs · June 2025 to June 2026/);
  assert.match(trend, /June 2026 is preliminary/);
  const lines = trend.trim().split('\n');
  assert.ok(lines.includes('Borough · June 2025 · June 2026 · Change'));
  for (const [borough, before, after, delta] of finance) {
    assert.ok(lines.some(line => line.startsWith(`${borough} · ${before} · ${after} · ${delta} (`)), borough);
  }
  assert.ok(lines.includes(['Five-borough sum', ...financeTotal].join(' · ')));
  for (const url of sources) assert.ok(exported.includes(url), `Missing source ${url}`);
}

try {
  await withPage({ javaScriptEnabled: false, viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true }, async page => {
    const financeView = await openStaticTrend(page, '52');
    await expectFigures(financeView, finance, financeTotal);
    await expectSources(financeView);
    await expectPhoneFit(page);
    await verifyFinanceDownload(page, keyboard);
    await keyboard(staticSummary(page));
    await financeView.getByRole('table').waitFor({ state: 'hidden' });

    const government = await openStaticTrend(page, '92');
    await expectGovernment(government);
    const agriculture = await openStaticTrend(page, '11');
    await expectSuppression(agriculture);
  });
  console.log('JavaScript-disabled phone download, disclosure, both years and sources, government cohort and withheld counts passed.');

  await withPage({ viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true }, async page => {
    await load(page, origin + directory);
    await page.getByRole('heading', { name: 'New York City industry research', exact: true, level: 1 }).waitFor();
    await touch(page.getByRole('link', { name: 'Finance and Insurance', exact: true }));
    await page.waitForURL(address('52', ''));
    await measureGroup(page).getByRole('button', { name: 'Payroll employers', exact: true, pressed: true }).waitFor();
    const jobs = measureGroup(page).getByRole('button', { name: 'Change in jobs', exact: true });
    await jobs.press('Space');
    await expectRoute(page, '52', 'Finance and Insurance');
    assert.ok(await jobs.evaluate(el => el === document.activeElement));
    await expectFigures(trendTable(page), finance, financeTotal);
    assert.match(normalize(await measurements(page).innerText()), /Private payroll jobs.*June 2025 to June 2026/);
    assert.match(normalize(await measurements(page).innerText()), /June 2026 is preliminary/);
    await expectSources(measurements(page));
    await expectPhoneFit(page);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectRoute(page, '52', 'Finance and Insurance');
    await expectFigures(trendTable(page), finance, financeTotal);
    await verifyFinanceDownload(page);

    await chooseSector(page, '23', 'Construction', touch);
    await expectRoute(page, '23', 'Construction');
    await expectFigures(trendTable(page), construction, constructionTotal);
    await expectPhoneFit(page);
    await page.goBack();
    await expectRoute(page, '52', 'Finance and Insurance');
    await expectFigures(trendTable(page), finance, financeTotal);
    await page.goForward();
    await expectRoute(page, '23', 'Construction');
    await chooseSector(page, '92', 'Public Administration', touch);
    await expectRoute(page, '92', 'Public Administration');
    await expectGovernment(trendTable(page));
    await expectPhoneFit(page);
  });
  console.log('320px industry entry, touch and keyboard, gains/losses, government scope, share/reload/history, actual export and sources passed.');

  await withPage({ viewport: { width: 1440, height: 900 } }, async page => {
    await load(page, address('52'));
    await expectRoute(page, '52', 'Finance and Insurance');
    await expectFigures(trendTable(page), finance, financeTotal);
    await chooseSector(page, '21', 'Mining, Quarrying, and Oil and Gas Extraction', keyboard);
    await expectRoute(page, '21', 'Mining, Quarrying, and Oil and Gas Extraction');
    await expectSuppression(trendTable(page), true);
  });
  console.log('Desktop direct link and keyboard sector choice, incomplete totals and genuinely absent rows passed.');
} finally {
  await browser.close();
}
