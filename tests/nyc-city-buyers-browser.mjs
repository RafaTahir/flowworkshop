/** Exercise the public City buyer handoffs, evidence and downloads against a built Flow app. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const plan = '/#/entry/new-york?industry=all';
const hub = '/nyc/industries';
const buyers = '/nyc/city-buyers';
const library = '/#/nyc/sources?topic=buyers';
const filename = 'flow-nyc-city-buyers.txt';
const downloadPath = buyers + '/' + filename;
const appendix = 'https://www.nyc.gov/assets/mocs/downloads/Resources/citywide-indicator-reports/2026/AppendixC_2026.xlsx';
const passport = 'https://passport.cityofnewyork.us/page.aspx/en/rfp/request_browse_public';
const checkbook = 'https://www.checkbooknyc.com/';
const sources = [
  appendix, passport, checkbook,
  'https://infohub.nyced.org/in-our-schools/working-with-the-doe/contracts-and-purchasing/open-doe-solicitations/request-for-bids',
  'https://www.nyc.gov/site/dcas/business/what-we-buy-citywide.page',
  'https://www.nyc.gov/assets/dcas/downloads/pdf/cityrecord/2026/cityrecord-06-25-26.pdf#page=16',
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
  const text = await readFile(await file.path(), 'utf8');
  expectContext(text);
  for (const [label, count, value, share] of published) {
    const line = text.split(/\r?\n/).find(line => line.startsWith(label + ' · '));
    assert.ok(line && [count, value, share].every(item => line.includes(item)), label + ' must match the source table');
  }
  assert.ok(text.includes('$35,885,679,948.48'));
  assert.ok(sources.every(url => text.includes(url)));
  return text;
}

async function exercise(width, javaScriptEnabled = true) {
  const mobile = width === 320;
  const context = await browser.newContext({
    viewport: { width, height: 844 }, hasTouch: mobile, isMobile: mobile, javaScriptEnabled,
    acceptDownloads: true, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  try {
    const page = await context.newPage();
    const main = javaScriptEnabled ? page.locator('#fe-content') : page.getByRole('main');
    const activate = control => mobile ? control.tap() : control.press('Enter');
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    let buyerNotes;
    for (const from of javaScriptEnabled ? [plan, hub] : [hub]) {
      const response = await page.goto(origin + from, { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200);
      const handoff = javaScriptEnabled ? link(main, 'Explore City buyers') : byHref(main, buyers).first();
      assert.equal(await handoff.getAttribute('href'), buyers);
      await activate(handoff);
      await page.waitForURL(origin + buyers);
      await main.getByRole('heading', { level: 1, name: 'New York City buyers', exact: true }).waitFor();
      await evidence(page, main, activate);
      const fileLink = link(main, 'Download city buyer notes');
      assert.equal(await fileLink.getAttribute('href'), downloadPath);
      assert.equal(await fileLink.getAttribute('download'), filename);
      const notes = await download(page, fileLink, filename, activate);
      if (buyerNotes) assert.equal(notes, buyerNotes);
      buyerNotes = notes;
      await page.goBack();
      await page.waitForURL(origin + from);
      await handoff.waitFor();
    }
    if (javaScriptEnabled) {
      await page.goto(origin + library, { waitUntil: 'domcontentloaded' });
      await evidence(page, main, activate);
      const notes = await download(page, main.getByRole('button', { name: 'Download source notes', exact: true }), 'flow-nyc-sources-buyers.txt', activate);
      assert.ok(notes.includes(buyerNotes.trim()), 'The library includes the same buyer notes as the standalone brief');
    } else {
      const response = await context.request.get(origin + downloadPath, { maxRedirects: 0 });
      assert.equal(response.status(), 200);
      assert.match(response.headers()['content-type'], /^text\/plain\b/i);
      assert.equal(await response.text(), buyerNotes);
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
