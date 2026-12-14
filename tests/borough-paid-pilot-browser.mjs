/** Use synthetic observations to verify borough-specific paid pilots in a single phone tab. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import ExcelJS from 'exceljs';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const paid = '/nyc/investing/paid-pilots';
const screening = '/nyc/investing/pilot';
const unspecified = 'Borough unspecified';
const legacyKey = 'flow-nyc-paid-pilot-results-v1';
const slug = scope => scope.toLowerCase().replaceAll(' ', '-');
const scoped = (path, scope) => scope === unspecified ? path : path + '/' + slug(scope);
const locationLabel = scope => 'Collection location · ' + scope;
const filename = (scope, kind) => (scope === unspecified ? 'flow-' : 'flow-nyc-' + slug(scope) + '-') + 'paid-pilot-' + kind + '.txt';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const link = (page, name) => page.getByRole('link', { name, exact: typeof name === 'string' });
const back = page => link(page, /Back to the screening test/i);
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
  assert.equal(await link(page, 'Download blank worksheet').getAttribute('href'), scoped(paid, scope) + '/' + filename(scope, 'worksheet'));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function enterPaid(page, people, payers) {
  const editor = page.getByRole('region', { name: 'Enter cohort observations', exact: true });
  for (const [label, value] of [['Qualified people offered this price', people], ['First-month paying subscribers', payers]]) {
    const group = editor.getByRole('group', { name: label, exact: true });
    await group.getByRole('button', { expanded: false }).tap();
    for (const digit of String(value)) await button(group, digit).tap();
    await button(group, 'Use amount').tap();
  }
  await button(editor, 'Save measure').tap();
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

async function checkExcel(page, scope, entered = false) {
  const control = entered ? button(page, 'Download editable Excel') : link(page, 'Download blank Excel workbook');
  const name = filename(scope, entered ? 'comparison' : 'worksheet').replace(/\.txt$/, '.xlsx');
  if (!entered) assert.equal(await control.getAttribute('href'), scoped(paid, scope) + '/' + name);
  const [file] = await Promise.all([page.waitForEvent('download'), control.tap()]);
  assert.equal(file.suggestedFilename(), name);
  assert.equal(await file.failure(), null);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await readFile(await file.path()));
  assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Cohort inputs', 'Calculated measures']);
  const [inputs, results] = book.worksheets;
  assert.ok(inputs.getCell('A3').value.includes(locationLabel(scope)));
  assert.equal(inputs.getCell('B7').value, entered ? 20 : null);
  assert.equal(inputs.getCell('B8').value, entered ? 4 : null);
  assert.equal(results.getCell('B6').result, entered ? 0.2 : 'Unknown');
  assert.equal(results.getCell('C6').result, 'Unknown');
  assert.equal(results.getCell('B6').numFmt, '0.0%');
  assert.match(results.getCell('B7').formula, /MATCH\("Acquisition spend/);
}

async function download(page, control, scope, kind) {
  const [file] = await Promise.all([page.waitForEvent('download'), control.press('Enter')]);
  assert.equal(file.suggestedFilename(), filename(scope, kind));
  assert.equal(await file.failure(), null);
  const text = await readFile(await file.path(), 'utf8');
  const lines = text.split(/\r?\n/);
  const index = lines.indexOf(locationLabel(scope));
  assert.ok(index >= 0 && index < lines.indexOf('Cohort A'), 'Keep the collection label above both cohorts');
  assert.equal(lines.filter(line => line.startsWith('Collection location ·')).length, 1);
  return text;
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
    await enterPaid(page, 20, 4);
    await expectPilot(page, 'Queens', '20%');
    await checkExcel(page, 'Queens', true);
    const queensReport = await download(page, button(page, 'Download results'), 'Queens', 'comparison');
    assert.ok(queensReport.includes('4 first-month paying subscribers ÷ 20 qualified offers'));

    const shared = await context.newPage();
    await shared.goto(page.url());
    await expectPilot(shared, 'Queens', 'Unknown');
    await shared.close();
    await page.reload();
    await expectPilot(page, 'Queens', '20%');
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
    const bronxReport = await download(page, button(page, 'Download results'), 'Bronx', 'comparison');
    assert.ok(bronxReport.includes('2 first-month paying subscribers ÷ 8 qualified offers'));
    assert.ok(!bronxReport.includes('20 qualified offers'));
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
    const genericReport = await download(page, button(page, 'Download results'), unspecified, 'comparison');
    assert.ok(genericReport.includes('7 first-month paying subscribers ÷ 10 qualified offers'));

    await changeScope(page, 'Queens');
    await button(page, 'Reset results').tap();
    await button(page, 'Keep results').tap();
    await expectPilot(page, 'Queens', '20%');
    await button(page, 'Reset results').tap();
    await button(page, 'Clear results').tap();
    await page.reload();
    await expectPilot(page, 'Queens', 'Unknown');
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
        const worksheet = link(page, 'Download blank worksheet');
        assert.equal(await worksheet.getAttribute('href'), scoped(paid, scope) + '/' + filename(scope, 'worksheet'));
        const notes = await download(page, worksheet, scope, 'worksheet');
        assert.equal(notes.split('Qualified people offered this price · ________').length - 1, 2);
      }
    }, { javaScriptEnabled: false });
    console.log('All five borough documents, generic document, scoped return links and six genuine worksheets passed without JavaScript.');
  }
} finally { await browser.close(); }
