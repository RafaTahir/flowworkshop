/** Exercise public industry navigation and Census nonemployer evidence on a built preview. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const publicOrigin = 'https://flowworkshop.vercel.app';
const directory = '/nyc/industries';
const measure = 'Businesses without paid employees';
const query = '?measure=nonemployers';
const sectors = {
  52: 'Finance and Insurance',
  21: 'Mining, Quarrying, and Oil and Gas Extraction',
  92: 'Public Administration',
};
const sources = [
  'https://www2.census.gov/programs-surveys/nonemployer-statistics/datasets/2024/historical-datasets/nonemp24co.zip',
  'https://www2.census.gov/programs-surveys/nonemployer-statistics/technical-documentation/record-layouts/county-record-layout/county_record_layout_2017.txt',
  'https://www.census.gov/newsroom/press-releases/2026/2024-nonemployer-statistics.html',
  'https://www.census.gov/programs-surveys/nonemployer-statistics/technical-documentation/methodology.html',
];
const finance = [
  ['Bronx', '1,089', '$51,876,000'],
  ['Brooklyn', '4,398', '$461,282,000'],
  ['Manhattan', '19,358', '$3,175,511,000'],
  ['Queens', '4,443', '$388,417,000'],
  ['Staten Island', '1,178', '$142,436,000'],
];

const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});
const sectorPath = code => directory + '/' + code;
const cleaned = value => value.replace(/\s+/g, ' ').trim();
const livePanel = page => page.getByRole('region', { name: 'Industry measurements', exact: true });
const measureButton = page => page.getByRole('group', { name: 'Business activity measures', exact: true })
  .getByRole('button', { name: measure, exact: true });

async function withPage(width, javaScriptEnabled, exercise) {
  const mobile = width === 320;
  const context = await browser.newContext({
    javaScriptEnabled, viewport: { width, height: 900 }, isMobile: mobile,
    hasTouch: mobile, acceptDownloads: true, serviceWorkers: 'block', reducedMotion: 'reduce',
  });
  try {
    await context.route('**/*', route => {
      const request = route.request();
      return new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await exercise(page, activate => mobile ? activate.tap() : activate.press('Enter'));
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function enterFromDirectory(page, activate, interactive = false) {
  const response = await page.goto(origin + directory, { waitUntil: 'domcontentloaded' });
  assert.equal(response?.status(), 200);
  assert.doesNotMatch(await response.text(), /\/@vite\/client/, 'Use an optimized preview for native coverage');
  if (interactive) await page.getByRole('button', { name: 'Speak an industry or measure', exact: true }).waitFor();
  await page.getByRole('heading', { name: 'New York City industry research', exact: true, level: 1 }).waitFor();
  assert.equal(await page.getByRole('link', { name: 'Explore City buyers', exact: true }).getAttribute('href'), '/nyc/city-buyers');
  assert.equal(await page.getByRole('table').count(), 0);
  const picker = page.getByRole('navigation', { name: 'Choose an industry', exact: true });
  const financeLink = picker.getByRole('link', { name: sectors[52], exact: true });
  await financeLink.waitFor();
  assert.equal(await picker.getByRole('link').count(), 20);
  assert.equal(await financeLink.getAttribute('href'), sectorPath(52));
  const grouped = picker.getByRole('link', { name: 'Manufacturing', exact: true });
  assert.equal(await grouped.getAttribute('href'), sectorPath('31-33'));
  await activate(financeLink);
  await page.waitForURL(url => url.pathname.replace(/\/$/, '') === sectorPath(52) && !url.search && !url.hash);
}

async function expectCanonical(page, code) {
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), publicOrigin + sectorPath(code));
}

async function expectSourceLinks(panel) {
  for (const url of sources) {
    const link = panel.locator('a[href="' + url + '"]');
    await link.waitFor();
    assert.ok(cleaned(await link.innerText()).length > 0, url);
  }
}

async function expectFinance(panel) {
  const table = panel.getByRole('table');
  await table.waitFor();
  const caption = await table.locator('caption').innerText();
  assert.match(caption, /U\.S\. Census Bureau/);
  assert.match(caption, /2024/);
  assert.match(caption, /(?:current USD|U\.S\. dollars)/);
  assert.deepEqual((await table.locator('tbody th').allTextContents()).map(cleaned), finance.map(row => row[0]));
  for (const [borough, establishments, receipts] of finance) {
    const row = table.getByRole('row').filter({ has: table.page().getByRole('rowheader', { name: borough, exact: true }) });
    const cells = row.getByRole('cell');
    assert.equal(cleaned(await cells.nth(0).innerText()), establishments);
    assert.ok(cleaned(await cells.nth(1).innerText()).startsWith(receipts));
    assert.match(await row.innerText(), /Low noise/i);
  }
  const totals = table.locator('tfoot');
  await totals.getByRole('rowheader', { name: 'Five-borough sum', exact: true }).waitFor();
  assert.equal(cleaned(await totals.getByRole('cell').nth(0).innerText()), '30,466');
  assert.equal(cleaned(await totals.getByRole('cell').nth(1).innerText()), '$4,219,522,000');
}

async function expectIncomplete(panel) {
  const table = panel.getByRole('table');
  await table.waitFor();
  const statenIsland = table.getByRole('row').filter({ has: table.page().getByRole('rowheader', { name: 'Staten Island', exact: true }) });
  assert.deepEqual((await statenIsland.getByRole('cell').allTextContents()).map(cleaned), ['No published row']);
  const bronx = table.getByRole('row').filter({ has: table.page().getByRole('rowheader', { name: 'Bronx', exact: true }) });
  assert.match(cleaned(await bronx.innerText()), /23\s+\$877,000.*Moderate noise/i);
  const totals = table.locator('tfoot').getByRole('cell');
  assert.deepEqual((await totals.allTextContents()).map(cleaned), ['Unavailable', 'Unavailable']);
}

async function expectOutsideScope(panel) {
  await panel.getByText(/Public Administration is outside the 2024 Nonemployer Statistics program scope/i).waitFor();
  assert.equal(await panel.getByRole('table').count(), 0);
}

async function checkDownload(page, activate) {
  const link = page.getByRole('main').getByRole('link', { name: 'Download brief (PDF)', exact: true });
  await link.waitFor();
  const name = 'flow-nyc-industry-52.pdf';
  const path = sectorPath(52) + '/' + name;
  assert.equal(await link.getAttribute('href'), path);
  assert.equal(await link.getAttribute('download'), name);
  const [download] = await Promise.all([page.waitForEvent('download'), activate(link)]);
  assert.equal(download.suggestedFilename(), name);
  assert.equal(await download.failure(), null);
  const bytes = await readFile(await download.path());
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  assert.match(bytes.subarray(-100).toString(), /%%EOF/);
  for (const source of sources) assert.ok(bytes.includes('/URI (' + source + ')'), source);

  const companion = await page.request.get(origin + path.replace(/\.pdf$/, '.txt'));
  assert.equal(companion.status(), 200);
  const text = await companion.text();
  assert.match(text, /NONEMPLOYER ACTIVITY.*2024/);
  assert.match(text, /Manhattan \(36061\) · 19,358 establishments · \$3,175,511,000 annual receipts · Low noise/);
  for (const source of sources) assert.ok(text.includes(source), source);
  return { bytes, text };
}

async function checkFit(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), page.url());
}

async function openNativePanel(page, activate) {
  const summary = page.locator('details > summary').filter({ hasText: /^Businesses without paid employees$/ });
  const panel = summary.locator('..');
  assert.equal(await panel.getAttribute('open'), null);
  await activate(summary);
  assert.equal(await panel.getAttribute('open'), '');
  return panel;
}

async function expectLiveSector(page, code) {
  await page.waitForURL(origin + sectorPath(code) + query);
  await page.getByRole('heading', { name: sectors[code], exact: true, level: 2 }).waitFor();
  assert.equal(await measureButton(page).getAttribute('aria-pressed'), 'true');
  await expectCanonical(page, code);
}

async function chooseLiveSector(page, activate, code) {
  const group = page.getByRole('group', { name: 'Industry sector', exact: true });
  if (!await group.isVisible()) await activate(page.locator('summary').filter({ hasText: /^Choose an industry$/ }));
  const tile = group.getByRole('button', { name: 'NAICS ' + code + ' ' + sectors[code], exact: true });
  await activate(tile);
  await expectLiveSector(page, code);
}

try {
  for (const width of [320, 1440]) {
    let nativeDownload;
    await withPage(width, false, async (page, activate) => {
      await enterFromDirectory(page, activate);
      const response = await page.goto(origin + sectorPath(52) + '/', { waitUntil: 'domcontentloaded' });
      assert.equal(response?.status(), 200);
      await expectCanonical(page, 52);
      assert.match(await page.getByRole('heading', { level: 1 }).innerText(), /^Finance and Insurance\b/);
      const financePanel = await openNativePanel(page, activate);
      await expectFinance(financePanel);
      await expectSourceLinks(financePanel);
      await checkFit(page);
      nativeDownload = await checkDownload(page, activate);

      await page.goto(origin + sectorPath(21), { waitUntil: 'domcontentloaded' });
      await expectIncomplete(await openNativePanel(page, activate));
      await checkFit(page);
      await page.goto(origin + sectorPath(92), { waitUntil: 'domcontentloaded' });
      const publicAdministration = await openNativePanel(page, activate);
      await expectOutsideScope(publicAdministration);
      await expectSourceLinks(publicAdministration);
    });
    await withPage(width, true, async (page, activate) => {
      await enterFromDirectory(page, activate, true);
      await page.getByRole('group', { name: 'Business activity measures', exact: true })
        .getByRole('button', { name: 'Payroll employers', exact: true, pressed: true }).waitFor();
      await activate(measureButton(page));
      await expectLiveSector(page, 52);
      const measurements = livePanel(page);
      await expectFinance(measurements);
      await checkFit(page);
      await activate(measurements.locator('summary').filter({ hasText: /^Census sources and coverage$/ }));
      await expectSourceLinks(measurements);
      assert.deepEqual(await checkDownload(page, activate), nativeDownload);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expectLiveSector(page, 52);
      await expectFinance(measurements);

      await chooseLiveSector(page, activate, 21);
      await expectIncomplete(measurements);
      await checkFit(page);
      await chooseLiveSector(page, activate, 92);
      await expectOutsideScope(measurements);
      await page.goBack();
      await expectLiveSector(page, 21);
      await expectIncomplete(measurements);
      await page.goBack();
      await expectLiveSector(page, 52);
      await expectFinance(measurements);
      await page.goForward();
      await expectLiveSector(page, 21);
    });
    console.log(width + 'px industry navigation passed with and without JavaScript, including Census values, source links, scope, history and native downloads.');
  }
} finally {
  await browser.close();
}
