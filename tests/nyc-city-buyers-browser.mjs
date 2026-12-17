/** Exercise the public City buyer handoffs, evidence and downloads against a built Flow app. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pdfText } from './downloadedPdf.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const plan = '/#/entry/new-york?industry=all';
const hub = '/nyc/industries';
const buyers = '/nyc/city-buyers';
const library = '/#/nyc/sources?topic=buyers';
const filename = 'flow-nyc-city-buyers.pdf';
const downloadPath = buyers + '/' + filename;
const appendix = 'https://www.nyc.gov/assets/mocs/downloads/Resources/citywide-indicator-reports/2026/AppendixC_2026.xlsx';
const passport = 'https://passport.cityofnewyork.us/page.aspx/en/rfp/request_browse_public';
const checkbook = 'https://www.checkbooknyc.com/';
const schoolMealsAtlas = '/nyc/muslim-markets?layer=schools#summer-halal-meal-locations';
const summerRoster = 'https://pwsblobprd.schools.nyc/prd-pws/docs/default-source/school-menus/summer2024halal.pdf#page=1';
const summerProgram = 'https://www.schools.nyc.gov/school-life/summer-101';
const schoolMealReport = 'https://www.nyc.gov/assets/omb/downloads/pdf/adopt26/adopt26-expreso.pdf#page=36';
const schoolMealWorkbook = 'https://council.nyc.gov/budget/wp-content/uploads/sites/54/2026/07/Department-of-Education-School-Meals.xlsx';
const sources = [
  appendix, passport, checkbook,
  'https://infohub.nyced.org/in-our-schools/working-with-the-doe/contracts-and-purchasing/open-doe-solicitations/request-for-bids',
  'https://www.nyc.gov/site/dcas/business/what-we-buy-citywide.page',
  'https://www.nyc.gov/assets/dcas/downloads/pdf/cityrecord/2026/cityrecord-06-25-26.pdf#page=16',
  summerRoster, summerProgram, schoolMealWorkbook, schoolMealReport,
];
// FY 2026 counts in MOCS Appendix C, paired with the rounded values and shares in the published report.
const published = [
  ['Human Services', '5,516', '$17.8B', '50%'],
  ['Professional Services', '22,606', '$6.8B', '19%'],
  ['Construction', '19,397', '$3.8B', '11%'],
  ['Goods', '119,174', '$3.6B', '10%'],
  ['Standardized Services', '42,094', '$2.3B', '6%'],
  ['Architecture and Engineering', '565', '$1.6B', '4%'],
];
const link = (within, name) => within.getByRole('link', { name, exact: true });
const byHref = (within, path) => within.locator('a[href="' + path + '"]');
const browser = await chromium.launch({
  headless: true, ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

function expectContext(text) {
  assert.match(text, /mayoral agencies/i);
  assert.match(text, /209,352 procurement transactions/i);
  assert.match(text, /NYC Public Schools[^.]*109,174 Goods transactions and \$945\.0 million in contract value/i);
  assert.match(text, /(?:DCAS|Citywide Administrative Services)[^.]*465 Goods transactions and \$1\.386 billion in contract value/i);
  assert.match(text, /check payments|verify payments/i);
  assert.match(text, /requested an extension[^.]*halal chicken/i);
  assert.match(text, /under the proposal[^.]*contracted food distributors[^.]*school kitchens/i);
  assert.match(text, /30 listed summer halal meal (?:locations|sites)/i);
  assert.match(text, /June 29[–-]September 4, 2026/);
  assert.match(text, /39,426,798 school-year lunches through December 31, 2025/);
  assert.match(text, /no separate count for halal meals/i);
  assert.match(text, /April 1, 2027/);
  assert.match(text, /halal meals requested/i);
}

async function evidence(page, main, activate) {
  const table = main.getByRole('table').filter({ has: page.getByRole('rowheader', { name: 'Goods', exact: true }) });
  await table.getByRole('columnheader', { name: 'Transactions', exact: true }).waitFor();
  await table.getByRole('columnheader', { name: /Awarded value/i }).waitFor();
  for (const [label, count, value, share] of published) {
    const row = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: label, exact: true }) });
    const values = row.getByRole('cell');
    assert.equal(await values.nth(0).innerText(), count);
    const dollars = await values.nth(1).innerText();
    assert.ok(dollars.includes(value) && dollars.includes(share), label + ' publishes its rounded contract value and share');
  }
  // Read the sources in native disclosures when initially collapsed.
  for (const disclosure of await main.locator('details').all()) {
    const summary = disclosure.locator(':scope > summary');
    if (await summary.isVisible() && !await disclosure.evaluate(node => node.open)) await activate(summary);
  }
  expectContext(await main.innerText());
  for (const source of sources) await byHref(main, source).first().waitFor();
  const schoolFood = main.locator('summary').filter({ hasText: /^How would halal chicken reach school kitchens\?$/ }).locator('..');
  for (const source of [summerRoster, summerProgram, schoolMealWorkbook, schoolMealReport]) await byHref(schoolFood, source).waitFor();
  assert.equal(await schoolFood.getByRole('table').count(), 0, 'The buyer disclosure points to the borough comparison without repeating the table');
  assert.ok(await table.evaluate(node => {
    const rect = node.getBoundingClientRect();
    return rect.left >= -1 && rect.right <= innerWidth + 1 && node.scrollWidth <= node.clientWidth + 1;
  }), 'All three table columns must fit the viewport');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function download(page, control, name, activate) {
  const [file] = await Promise.all([page.waitForEvent('download'), activate(control)]);
  assert.equal(file.suggestedFilename(), name);
  assert.equal(await file.failure(), null);
  const bytes = await readFile(await file.path());
  // Ignore recurring page furniture when comparing the same three pages
  // of notes in the standalone PDF and in the source library's report.
  const text = pdfText(bytes)
    .replace(/(?:CITY BUYERS · FY 2026|City buyers) \d+ \/ \d+/g, '')
    .replace(/(?:flow\. )?(?:Source notes for New York City|New York City market research)/g, '')
    .replace(/\s+/g, ' ');
  expectContext(text);
  for (const [label, count, value, share] of published) {
    const line = label + ' · ' + value + ' · ' + share + ' of contract value · ' + count + ' procurement transactions';
    assert.ok(text.includes(line), label + ' must match the source table');
  }
  assert.ok(text.includes('$35,885,679,948.48'));
  const joined = text.replace(/\s/g, '');
  for (const url of sources) assert.ok(joined.includes(url), url);
  const start = joined.indexOf('NYCmayoralagencies·July1,2025-June30,2026209,352');
  assert.ok(start > 0);
  return { notes: joined.slice(start), bytes };
}

async function exercise(width, javaScriptEnabled = true) {
  const mobile = width === 320;
  const context = await browser.newContext({
    viewport: { width, height: 844 }, hasTouch: mobile, isMobile: mobile, javaScriptEnabled,
    acceptDownloads: true, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  try {
    await context.route('**/*', route => {
      const request = route.request();
      return new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    const main = javaScriptEnabled ? page.locator('#fe-content') : page.getByRole('main');
    const activate = control => mobile && javaScriptEnabled ? control.tap() : control.press('Enter');
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    let buyerNotes;
    for (const from of javaScriptEnabled ? [plan, hub] : [hub]) {
      const response = await page.goto(origin + from, { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200);
      const handoff = link(main, 'Explore City buyers');
      assert.equal(await handoff.getAttribute('href'), buyers);
      await activate(handoff);
      await page.waitForURL(origin + buyers);
      await main.getByRole('heading', { level: 1, name: 'New York City buyers', exact: true }).waitFor();
      await evidence(page, main, activate);
      const fileLink = link(main, 'Download city buyer notes (PDF)');
      assert.equal(await fileLink.getAttribute('href'), downloadPath);
      assert.equal(await fileLink.getAttribute('download'), filename);
      const notes = await download(page, fileLink, filename, activate);
      if (buyerNotes) assert.deepEqual(notes.bytes, buyerNotes.bytes);
      buyerNotes = notes;
      await page.goBack();
      await page.waitForURL(origin + from);
      await handoff.waitFor();
    }
    if (javaScriptEnabled) {
      await page.goto(origin + library, { waitUntil: 'domcontentloaded' });
      await evidence(page, main, activate);
      const report = await download(page, main.getByRole('button', { name: 'Download source notes (PDF)', exact: true }), 'flow-nyc-sources-buyers.pdf', activate);
      assert.equal(report.notes, buyerNotes.notes, 'The library includes the same buyer notes as the standalone brief');
    } else {
      const response = await context.request.get(origin + downloadPath, { maxRedirects: 0 });
      assert.equal(response.status(), 200);
      assert.match(response.headers()['content-type'], /^application\/pdf\b/i);
      assert.deepEqual(await response.body(), buyerNotes.bytes);
    }

    await page.goto(origin + buyers, { waitUntil: 'domcontentloaded' });
    const schoolSummary = main.locator('summary').filter({ hasText: /^How would halal chicken reach school kitchens\?$/ });
    await activate(schoolSummary);
    const schoolLink = link(main, 'Explore halal school meals by borough');
    assert.equal(await schoolLink.getAttribute('href'), schoolMealsAtlas);
    await activate(schoolLink);
    await page.waitForURL(origin + schoolMealsAtlas);
    if (javaScriptEnabled) {
      await main.getByRole('button', { name: 'Halal school meals', pressed: true, exact: true }).waitFor();
      await main.getByRole('heading', { name: 'Summer halal meal locations by borough', exact: true }).waitFor();
      await page.waitForFunction(() => document.activeElement?.id === 'summer-halal-meal-locations');
    } else {
      await page.locator('summary#summer-halal-meal-locations').waitFor();
    }
    assert.deepEqual(errors, []);
    console.log(width + 'px ' + (javaScriptEnabled ? (mobile ? 'touch' : 'keyboard') : 'without JavaScript') + ' passed buyer navigation, exact counts, agency example, sources and genuine downloads.');
  } finally { await context.close(); }
}

try {
  await exercise(320);
  await exercise(1280);
  // Vite dev renders the client only. The default run includes the generated build documents.
  if (!process.argv.includes('--interactive-only')) await exercise(320, false);
} finally { await browser.close(); }
