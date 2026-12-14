/** Verify borough-specific paid pilots in a phone tab. Use pdftotext or FLOW_PDF_PYTHON with pypdf. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import ExcelJS from 'exceljs';
import { paidValueLabels, paidValueTitle } from '../src/features/pilot/paidPilotValue.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const paid = '/nyc/investing/paid-pilots';
const screening = '/nyc/investing/pilot';
const unspecified = 'Borough unspecified';
const legacyKey = 'flow-nyc-paid-pilot-results-v1';
const slug = scope => scope.toLowerCase().replaceAll(' ', '-');
const scoped = (path, scope) => scope === unspecified ? path : path + '/' + slug(scope);
const locationLabel = scope => 'Collection location · ' + scope;
const filename = (scope, kind, extension) => (scope === unspecified ? 'flow-' : 'flow-nyc-' + slug(scope) + '-') + 'paid-pilot-' + kind + '.' + extension;
const button = (page, name) => page.getByRole('button', { name, exact: true });
const link = (page, name) => page.getByRole('link', { name, exact: typeof name === 'string' });
const back = page => link(page, /Back to the screening test/i);
const blankPdf = page => link(page, /^(?:Blank PDF|Download blank worksheet (?:PDF|\(PDF\)))$/);
const estimates = page => page.getByRole('table', { name: paidValueTitle, exact: true });
const browser = await chromium.launch({
  headless: true, ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

async function phone(exercise, { javaScriptEnabled = true, denyStorage = false } = {}) {
  const context = await browser.newContext({
    viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true, acceptDownloads: true,
    serviceWorkers: 'block', reducedMotion: 'reduce', javaScriptEnabled,
  });
  try {
    const writes = [];
    const errors = [];
    await context.route('**/*', route => {
      if (['GET', 'HEAD', 'OPTIONS'].includes(route.request().method())) return route.continue();
      writes.push(route.request().method() + ' ' + new URL(route.request().url()).pathname);
      return route.abort();
    });
    if (javaScriptEnabled) await context.addInitScript(blocked => {
      Object.defineProperty(window, 'SpeechRecognition', { value: undefined });
      Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined });
      Object.defineProperty(navigator, 'mediaDevices', { value: undefined });
      if (blocked) Object.defineProperty(window, 'sessionStorage', {
        get() { throw new DOMException('Synthetic storage denial', 'SecurityError'); },
      });
    }, denyStorage);
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    page.on('pageerror', error => errors.push(error.message));
    await exercise(page, context);
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}

async function expectPilot(page, scope, value) {
  await page.waitForURL(origin + scoped(paid, scope));
  await page.getByRole('heading', { name: 'Compare paid pilots', level: 1, exact: true }).waitFor();
  await page.getByText(locationLabel(scope), { exact: true }).waitFor();
  const row = page.getByRole('table', { name: 'Paid pilot measures by cohort' })
    .getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Paid conversion', exact: true }) });
  await row.getByRole('cell').nth(0).getByText(value, { exact: true }).waitFor();
  await row.getByRole('cell').nth(1).getByText('Unknown', { exact: true }).waitFor();
  assert.equal(await back(page).getAttribute('href'), scoped(screening, scope));
  const name = filename(scope, 'worksheet', 'pdf');
  assert.equal(await blankPdf(page).getAttribute('href'), scoped(paid, scope) + '/' + name);
  assert.equal(await blankPdf(page).getAttribute('download'), name);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function enterAmount(editor, label, value) {
  const group = editor.getByRole('group', { name: label, exact: true });
  await group.getByRole('button', { expanded: false }).tap();
  for (const digit of String(value)) await button(group, digit).tap();
  await button(group, 'Use amount').tap();
}

async function enterPaid(page, people, payers) {
  const editor = page.getByRole('region', { name: 'Enter cohort observations', exact: true });
  await enterAmount(editor, 'Qualified people offered this price', people);
  await enterAmount(editor, 'First-month paying subscribers', payers);
  await button(editor, 'Save measure').tap();
}

async function enterQueensCosts(page) {
  const editor = page.getByRole('region', { name: 'Enter cohort observations', exact: true });
  const details = editor.locator('summary').filter({ hasText: /^Cohort details$/ });
  await button(page, 'Add Cohort A price to estimate subscription value').tap();
  await page.waitForFunction(() => document.activeElement?.id === 'pp-amount-price');
  await enterAmount(editor, 'Monthly subscription price (USD)', 5);
  await details.tap();
  await button(editor, 'Acquisition cost').tap();
  await enterAmount(editor, 'Acquisition spend for this cohort (USD)', 30);
  await button(editor, 'Save measure').tap();
  await button(editor, 'Month-two renewals').tap();
  await enterAmount(editor, 'Paid subscribers due for month two', 2);
  await enterAmount(editor, 'Successful second-month payments', 0);
  await button(editor, 'Save measure').tap();
}

const queensValues = [[paidValueLabels.first, '$20.00'], [paidValueLabels.second, '$0.00'], [paidValueLabels.afterSpend, '-$10.00']];
async function checkQueensValues(page) {
  for (const [label, value] of queensValues) {
    const row = estimates(page).getByRole('row').filter({ has: page.getByRole('rowheader', { name: label, exact: true }) });
    await row.getByText(value, { exact: true }).waitFor();
    assert.deepEqual((await row.getByRole('cell').allInnerTexts()).map(text => text.trim()), [value, 'Unknown']);
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
}

async function openFromScreening(page, scope) {
  await page.waitForURL(origin + scoped(screening, scope));
  await page.getByText(locationLabel(scope), { exact: true }).waitFor();
  const handoff = link(page, 'Compare paid pilots');
  assert.equal(await handoff.getAttribute('href'), scoped(paid, scope));
  await handoff.tap();
}

async function picker(page) {
  const change = page.locator('details').filter({ has: page.locator('summary').filter({ hasText: /^Change collection location$/ }) });
  if (!await change.evaluate(node => node.open)) await change.locator('summary').tap();
  return change;
}

async function changeScope(page, scope) {
  const location = link(await picker(page), scope);
  assert.equal(await location.getAttribute('href'), scoped(paid, scope));
  await location.tap();
}

async function download(page, control, name) {
  const [file] = await Promise.all([page.waitForEvent('download'), control.tap()]);
  assert.equal(file.suggestedFilename(), name);
  assert.equal(await file.failure(), null);
  return readFile(await file.path());
}

async function checkExcel(page, scope, people = null, payers = null, values = ['Unknown', 'Unknown', 'Unknown']) {
  const entered = people !== null;
  const control = entered ? button(page, 'Download editable Excel') : link(page, 'Download blank Excel workbook');
  const name = filename(scope, entered ? 'comparison' : 'worksheet', 'xlsx');
  if (!entered) assert.equal(await control.getAttribute('href'), scoped(paid, scope) + '/' + name);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await download(page, control, name));
  assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Cohort inputs', 'Calculated measures']);
  const [inputs, results] = book.worksheets;
  assert.ok(inputs.getCell('A3').value.includes(locationLabel(scope)));
  assert.equal(inputs.getCell('B7').value, people);
  assert.equal(inputs.getCell('B8').value, payers);
  assert.equal(results.getCell('B6').result, entered ? payers / people : 'Unknown');
  assert.equal(results.getCell('C6').result, 'Unknown');
  assert.equal(results.getCell('B6').numFmt, '0.0%');
  assert.match(results.getCell('B6').formula, /MATCH\("Qualified people offered this price"/);
  assert.match(results.getCell('B7').formula, /MATCH\("Acquisition spend/);
  for (const [i, value] of values.entries()) {
    const cell = results.getCell('B' + (9 + i));
    assert.equal(results.getCell('A' + (9 + i)).value, queensValues[i][0]);
    assert.equal(cell.result, value, scope + ' ' + queensValues[i][0]);
    assert.match(cell.formula, /MATCH\("Monthly subscription price/);
    assert.match(cell.numFmt, /\$/);
    assert.equal(results.getCell('C' + (9 + i)).result, 'Unknown');
  }
}

let skipPdfText = false;
function pdfPages(bytes) {
  if (skipPdfText) return null;
  const extract = 'import io,sys; from pypdf import PdfReader; ' +
    'sys.stdout.buffer.write("\\f".join(p.extract_text() for p in PdfReader(io.BytesIO(sys.stdin.buffer.read())).pages).encode("utf-8"))';
  const python = process.env.FLOW_PDF_PYTHON;
  let result = python && spawnSync(python, ['-c', extract], { input: bytes });
  if (!result || result.error?.code === 'ENOENT' || result.stderr?.includes("No module named 'pypdf'")) {
    result = spawnSync('pdftotext', ['-raw', '-', '-'], { input: bytes });
    if (result.error?.code === 'ENOENT') {
      skipPdfText = true;
      console.warn('Skipping PDF text assertions only. Install pdftotext or set FLOW_PDF_PYTHON with pypdf.');
      return null;
    }
  }
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr.toString());
  return result.stdout.toString().replace(/\f\s*$/, '').split('\f').map(text => text.replace(/\s+/g, ' '));
}

async function checkPdf(page, scope, kind) {
  const blank = kind === 'worksheet';
  const control = blank ? blankPdf(page) : button(page, 'Download results PDF');
  const name = filename(scope, kind, 'pdf');
  if (blank) assert.equal(await control.getAttribute('href'), scoped(paid, scope) + '/' + name);
  const bytes = await download(page, control, name);
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  assert.ok(bytes.includes('%%EOF'));
  const urls = ['https://docs.stripe.com/invoicing/overview#paid-invoices'];
  if (blank) urls.push('https://www.nysenate.gov/legislation/laws/GBS/527-A',
    'https://www.nysenate.gov/legislation/laws/GBS/527', 'https://flowworkshop.vercel.app' + scoped(paid, scope));
  for (const url of urls) assert.ok(bytes.includes('/URI (' + url + ')'), url);
  if (blank) assert.equal((bytes.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length, 2);
  const pages = pdfPages(bytes);
  if (!pages) return null;
  const index = pages[0].indexOf(locationLabel(scope));
  assert.ok(index >= 0 && index < pages[0].indexOf('Cohort A') && index < pages[0].indexOf('Cohort B'));
  assert.equal(pages.join(' ').split('Collection location ·').length - 1, 1);
  if (blank) {
    assert.equal(pages.length, 2);
    assert.match(pages[0], /Use totals only/);
    assert.match(pages[0], /Qualified people offered this price/);
    assert.match(pages[0], /Month-two renewal/);
    assert.match(pages[1], /Before taking payment in New York/);
    assert.match(pages[1], /No payment or pilot result is recorded/);
  }
  return pages.join(' ');
}

async function checkCompanion(page, scope) {
  const response = await page.request.get(origin + scoped(paid, scope) + '/' + filename(scope, 'worksheet', 'txt'));
  assert.equal(response.status(), 200);
  const lines = (await response.text()).split(/\r?\n/);
  const index = lines.indexOf(locationLabel(scope));
  assert.ok(index >= 0 && index < lines.indexOf('Cohort A'), 'Keep the collection label above both cohorts');
  assert.equal(lines.filter(line => line.startsWith('Collection location ·')).length, 1);
  assert.equal(lines.filter(line => line === 'Qualified people offered this price · ________').length, 2);
}

try {
  await phone(async (page, context) => {
    // The pre-borough storage format must reopen only under the unspecified collection location.
    await page.goto(origin + '/nyc/investing', { waitUntil: 'domcontentloaded' });
    await page.evaluate(key => {
      sessionStorage.setItem(key, JSON.stringify({ version: 1, cohorts: { A: { qualified: 10, paid: 7 }, B: {} } }));
      sessionStorage.setItem('flow-nyc-screening-tally-v1:queens', JSON.stringify({ counts: { free: 3, monthly: 4, neither: 2 }, last: 'neither' }));
    }, legacyKey);
    await page.goto(origin + '/nyc/investing/launch-plans/queens?day=90');
    const planLink = link(page, 'Compare paid pilot results');
    assert.equal(await planLink.getAttribute('href'), scoped(paid, 'Queens'));
    await planLink.tap();
    await expectPilot(page, 'Queens', 'Unknown');
    await checkExcel(page, 'Queens');
    await checkPdf(page, 'Queens', 'worksheet');
    await enterPaid(page, 20, 4);
    await expectPilot(page, 'Queens', '20%');
    await checkExcel(page, 'Queens', 20, 4);
    const queensReport = await checkPdf(page, 'Queens', 'comparison');
    if (queensReport !== null) {
      assert.ok(queensReport.includes('4 first-month paying subscribers ÷ 20 qualified offers'));
      assert.ok(!queensReport.includes(paidValueTitle));
    }
    assert.equal(await estimates(page).count(), 0);
    await enterQueensCosts(page);
    await checkQueensValues(page);
    await checkExcel(page, 'Queens', 20, 4, [20, 0, -10]);
    const pricedReport = await checkPdf(page, 'Queens', 'comparison');
    if (pricedReport !== null) {
      assert.ok(pricedReport.includes(paidValueTitle));
      for (const [label, value] of queensValues) {
        const expected = label + ' (est.) ' + value + ' Unknown';
        assert.ok(pricedReport.replace(/\s/g, '').includes(expected.replace(/\s/g, '')), expected);
      }
    }

    const shared = await context.newPage();
    await shared.goto(page.url());
    await expectPilot(shared, 'Queens', 'Unknown');
    assert.equal(await estimates(shared).count(), 0);
    await shared.close();
    await page.reload();
    await expectPilot(page, 'Queens', '20%');
    await checkQueensValues(page);
    await back(page).tap();
    await page.getByRole('heading', { name: '9 of 10 answers', exact: true }).waitFor();
    await button(page, 'Start an interview').tap();
    await button(page, 'Neither option').tap();
    await button(page, 'Count this answer').tap();
    await button(page, 'Return to tally').tap();
    await page.getByRole('heading', { name: 'Screening test results', exact: true }).waitFor();
    await openFromScreening(page, 'Queens');
    await expectPilot(page, 'Queens', '20%');

    await back(page).tap();
    await link(await picker(page), 'Bronx').tap();
    await openFromScreening(page, 'Bronx');
    await expectPilot(page, 'Bronx', 'Unknown');
    await enterPaid(page, 8, 2);
    await expectPilot(page, 'Bronx', '25%');
    assert.equal(await estimates(page).count(), 0, 'A price saved in Queens must stay in Queens');
    await checkExcel(page, 'Bronx', 8, 2);
    const bronxReport = await checkPdf(page, 'Bronx', 'comparison');
    if (bronxReport !== null) {
      assert.ok(bronxReport.includes('2 first-month paying subscribers ÷ 8 qualified offers'));
      assert.ok(!bronxReport.includes('20 qualified offers'));
      assert.ok(!bronxReport.includes(paidValueTitle));
    }
    const offered = page.getByRole('group', { name: 'Qualified people offered this price', exact: true });
    await offered.getByRole('button', { expanded: false }).tap();
    await button(offered, '9').tap();
    const change = await picker(page);
    await Promise.all([
      page.waitForEvent('dialog').then(async dialog => {
        assert.match(dialog.message(), /without saving/i);
        await dialog.dismiss();
      }),
      link(change, unspecified).tap(),
    ]);
    await expectPilot(page, 'Bronx', '25%');
    assert.equal(await offered.getByRole('status', { name: 'Qualified people offered this price draft', exact: true }).innerText(), '9');
    await button(page, 'Discard changes').tap();
    await button(change, 'Speak a collection location').tap();
    const review = change.getByRole('textbox', { name: 'Review your spoken answer', exact: true });
    await review.fill('citywide');
    assert.equal(page.url(), origin + scoped(paid, 'Bronx'));
    await button(change, 'Use this answer').tap();
    await expectPilot(page, unspecified, '70%');
    await checkExcel(page, unspecified, 10, 7);
    const genericReport = await checkPdf(page, unspecified, 'comparison');
    if (genericReport !== null) assert.ok(genericReport.includes('7 first-month paying subscribers ÷ 10 qualified offers'));

    await changeScope(page, 'Queens');
    await button(page, 'Reset results').tap();
    await button(page, 'Keep results').tap();
    await expectPilot(page, 'Queens', '20%');
    await button(page, 'Reset results').tap();
    await button(page, 'Clear results').tap();
    await page.reload();
    await expectPilot(page, 'Queens', 'Unknown');
    assert.equal(await estimates(page).count(), 0);
    await changeScope(page, 'Bronx');
    await expectPilot(page, 'Bronx', '25%');
    await changeScope(page, unspecified);
    await expectPilot(page, unspecified, '70%');
  });
  console.log('320px paid plan and completed volunteer handoffs, prior generic data, three scopes, reload, shared links, exports and independent reset passed.');

  await phone(async page => {
    await page.goto(origin + scoped(paid, 'Queens'));
    await expectPilot(page, 'Queens', 'Unknown');
    await enterPaid(page, 4, 1);
    await expectPilot(page, 'Queens', '25%');
    await changeScope(page, 'Bronx');
    await expectPilot(page, 'Bronx', 'Unknown');
    await enterPaid(page, 4, 0);
    await expectPilot(page, 'Bronx', '0%');
    await changeScope(page, 'Queens');
    await expectPilot(page, 'Queens', '25%');
  }, { denyStorage: true });
  console.log('Storage-denied same-document round trips preserved Queens and Bronx observations separately.');

  // Vite development serves the SPA only. The complete run checks the generated documents on a build or Vercel.
  if (!process.argv.includes('--interactive-only')) {
    await phone(async page => {
      for (const scope of ['Bronx', 'Brooklyn', 'Manhattan', 'Queens', 'Staten Island', unspecified]) {
        const response = await page.goto(origin + scoped(paid, scope));
        assert.equal(response.status(), 200);
        await page.getByRole('heading', { name: 'Compare paid pilots', level: 1, exact: true }).waitFor();
        const main = page.getByRole('main');
        assert.ok((await main.innerText()).includes(locationLabel(scope)));
        assert.equal(await back(page).getAttribute('href'), scoped(screening, scope));
        assert.equal(await button(page, 'Save measure').count(), 0);
        await checkExcel(page, scope);
        await checkPdf(page, scope, 'worksheet');
        await checkCompanion(page, scope);
      }
    }, { javaScriptEnabled: false });
    console.log('All five borough documents, generic document, scoped return links and six genuine worksheets passed without JavaScript.');
  }
} finally { await browser.close(); }
