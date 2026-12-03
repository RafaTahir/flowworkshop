/** Verify the investing guide's annual fee examples and exports in Chromium. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const path = '/nyc/investing';
const productsAnchor = '#fi-products';
const categories = {
  all: 'All products', screening: 'Screening', selfDirected: 'Self-directed',
  managed: 'Managed', fund: 'Fund', mainstream: 'Mainstream membership',
};
const providers = {
  screening: ['Zoya Pro', 'Musaffa Premium'],
  selfDirected: ['Musaffa Self-Directed', 'Manzil Trading', 'Robinhood self-directed cash account'],
  managed: ['Wahed Invest', 'Musaffa Managed'],
  fund: ['SPUS'],
  mainstream: ['Robinhood Gold'],
};
const proposal = 'Proposed $5 screening plan';
const spusProspectus = 'https://www.sec.gov/Archives/edgar/data/1742912/000199937126007133/spus-497k_033026.htm';
const feeScope = /Each amount covers the service named/i;
const amounts = { 100: '0.45', 1000: '4.50', 10000: '45', 25000: '112.50' };
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

const summary = page => page.locator('details > summary').filter({ hasText: /^Compare annual costs$/ });
const panel = page => summary(page).locator('..');
const presets = page => panel(page).getByRole('group', { name: 'Example balance', exact: true });
const balanceButton = (page, value, pressed) => presets(page).getByRole('button', { name: money.format(value), exact: true, pressed });
const rows = page => panel(page).getByRole('list', { name: 'Annual fee examples', exact: true }).locator(':scope > li');
const cards = page => page.getByRole('list', { name: 'Product comparison', exact: true }).locator(':scope > li');
const cardPrices = page => cards(page).locator('.fi-price').allTextContents();

function feeRow(page, name) {
  return rows(page).filter({ has: page.getByText(name, { exact: true }) });
}

async function expectCost(page, name, amount) {
  const pattern = new RegExp('^\\$' + amount.replace('.', '\\.') + (amount.includes('.') ? '' : '(?:\\.00)?') + '(?: per year| annually|/year)?$');
  await feeRow(page, name).getByText(pattern).waitFor();
}

async function expectBalance(page, value) {
  await balanceButton(page, value, true).waitFor();
  assert.equal(await presets(page).getByRole('button', { pressed: true }).count(), 1);
  await panel(page).getByText(`Annual fees at ${money.format(value)}`, { exact: true }).waitFor();
  await expectCost(page, proposal, '60');
}

async function expectCategory(page, category) {
  await page.getByRole('button', { name: categories[category], exact: true, pressed: true }).waitFor();
  const expected = category === 'all' ? Object.values(providers).flat() : providers[category];
  for (const name of expected) {
    await cards(page).getByRole('heading', { name, exact: true }).waitFor();
    await feeRow(page, name).waitFor();
  }
  assert.equal(await cards(page).count(), expected.length);
  assert.equal(await rows(page).count(), expected.length + 1);
}

async function expectWidth(page, width) {
  assert.ok(await page.evaluate(size => document.documentElement.scrollWidth <= size + 1, width));
  assert.ok(await panel(page).evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'The open fee panel must fit without horizontal scrolling');
}

async function sourceLink(page) {
  const source = feeRow(page, 'SPUS').getByRole('link').filter({ hasText: /prospectus|source/i });
  await source.waitFor();
  assert.equal(await source.getAttribute('href'), spusProspectus);
  await source.focus();
  assert.equal(await source.evaluate(el => el === document.activeElement), true);
}

async function download(page, buttonName, filename) {
  const trigger = page.getByRole('button', { name: buttonName, exact: true });
  const [file] = await Promise.all([page.waitForEvent('download'), trigger.press('Enter')]);
  assert.equal(file.suggestedFilename(), filename);
  assert.equal(await file.failure(), null);
  return readFile(await file.path(), 'utf8');
}

async function withPhone(width, exercise) {
  const context = await browser.newContext({
    viewport: { width, height: 844 }, isMobile: true, hasTouch: true, acceptDownloads: true,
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

try {
  await withPhone(390, async page => {
    await page.goto(origin + path + productsAnchor, { waitUntil: 'domcontentloaded' });
    await summary(page).waitFor();
    assert.equal(await panel(page).getAttribute('open'), null);
    await presets(page).waitFor({ state: 'hidden' });
    const originalPrices = await cardPrices(page);
    assert.equal(originalPrices.length, Object.values(providers).flat().length);
    assert.ok(originalPrices.every(price => price.trim()));
    await summary(page).press('Enter');
    await expectBalance(page, 10000);
    assert.deepEqual(await presets(page).getByRole('button').allTextContents(), [100, 1000, 10000, 25000].map(value => money.format(value)));
    await panel(page).getByText(feeScope).waitFor();
    await expectCategory(page, 'all');
    await expectWidth(page, 390);

    await page.getByRole('button', { name: 'Fund', exact: true }).press('Enter');
    await expectCategory(page, 'fund');
    await expectBalance(page, 10000);
    await expectCost(page, 'SPUS', amounts[10000]);
    for (const [balance, key] of [[100, 'Enter'], [1000, 'Space'], [10000, 'Enter'], [25000, 'Space']]) {
      await balanceButton(page, balance).press(key);
      await expectBalance(page, balance);
      await expectCost(page, 'SPUS', amounts[balance]);
      assert.equal(await balanceButton(page, balance).evaluate(el => el === document.activeElement), true);
    }
    await sourceLink(page);
    await summary(page).press('Space');
    await presets(page).waitFor({ state: 'hidden' });
    await summary(page).press('Enter');
    await expectBalance(page, 25000);

    for (const category of ['screening', 'selfDirected', 'managed', 'mainstream', 'all']) {
      await page.getByRole('button', { name: categories[category], exact: true }).press('Enter');
      await expectCategory(page, category);
      await expectBalance(page, 25000);
      if (category === 'managed') {
        const wahed = feeRow(page, 'Wahed Invest');
        await wahed.getByText('$60–$182.50', { exact: true }).waitFor();
        await wahed.getByText(/0%–100% fee-eligible holdings.*exempts Wahed-fund holdings from the percentage charge/).waitFor();
      }
    }
    assert.deepEqual(await cardPrices(page), originalPrices);
    await expectWidth(page, 390);
  });
  console.log('390px disclosure and keyboard presets, all categories, retained cards and publisher links passed.');

  await withPhone(320, async page => {
    await page.addInitScript(() => {
      window.SpeechRecognition = class {
        processLocally = true;
        static async available() { return 'available'; }
        start() {}
        abort() {}
        stop() {
          this.onresult({ results: [[{ transcript: window.testTranscript ?? 'pick my own stocks' }]] });
          this.onend();
        }
      };
    });
    const recipient = origin + path + '?balance=25000&filter=fund' + productsAnchor;
    const normalized = origin + path + '?filter=fund&balance=25000' + productsAnchor;
    await page.goto(recipient, { waitUntil: 'domcontentloaded' });
    await page.waitForURL(normalized);
    await expectCategory(page, 'fund');
    await expectBalance(page, 25000);
    await expectCost(page, 'SPUS', amounts[25000]);
    for (const balance of [100, 1000, 10000, 25000]) {
      await balanceButton(page, balance).tap();
      await expectBalance(page, balance);
      await expectCost(page, 'SPUS', amounts[balance]);
    }
    await sourceLink(page);
    await expectWidth(page, 320);
    const comparison = await download(page, 'Download comparison', 'flow-us-investing-comparison.txt');
    const research = await download(page, 'Download research', 'flow-nyc-halal-investing-research.txt');
    for (const text of [comparison, research]) {
      const fees = text.split('\nAnnual fees at $25,000\n')[1];
      assert.ok(fees, 'The export must include the selected annual balance');
      assert.match(fees, feeScope);
      assert.match(fees, /SPUS[^\n]*\$112\.50/);
      assert.match(fees, /fund operating expenses/i);
      assert.match(fees, /proposed[^\n]*\$60\b/i);
      assert.ok(fees.includes(spusProspectus));
    }
    assert.doesNotMatch(comparison, /Wahed Invest|Musaffa Managed|Robinhood Gold/);
    assert.match(research, /Wahed Invest/);
    const shared = page.url();
    assert.equal(new URL(shared).search, '?filter=fund&balance=25000');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForURL(shared);
    await expectBalance(page, 25000);
    await expectCategory(page, 'fund');

    await page.getByRole('button', { name: 'Speak a service', exact: true }).tap();
    await page.getByRole('button', { name: 'Finish speaking', exact: true }).tap();
    assert.equal(await page.getByRole('textbox', { name: 'Review your spoken answer' }).inputValue(), 'pick my own stocks');
    assert.equal(page.url(), shared);
    await page.getByRole('button', { name: 'Use this answer', exact: true }).tap();
    await expectCategory(page, 'selfDirected');
    await expectBalance(page, 25000);
    await expectCost(page, 'Manzil Trading', '148');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Self-directed');
    const direct = await download(page, 'Download comparison', 'flow-us-investing-comparison.txt');
    assert.match(direct, /Manzil Trading[^\n]*\$148/);
    assert.ok(direct.includes('Alpaca Securities LLC') && direct.includes('https://reports.adviserinfo.sec.gov/crs/crs_308500.pdf'));
    assert.doesNotMatch(direct, /Musaffa Managed|Robinhood Gold/);

    await page.getByRole('button', { name: 'All products', exact: true }).tap();
    await expectCategory(page, 'all');
    await expectBalance(page, 25000);
    await page.evaluate(() => { window.testTranscript = 'a hundred dollars'; });
    await page.getByRole('button', { name: 'Speak a balance', exact: true }).tap();
    await page.getByRole('button', { name: 'Finish speaking', exact: true }).tap();
    await page.getByRole('button', { name: 'Use this answer', exact: true }).tap();
    await expectBalance(page, 100);
    await feeRow(page, 'Musaffa Managed').getByText('Below $500 minimum', { exact: true }).waitFor();
    const starter = await download(page, 'Download comparison', 'flow-us-investing-comparison.txt');
    assert.match(starter, /Annual fees at \$100\n/);
    assert.match(starter, /60% of this example balance/);
    assert.match(starter, /Musaffa Managed[^\n]*Below \$500 minimum/);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectBalance(page, 100);
    await expectWidth(page, 320);
  });
  console.log('320px shared balance, touch presets, reload, fee scope and actual full and filtered downloads passed.');
} finally {
  await browser.close();
}
