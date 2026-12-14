/** Verify annual fee examples and exports in Chromium. Use pdftotext or FLOW_PDF_PYTHON with pypdf. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import ExcelJS from 'exceljs';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const checkNative = !process.argv.includes('--interactive-only');
const path = '/nyc/investing';
const productsAnchor = '#fi-products';
const categories = {
  all: 'All products', screening: 'Screening', selfDirected: 'Self-directed',
  managed: 'Managed', fund: 'Fund', mainstream: 'Mainstream membership',
};
const balances = [100, 1000, 10000, 25000];
const funds = {
  SPUS: {
    ratio: '0.45%', amounts: { 100: '0.45', 1000: '4.50', 10000: '45', 25000: '112.50' },
    prospectus: 'https://www.sec.gov/Archives/edgar/data/1742912/000199937126007133/spus-497k_033026.htm',
  },
  HLAL: {
    ratio: '0.50%', amounts: { 100: '0.50', 1000: '5', 10000: '50', 25000: '125' },
    prospectus: 'https://www.sec.gov/Archives/edgar/data/1683471/000089418926029110/hlalsummary.htm',
  },
};
const pennyName = 'Penny Pro';
const pennyCost = '$19.99 or $29.99 yearly';
const pennySources = [
  'https://apps.apple.com/us/app/penny-halal-portfolio-tracker/id6758650986',
  'https://www.getpenny.org/',
  'https://www.getpenny.org/methodology',
];
const plusName = 'halal.sh Plus';
const plusCost = '$70 or $84';
const plusSources = ['https://halal.sh/plans', 'https://halal.sh/terms', 'https://halal.sh/'];
const screenerExamples = [
  { index: 3, name: pennyName, cost: pennyCost, sources: pennySources, first: 19.99, second: 29.99 },
  { index: 4, name: plusName, cost: plusCost, sources: plusSources, first: 70, second: 84 },
];
const providers = {
  screening: ['Zoya Pro', 'Musaffa Premium', pennyName, plusName],
  selfDirected: ['Musaffa Self-Directed', 'Manzil Trading', 'Robinhood self-directed cash account'],
  managed: ['Wahed Invest', 'Musaffa Managed'],
  fund: Object.keys(funds),
  mainstream: ['Robinhood Gold'],
};
const proposal = 'Proposed $5 screening plan';
const feeScope = /Each amount covers the service named/i;
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const holdingsHeading = 'Three stocks both funds held';
const holdingsPeriod = 'August 31, 2026 · Share of each fund’s net assets';
const sharedHoldings = [
  ['NVIDIA', '13.81%', '12.80%'],
  ['Apple', '12.02%', '11.61%'],
  ['Microsoft', '9.73%', '9.55%'],
  ['Three stocks combined', '35.56%', '33.96%'],
];
const filings = [
  'https://www.sec.gov/Archives/edgar/data/1742912/000200032426005927/spus-soi_83126.htm',
  'https://www.sec.gov/Archives/edgar/data/1683471/000119312526427557/wahedshariah.htm',
];
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

const summary = page => page.locator('details > summary').filter({ hasText: /^Compare annual costs$/ });
const holdings = page => page.locator('details > summary').filter({ hasText: /^Three stocks both funds held$/ });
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
  if (category === 'fund') assert.deepEqual(await cards(page).getByRole('heading').allTextContents(), expected);
  if (category === 'all' || category === 'screening') {
    const headings = await cards(page).getByRole('heading').allTextContents();
    const feeNames = await rows(page).locator('.fi-annual-head > strong:first-child').allTextContents();
    assert.deepEqual(headings.slice(0, providers.screening.length), providers.screening);
    assert.deepEqual(feeNames.slice(0, providers.screening.length + 1), [proposal, ...providers.screening]);
    for (const { name, cost } of screenerExamples) await feeRow(page, name).getByText(cost, { exact: true }).waitFor();
  }
  await holdings(page).waitFor({ state: ['all', 'fund'].includes(category) ? 'visible' : 'detached' });
}

async function expectWidth(page, width) {
  assert.ok(await page.evaluate(size => document.documentElement.scrollWidth <= size + 1, width));
  assert.ok(await panel(page).evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'The open fee panel must fit without horizontal scrolling');
}

function expectFundScope(text, name, ratio) {
  assert.ok(text.includes(ratio), name);
  assert.match(text, /annual fund operating expenses/i);
  assert.match(text, /full (?:example )?balance/i);
  assert.match(text, /brokerage.*bid[–-]ask spread/i);
}

async function expectFundCosts(page, balance) {
  for (const [name, { amounts }] of Object.entries(funds)) await expectCost(page, name, amounts[balance]);
}

async function checkFundSources(page) {
  for (const [name, { ratio, prospectus }] of Object.entries(funds)) {
    const row = feeRow(page, name);
    await row.locator('summary').press('Enter');
    expectFundScope(await row.innerText(), name, ratio);
    const source = row.getByRole('link').filter({ hasText: /prospectus/i });
    await source.waitFor();
    assert.equal(await source.getAttribute('href'), prospectus);
    await source.focus();
    assert.equal(await source.evaluate(el => el === document.activeElement), true);
  }
}

function checkFundExport(text, balance) {
  const fees = text.split(`Annual fees at ${money.format(balance)} `)[1];
  assert.ok(fees, 'The export must include the selected annual balance');
  assert.match(fees, feeScope);
  assert.ok(fees.includes(proposal + ' · $60'));
  for (const [name, { amounts, ratio, prospectus }] of Object.entries(funds)) {
    const row = fees.indexOf(`${name} · $${amounts[balance]} `);
    assert.ok(row >= 0, name + ' is missing at ' + money.format(balance));
    const source = fees.indexOf(prospectus, row);
    assert.ok(source > row, name + ' prospectus');
    expectFundScope(fees.slice(row, source), name, ratio);
  }
}

async function checkHoldings(disclosure) {
  const table = disclosure.getByRole('table');
  await table.waitFor();
  assert.equal(await table.locator('caption').innerText(), holdingsPeriod);
  assert.deepEqual(await table.getByRole('columnheader').allTextContents(), ['Company', 'SPUS', 'HLAL']);
  assert.deepEqual(await table.getByRole('rowheader').allTextContents(), sharedHoldings.map(([name]) => name));
  for (const [name, spus, hlal] of sharedHoldings) {
    const row = table.getByRole('row').filter({ has: disclosure.page().getByRole('rowheader', { name, exact: true }) });
    assert.deepEqual(await row.getByRole('cell').allTextContents(), [spus, hlal]);
  }
  await disclosure.getByText(/total net assets/).waitFor();
  for (const url of filings) await disclosure.locator(`a[href="${url}"]`).waitFor();
}

function checkHoldingsExport(text) {
  assert.ok(text.includes(holdingsHeading));
  assert.ok(text.includes(holdingsPeriod));
  for (const [company, spus, hlal] of sharedHoldings) assert.ok(text.includes(`${company} · SPUS ${spus} · HLAL ${hlal}`), company);
  for (const url of filings) assert.ok(text.includes(url), url);
}

async function download(page, name, filename, role = 'button') {
  const trigger = page.getByRole(role, { name, exact: true });
  const [file] = await Promise.all([page.waitForEvent('download'), trigger.press('Enter')]);
  assert.equal(file.suggestedFilename(), filename);
  assert.equal(await file.failure(), null);
  return readFile(await file.path());
}

async function checkScreeningPrices(page) {
  const report = await downloadPdf(page, 'Monthly prices', 'flow-nyc-monthly-screening-prices.pdf', 'link');
  assert.match(report, /Gap vs \$60.*\$59\.88.*\$240\.00/);
  const bytes = await download(page, 'Test a price (Excel)', 'flow-nyc-monthly-screening-prices.xlsx', 'link');
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  assert.deepEqual(book.worksheets.map(s => s.name), ['Investing subscriptions', 'Screening prices', 'Sources']);
  assert.equal(book.worksheets[0].getCell('C6').value, null);
  assert.equal(book.worksheets[0].getCell('E13').result, 180);
  assert.equal(book.getWorksheet('Sources').getColumn(1).values.filter(cell => cell?.hyperlink).length, 8);
  assert.equal(book.getWorksheet('Screening prices').getCell('G7').result, -40.01);
}

async function checkPreferences(page, selector, workbook) {
  const study = page.locator(selector);
  const toggle = study.locator('summary');
  await toggle.tap();
  assert.equal(await study.getByRole('table').count(), 5);
  assert.equal(await study.getByRole('row').count(), 22);
  if (selector === '.fi-preferences') {
    const consistent = await study.getByRole('table').evaluateAll(tables => tables.every(table => {
      const tracks = Array.from(table.querySelectorAll('.fi-revenue > span'), bar => bar.getBoundingClientRect().width);
      return tracks.length && Math.min(...tracks) > 0 && Math.max(...tracks) - Math.min(...tracks) < 1;
    }));
    assert.ok(consistent, 'Each set of answers uses one consistent bar scale');
  }
  for (const value of ['23%', '21 of 46', '24 of 45', '3 of 52', '6 of 8']) {
    assert.ok(await study.getByText(value, { exact: true }).isVisible());
  }
  await expectWidth(page, 320);
  const pdf = await downloadPdf(page, 'Download preference charts', 'flow-nyc-investing-preferences.pdf', 'link');
  for (const value of ['New York State', '39 responses', 'Answers out of 46', 'Answers out of 45', 'Strict AAOIFI', '3 of 52', '6 of 8', 'CC BY 4.0']) {
    assert.ok(pdf.includes(value), value);
  }
  assert.equal(workbook.getWorksheet('NY topics').getCell('B7').value, 0.23);
  const sheet = workbook.getWorksheet('Product preferences');
  assert.equal(sheet.getCell('E6').result, 21 / 46);
  assert.equal(sheet.getCell('E9').result, 24 / 45);
  assert.equal(sheet.getCell('E17').result, 3 / 52);
  assert.equal(sheet.getCell('E18').result, 6 / 8);
  await toggle.tap();
  const banks = page.locator(selector.replace('preferences', 'bank-access'));
  const bankToggle = banks.locator('summary');
  await bankToggle.tap();
  const table = banks.getByRole('table', { name: /Households without a bank account/ });
  assert.equal(await table.getByRole('row').count(), 7);
  assert.equal(await banks.getByRole('link', { name: /Where Are the Unbanked/ }).count(), 1);
  const access = workbook.getWorksheet('Bank access');
  const survey = banks.getByRole('table', { name: /Ever had difficulty/ });
  assert.deepEqual(await survey.getByRole('rowheader').allTextContents(), ['Muslim adults', 'General public']);
  assert.deepEqual(await survey.getByRole('cell').allTextContents(), ['27%', '814', '12%', '1,001']);
  assert.equal(workbook.getWorksheet('US bank survey').getCell('C7').value, 1001);
  for (const [area, share, households, index] of [['Bronx', '13.5%', 72500, 6], ['Queens', '4.9%', 42600, 9], ['NYC', '7.0%', 238900, 12]]) {
    const row = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: area === 'NYC' ? /NYC|New York City/ : area }) });
    assert.deepEqual(await row.getByRole('cell').allTextContents(), [share, households.toLocaleString('en-US')]);
    assert.equal(access.getCell('E' + index).value, households);
  }
  await expectWidth(page, 320);
  await bankToggle.tap();
  const comparisons = page.locator(selector.replace('preferences', 'market-study'));
  const dividends = page.locator(selector.replace('preferences', 'dividends'));
  await dividends.locator('summary').tap();
  assert.equal(await dividends.getByRole('row').count(), 7);
  const overall = dividends.getByRole('row').filter({ hasText: '4,211,700' });
  assert.match(await overall.textContent(), /20\.3%.*855,450 of 4,211,700/);
  assert.ok(await dividends.getByText('15.8%', { exact: true }).isVisible());
  const returns = workbook.getWorksheet('Dividend returns');
  assert.equal(returns.getCell('D9').result, 188780 / 1193520);
  assert.equal(returns.getCell('D12').result, 855450 / 4211700);
  const dividendPage = await downloadPdf(page, 'Dividend chart', 'flow-nyc-citywide-dividends.pdf', 'link');
  assert.match(dividendPage, /In New York City, 855,450 of 4,211,700.*40\.2%.*15\.8%/);
  await expectWidth(page, 320);
  await dividends.locator('summary').tap();
  const plans = page.locator(selector.replace('preferences', 'plan-assets'));
  const prompt = plans.locator('#fi-plan-assets');
  await prompt.tap();
  const totals = plans.getByRole('table', { name: /457 and 401/ });
  assert.deepEqual(await totals.getByRole('cell').allTextContents(), ['$112.3m', '0.34%', '$145.0m', '0.40%']);
  assert.equal(workbook.getWorksheet('NYC plan assets').getCell('E8').result, 117085 / 29323125);
  assert.equal(workbook.getWorksheet('Fund holdings').getCell('E6').result, 433028840 / 3135924601);
  await plans.getByText(/573 stocks.*30\.12%/).waitFor();
  assert.equal(workbook.getWorksheet('NYC fund profile').getCell('B6').value, 7.33 / 100);
  assert.ok(Math.abs(workbook.getWorksheet('NYC fund profile').getCell('B14').result - .154) < 1e-9);
  const show = selector === '.fi-preferences' ? plans.getByRole('button', { name: 'Show answer' }) : plans.locator('details > summary').filter({hasText:'Show answer'});
  await show.tap();
  await plans.getByText(/SPUS held 35\.56% and HLAL held 33\.96%/).waitFor();
  await plans.getByText(/NVIDIA appears in the June NYC profile/).waitFor();
  await expectWidth(page, 320);
  const fundPage = await downloadPdf(page, 'Fund check', 'flow-nyc-fund-check.pdf', 'link');
  for (const fact of ['35.56%', '33.96%', '2024', '2025', '0.34%', '0.40%', '573 stocks', '30.12%', '7.33%']) assert.ok(fundPage.includes(fact), fact);
  await prompt.tap();
  assert.equal(await comparisons.count(), 2);
  for (const [index, examples] of [['38%', '188'], ['Over 12,000', '$280,818', '$310,311', '-$43,776', '-$29,493']].entries()) {
    const group = comparisons.nth(index);
    assert.equal(await group.evaluate(node => node.open), false);
    await group.locator('summary').tap();
    assert.equal(await group.getByRole('table').count(), 2);
    for (const value of examples) await group.getByText(value, { exact: true }).waitFor();
    await expectWidth(page, 320);
    await group.locator('summary').tap();
  }
}

async function downloadPdf(page, name, filename, role) {
  const bytes = await download(page, name + ' (PDF)', filename, role);
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  const extract = 'import io,sys; from pypdf import PdfReader; ' +
    'sys.stdout.buffer.write(" ".join(p.extract_text() for p in PdfReader(io.BytesIO(sys.stdin.buffer.read())).pages).encode("utf-8"))';
  const result = process.env.FLOW_PDF_PYTHON
    ? spawnSync(process.env.FLOW_PDF_PYTHON, ['-c', extract], { input: bytes })
    : spawnSync('pdftotext', ['-raw', '-', '-'], { input: bytes });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr.toString());
  return result.stdout.toString().replace(/\s+/g, ' ');
}

async function checkFundWorkbook(page, balance) {
  const bytes = await download(page, 'Download costs (Excel)', `flow-nyc-investing-fund-${balance}-annual-costs.xlsx`);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Annual costs', 'Assumptions', 'Sources']);
  const costs = book.getWorksheet('Annual costs');
  assert.equal(costs.rowCount, 8);
  assert.equal(costs.getCell('A6').value, proposal);
  for (const [index, [name, fund]] of Object.entries(funds).entries()) {
    const row = 7 + index;
    assert.equal(costs.getCell('A' + row).value, name);
    assert.equal(costs.getCell('D' + row).value, Number(fund.amounts[balance]));
    assert.equal(costs.getCell('E' + row).result, Number(fund.amounts[balance]) / balance);
    assert.equal(book.getWorksheet('Sources').getCell('B' + row).hyperlink, fund.prospectus);
  }
}

async function checkScreeningComparison(page) {
  await speakService(page, 'Penny');
  await expectCategory(page, 'screening');
  await expectBalance(page, 25000);
  await page.waitForFunction(name => document.activeElement?.textContent?.trim() === name, pennyName);
  assert.equal(new URL(page.url()).search, '?filter=screening&balance=25000');
  const row = feeRow(page, pennyName);
  await row.getByText('0.08% or 0.12%', { exact: true }).waitFor();
  await row.locator('summary').tap();
  await row.getByText(/Twelve monthly payments would total \$59\.88 or \$83\.88/).waitFor();
  for (const url of pennySources) await row.locator(`a[href="${url}"]`).waitFor();
  await speakService(page, 'halal dot sh');
  await page.waitForFunction(name => document.activeElement?.textContent?.trim() === name, plusName);
  await expectBalance(page, 25000);
  const plus = feeRow(page, plusName);
  await plus.getByText('0.28% or 0.34%', { exact: true }).waitFor();
  await plus.locator('summary').tap();
  await plus.getByText(/Twelve monthly payments of \$7 total \$84.*exclude the 14-day trial/).waitFor();
  for (const url of plusSources) await plus.locator(`a[href="${url}"]`).waitFor();
  await expectWidth(page, 320);

  const pdf = await downloadPdf(page, 'Download comparison', 'flow-us-investing-comparison.pdf');
  assert.ok(pdf.includes(pennyName + ' · ' + pennyCost));
  assert.ok(pdf.includes('Penny Pro · App Store list') && pdf.includes('Penny Pro · website'));
  assert.ok(pdf.includes(plusName + ' · ' + plusCost));
  assert.ok(pdf.includes('halal.sh Plus · prepaid') && pdf.includes('halal.sh Plus · 12 payments'));
  assert.ok(pdf.includes('exclude the 14-day trial'));
  assert.doesNotMatch(pdf, /Manzil Trading|Wahed Invest|Robinhood Gold/);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await download(page, 'Download costs (Excel)', 'flow-nyc-investing-screening-25000-annual-costs.xlsx'));
  const fees = book.getWorksheet('Annual costs');
  assert.equal(fees.rowCount, 6 + providers.screening.length);
  for (const { index, name, cost, first, second, sources } of screenerExamples) {
    const number = 6 + index;
    assert.equal(fees.getCell('A' + number).value, name);
    assert.equal(fees.getCell('C' + number).value, cost);
    for (const [amount, share, price] of [['D', 'E', first], ['F', 'G', second]]) {
      assert.equal(fees.getCell(amount + number).value, price);
      assert.equal(fees.getCell(share + number).result, price / 25000);
      assert.ok(fees.getCell(share + number).formula.includes(amount + number + '/25000'));
    }
    const links = [];
    book.getWorksheet('Sources').eachRow(row => {
      if (row.getCell(1).value === name) links.push(row.getCell(2).hyperlink);
    });
    assert.deepEqual(links, sources);
  }
}

function speakWithFixture(page) {
  return page.addInitScript(() => {
    // Supply only a test transcript. The real microphone and browser/cloud recognizers stay unused.
    window.SpeechRecognition = class {
      processLocally = true;
      static async available() { return 'available'; }
      start() {}
      abort() {}
      stop() {
        this.onresult({ results: [[{ transcript: window.testTranscript }]] });
        this.onend();
      }
    };
  });
}

const voiceButton = (page, name) => page.getByRole('button', { name, exact: true });
const voiceChoices = page => page.getByRole('group', { name: 'Robinhood products', exact: true });
const tap = control => control.tap();
const enter = control => control.press('Enter');

async function reviewService(page, transcript, activate, start = 'Speak a service') {
  const before = page.url();
  await page.evaluate(value => { window.testTranscript = value; }, transcript);
  await activate(voiceButton(page, start));
  await activate(voiceButton(page, 'Finish speaking'));
  assert.equal(await page.getByRole('textbox', { name: 'Review your spoken answer' }).inputValue(), transcript);
  assert.equal(page.url(), before);
}

async function speakService(page, transcript, activate = tap) {
  await reviewService(page, transcript, activate);
  await activate(voiceButton(page, 'Use this answer'));
}

async function expectVoiceChoices(page, unchanged) {
  const group = voiceChoices(page);
  await group.waitFor();
  await page.getByRole('status').filter({ hasText: /^Which Robinhood product would you like to compare\?$/ }).waitFor();
  assert.equal(page.url(), unchanged);
  assert.deepEqual(await group.getByRole('button').allTextContents(), ['Robinhood cash account', 'Robinhood Gold']);
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Robinhood cash account');
  return group;
}

async function checkVoiceRecovery(page, { category, product, transcript, balance, mobile }) {
  const activate = mobile ? tap : enter;
  await speakService(page, transcript, activate);
  await page.waitForFunction(name => document.activeElement?.textContent?.trim() === name, product);
  const original = page.url();
  const mic = voiceButton(page, 'Speak a service');

  await reviewService(page, 'Robinhood', activate);
  await activate(voiceButton(page, 'Cancel'));
  await mic.waitFor();
  assert.equal(await mic.evaluate(el => el === document.activeElement), true);
  assert.equal(page.url(), original);
  assert.equal(await voiceChoices(page).count(), 0);

  await speakService(page, 'Robinhood', activate);
  await expectVoiceChoices(page, original);
  await expectBalance(page, balance);
  await expectWidth(page, page.viewportSize().width);
  if (mobile) await tap(voiceButton(page, 'Dismiss choices'));
  else {
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'Robinhood Gold');
    await page.keyboard.press('Escape');
  }
  await voiceChoices(page).waitFor({ state: 'detached' });
  await page.waitForFunction(name => document.activeElement?.textContent?.trim() === name, categories[category]);
  assert.equal(page.url(), original);

  await speakService(page, 'Robinhood brokerage account', activate);
  await expectVoiceChoices(page, original);
  await reviewService(page, 'Robinhood', activate);
  await voiceChoices(page).waitFor({ state: 'detached' });
  await reviewService(page, mobile ? 'compare hello funds' : 'not Robinhood', activate, 'Try again');
  await activate(voiceButton(page, 'Use this answer'));
  await page.getByRole('status').filter({ hasText: /choose a service tile or try speaking again/i }).waitFor();
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Screening');
  await expectCategory(page, category);
  assert.equal(page.url(), original);
  assert.equal(await voiceChoices(page).count(), 0);
  await expectBalance(page, balance);

  await speakService(page, 'Robinhood', activate);
  const options = await expectVoiceChoices(page, original);
  const choice = mobile ? 'Robinhood Gold' : 'Robinhood cash account';
  const heading = mobile ? choice : 'Robinhood self-directed cash account';
  const chosenCategory = mobile ? 'mainstream' : 'selfDirected';
  await activate(options.getByRole('button', { name: choice, exact: true }));
  await expectCategory(page, chosenCategory);
  await page.waitForFunction(name => document.activeElement?.textContent?.trim() === name, heading);
  assert.equal(new URL(page.url()).search, `?filter=${chosenCategory}&balance=${balance}`);
  await voiceChoices(page).waitFor({ state: 'detached' });
  await expectBalance(page, balance);

  await speakService(page, transcript, activate);
  await expectCategory(page, category);
  await page.waitForFunction(name => document.activeElement?.textContent?.trim() === name, product);
  assert.equal(new URL(page.url()).search, new URL(original).search);
  await expectBalance(page, balance);
}

async function withViewport(width, exercise, javaScriptEnabled = true) {
  const mobile = width <= 390;
  const context = await browser.newContext({
    javaScriptEnabled, viewport: { width, height: 844 }, isMobile: mobile, hasTouch: mobile, acceptDownloads: true,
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
  await withViewport(390, async page => {
    await page.goto(origin + path + productsAnchor, { waitUntil: 'domcontentloaded' });
    await summary(page).waitFor();
    assert.equal(await panel(page).getAttribute('open'), null);
    await presets(page).waitFor({ state: 'hidden' });
    const originalPrices = await cardPrices(page);
    assert.equal(originalPrices.length, Object.values(providers).flat().length);
    assert.ok(originalPrices.every(price => price.trim()));
    await summary(page).press('Enter');
    await expectBalance(page, 10000);
    assert.deepEqual(await presets(page).getByRole('button').allTextContents(), balances.map(value => money.format(value)));
    await panel(page).getByText(feeScope).waitFor();
    await expectCategory(page, 'all');
    await expectWidth(page, 390);
    await checkScreeningPrices(page);

    await page.getByRole('button', { name: 'Fund', exact: true }).press('Enter');
    await expectCategory(page, 'fund');
    assert.equal(await page.locator('.fi-monthly-offers').count(), 0);
    await expectBalance(page, 10000);
    await expectFundCosts(page, 10000);
    const hlal = cards(page).filter({ has: page.getByRole('heading', { name: 'HLAL', exact: true }) });
    await hlal.getByText('0.50% annual fund operating expenses', { exact: true }).waitFor();
    await hlal.getByText(/FTSE Shariah USA Index/).waitFor();
    await hlal.getByText(/managed account has a separate advisory fee schedule.*Screening subscriptions charge for research and alerts/).waitFor();
    for (const [balance, key] of [[100, 'Enter'], [1000, 'Space'], [10000, 'Enter'], [25000, 'Space']]) {
      await balanceButton(page, balance).press(key);
      await expectBalance(page, balance);
      await expectFundCosts(page, balance);
      assert.equal(await balanceButton(page, balance).evaluate(el => el === document.activeElement), true);
    }
    await checkFundSources(page);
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
        await wahed.getByText('0.24%–0.73%', { exact: true }).waitFor();
        await wahed.locator('summary').press('Enter');
        await wahed.getByText(/0%–100% fee-eligible holdings.*exempts Wahed-fund holdings from the percentage charge/).waitFor();
      }
    }
    assert.deepEqual(await cardPrices(page), originalPrices);
    await expectWidth(page, 390);
  });
  console.log('390px disclosure and keyboard presets, all categories, retained cards and publisher links passed.');

  await withViewport(320, async page => {
    await speakWithFixture(page);
    const recipient = origin + path + '?balance=25000&filter=fund' + productsAnchor;
    const normalized = origin + path + '?filter=fund&balance=25000' + productsAnchor;
    await page.goto(recipient, { waitUntil: 'domcontentloaded' });
    await page.waitForURL(normalized);
    await expectCategory(page, 'fund');
    await expectBalance(page, 25000);
    await expectFundCosts(page, 25000);
    for (const balance of balances) {
      await balanceButton(page, balance).tap();
      await expectBalance(page, balance);
      await expectFundCosts(page, balance);
    }
    await checkFundSources(page);
    await holdings(page).tap();
    await checkHoldings(holdings(page).locator('..'));
    await expectWidth(page, 320);
    await checkFundWorkbook(page, 25000);
    const data = await download(page, 'Download market data (Excel)', 'flow-nyc-investing-market-evidence.xlsx', 'link');
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(data);
    assert.ok(workbook.getWorksheet('Delegates') && workbook.getWorksheet('Subscriptions'));
    assert.ok(workbook.getWorksheet('Pilot expenses'));
    assert.equal(workbook.getWorksheet('Subscriptions').getCell('D7').value, 310311);
    assert.equal(workbook.getWorksheet('Subscriptions').getCell('E7').value, -29493);
    assert.equal(workbook.getWorksheet('Household investing').getCell('B6').value, 0.38);
    assert.equal(workbook.getWorksheet('Paying customers').getCell('B7').value, 12000);
    await checkPreferences(page, '.fi-preferences', workbook);
    assert.equal(await page.locator('.fi-ownership').getByText('38%').count(), 1);
    assert.equal(await page.locator('.fi-benchmarks').getByText('Over 12,000', { exact: true }).count(), 1);
    const brief = await downloadPdf(page, 'Download market brief', 'flow-nyc-investing-market-brief.pdf', 'link');
    assert.match(brief, /Middle Atlantic/);
    assert.match(brief, /Over 10,400/);
    assert.match(brief, /Over 12,000/);
    assert.equal(await page.locator('.fi-market-study caption').filter({ hasText: /IFN Investor Americas Forum/ }).count(), 1);
    const comparison = await downloadPdf(page, 'Download comparison', 'flow-us-investing-comparison.pdf');
    const research = await downloadPdf(page, 'Download research', 'flow-nyc-halal-investing-research.pdf');
    for (const text of [comparison, research]) {
      checkFundExport(text, 25000);
      checkHoldingsExport(text);
    }
    assert.doesNotMatch(comparison, /Penny Pro|halal\.sh Plus|Wahed Invest|Musaffa Managed|Robinhood Gold/);
    assert.ok(research.includes(pennyName + ' · ' + pennyCost));
    assert.ok(research.includes(plusName + ' · ' + plusCost));
    assert.match(research, /Wahed Invest/);
    const shared = page.url();
    assert.equal(new URL(shared).search, '?filter=fund&balance=25000');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForURL(shared);
    await expectBalance(page, 25000);
    await expectCategory(page, 'fund');
    await expectFundCosts(page, 25000);

    await checkScreeningComparison(page);
    await speakService(page, 'pick my own stocks');
    await expectCategory(page, 'selfDirected');
    await expectBalance(page, 25000);
    await expectCost(page, 'Manzil Trading', '148');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Self-directed');
    const direct = await downloadPdf(page, 'Download comparison', 'flow-us-investing-comparison.pdf');
    assert.ok(direct.includes('Manzil Trading · $148'));
    assert.ok(direct.includes('Alpaca Securities LLC') && direct.includes('https://reports.adviserinfo.sec.gov/crs/crs_308500.pdf'));
    assert.doesNotMatch(direct, /Penny Pro|halal\.sh Plus|Musaffa Managed|Robinhood Gold/);
    assert.ok(!direct.includes(holdingsHeading));

    await checkVoiceRecovery(page, {
      category: 'selfDirected', product: 'Robinhood self-directed cash account',
      transcript: 'Robinhood cash account', balance: 25000, mobile: true,
    });
    await speakService(page, 'HLAL');
    await expectCategory(page, 'fund');
    await expectBalance(page, 25000);
    await expectFundCosts(page, 25000);
    await page.waitForFunction(() => document.activeElement?.textContent === 'HLAL');
    await page.getByRole('button', { name: 'All products', exact: true }).tap();
    await expectCategory(page, 'all');
    await expectBalance(page, 25000);
    await page.evaluate(() => { window.testTranscript = 'a hundred dollars'; });
    await page.getByRole('button', { name: 'Speak a balance', exact: true }).tap();
    await page.getByRole('button', { name: 'Finish speaking', exact: true }).tap();
    await page.getByRole('button', { name: 'Use this answer', exact: true }).tap();
    await expectBalance(page, 100);
    await feeRow(page, 'Musaffa Managed').getByText('Below $500 minimum', { exact: true }).waitFor();
    const starter = await downloadPdf(page, 'Download comparison', 'flow-us-investing-comparison.pdf');
    assert.match(starter, /Annual fees at \$100 /);
    assert.match(starter, /60% of this example balance/);
    assert.ok(starter.includes('Musaffa Managed · Below $500 minimum'));
    checkFundExport(starter, 100);
    checkHoldingsExport(starter);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectBalance(page, 100);
    await expectWidth(page, 320);
  });
  console.log('320px shared balance, touch voice recovery, reload, fee scope and actual full and filtered downloads passed.');

  await withViewport(1440, async page => {
    await speakWithFixture(page);
    await page.goto(origin + path + '?filter=fund&balance=1000' + productsAnchor, { waitUntil: 'domcontentloaded' });
    await checkVoiceRecovery(page, { category: 'fund', product: 'SPUS', transcript: 'SPUS', balance: 1000, mobile: false });
  });
  console.log('1440px keyboard voice review, cancel/retry, recovery and product focus retained the shared balance.');

  if (checkNative) await withViewport(320, async page => {
    const response = await page.goto(origin + path + productsAnchor, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200);
    assert.doesNotMatch(await response.text(), /\/@vite\/client/, 'Use a built preview for native fee comparisons');
    await summary(page).tap();
    await checkScreeningPrices(page);
    for (const balance of balances) {
      const example = panel(page).locator('summary').filter({ hasText: `Annual fees at ${money.format(balance)}` });
      await example.tap();
      const nativeRows = example.locator('..').locator('.flow-annual-rows > li');
      assert.equal(await nativeRows.count(), Object.values(providers).flat().length + 1);
      for (const { index, name, cost, sources } of screenerExamples) {
        const exampleRow = nativeRows.nth(index);
        await exampleRow.getByText(name + ' · ' + cost, { exact: true }).waitFor();
        for (const url of sources) await exampleRow.locator(`a[href="${url}"]`).waitFor();
      }
      for (const [name, { amounts, ratio, prospectus }] of Object.entries(funds)) {
        const row = nativeRows.filter({
          has: page.getByText(`${name} · $${amounts[balance]}`, { exact: true }),
        });
        expectFundScope(await row.innerText(), name, ratio);
        const reference = row.locator(`a[href="${prospectus}"]`);
        await reference.waitFor();
      }
      await expectWidth(page, 320);
      await example.tap();
    }
    const marketPdf = await downloadPdf(page, 'Download market brief', 'flow-nyc-investing-market-brief.pdf', 'link');
    assert.match(marketPdf, /Over 12,000/);
    const marketWorkbook = await download(page, 'Download market data (Excel)', 'flow-nyc-investing-market-evidence.xlsx', 'link');
    const nativeBook = new ExcelJS.Workbook();
    await nativeBook.xlsx.load(marketWorkbook);
    assert.equal(nativeBook.getWorksheet('Household investing').getCell('B6').value, 0.38);
    await checkPreferences(page, '.flow-preferences', nativeBook);
    const nativeResearch = await downloadPdf(page, 'Download full research with the $10,000 fee example', 'flow-nyc-halal-investing-research.pdf', 'link');
    checkFundExport(nativeResearch, 10000);
    assert.ok(nativeResearch.includes(pennyName + ' · ' + pennyCost));
    assert.ok(nativeResearch.includes(plusName + ' · ' + plusCost));
    checkHoldingsExport(nativeResearch);

    await summary(page).tap();
    const holdingsDisclosure = holdings(page).locator('..');
    assert.equal(await holdingsDisclosure.getAttribute('open'), null);
    await holdings(page).press('Enter');
    await checkHoldings(holdingsDisclosure);
    await expectWidth(page, 320);
    await page.emulateMedia({ media: 'print' });
    await checkHoldings(holdingsDisclosure);
    const pdf = (await page.pdf({ format: 'Letter' })).toString('latin1');
    assert.match(pdf, /^%PDF-/);
    assert.match(pdf, /\/MediaBox\s*\[\s*0\s+0\s+612\s+792\s*]/);
  }, false);
  if (checkNative) console.log('320px JavaScript-disabled guide displayed both fund fees, printed dated holdings, and saved full research with the fees and holdings filings.');
} finally {
  await browser.close();
}
