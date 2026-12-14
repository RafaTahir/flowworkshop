/** Exercise paid pilot results with synthetic observations in an isolated browser. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const interview = origin + '/nyc/investing/pilot';
const results = origin + '/nyc/investing/paid-pilots';
const editorTitle = 'Compare paid pilots';
const resultsFile = 'flow-paid-pilot-comparison.txt';
const worksheetFile = 'flow-paid-pilot-worksheet.txt';
const worksheetUrl = results + '/' + worksheetFile;
const storageKey = 'flow-nyc-paid-pilot-results-v1';
const tallyKey = 'flow-nyc-screening-tally-v1';
const fields = {
  offered: 'Qualified people offered this price',
  paid: 'First-month paying subscribers',
  spend: 'Acquisition spend for this cohort (USD)',
  due: 'Paid subscribers due for month two',
  renewed: 'Successful second-month payments',
  price: 'Monthly subscription price (USD)',
};
const measures = { first: 'First payments', cost: 'Acquisition cost', renewals: 'Month-two renewals' };
const metrics = { first: 'Paid conversion', cost: 'Acquisition cost', renewals: 'Month-two renewal' };
const viewport = { width: 320, height: 844 };
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

const keyboard = control => control.press('Enter');
const touch = control => control.tap();
const button = (page, name) => page.getByRole('button', { name, exact: true });
const heading = (page, name) => page.getByRole('heading', { name, exact: true });
const link = (page, name) => page.getByRole('link', { name, exact: true });
const load = (page, url) => page.goto(url, { waitUntil: 'domcontentloaded' });
const reload = page => page.reload({ waitUntil: 'domcontentloaded' });

async function inBrowser({ javaScriptEnabled = true, blockedStorage = false } = {}, exercise) {
  const context = await browser.newContext({
    javaScriptEnabled, viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
    acceptDownloads: true, serviceWorkers: 'block', reducedMotion: 'reduce',
  });
  const unexpectedRequests = [];
  const pageErrors = [];
  try {
    context.on('page', page => page.on('pageerror', error => pageErrors.push(error.message)));
    await context.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      const method = request.method();
      if (url.origin !== origin || !['GET', 'HEAD'].includes(method) || ['fetch', 'xhr', 'ping'].includes(request.resourceType()) ||
          (request.isNavigationRequest() && (url.search || url.username || url.password))) {
        unexpectedRequests.push(`${method} ${url.pathname}`);
        return route.abort();
      }
      return route.continue();
    });
    if (javaScriptEnabled) await context.addInitScript(blocked => {
      // Choose the device editor without requesting a real microphone or cloud recognizer.
      Object.defineProperty(window, 'SpeechRecognition', { value: undefined });
      Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined });
      Object.defineProperty(navigator, 'mediaDevices', { value: undefined });
      if (blocked) Object.defineProperty(window, 'sessionStorage', {
        get() { throw new DOMException('Synthetic storage denial', 'SecurityError'); },
      });
    }, blockedStorage);
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    page.setDefaultNavigationTimeout(45_000);
    await exercise(page, context);
    assert.deepEqual(unexpectedRequests, [], 'The pilot must not send observations or contact outside services');
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
}

async function expectFit(page) {
  const widths = await page.evaluate(() => ({ layout: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  assert.equal(widths.layout, viewport.width);
  assert.ok(widths.content <= viewport.width + 1, 'The page must fit at 320px without horizontal scrolling');
}

async function downloadText(page, control, filename) {
  const [download] = await Promise.all([page.waitForEvent('download'), keyboard(control)]);
  assert.equal(download.suggestedFilename(), filename);
  assert.equal(await download.failure(), null);
  return readFile(await download.path(), 'utf8');
}

function numberTiles(editor, field) {
  return editor.getByRole('group', { name: field, exact: true });
}

async function enterDraftAmount(page, field, digits, activate = keyboard) {
  const tiles = numberTiles(page, field);
  await activate(tiles.getByRole('button', { expanded: false }));
  assert.equal(await button(tiles, 'Use amount').isDisabled(), true);
  await expectFit(page);
  for (const digit of String(digits)) await activate(button(tiles, digit));
  return tiles;
}

async function enterAmount(page, field, digits, activate = keyboard) {
  const tiles = await enterDraftAmount(page, field, digits, activate);
  await activate(button(tiles, 'Use amount'));
  await tiles.getByRole('button', { expanded: false, name: String(Number(digits)), exact: true }).waitFor();
}

async function confirmSpokenFour(page, field) {
  const tiles = numberTiles(page, field);
  const saved = await readSaved(page);
  assert.equal(Object.hasOwn(saved.cohorts.A, 'eligible'), false);
  await keyboard(tiles.getByRole('button', { expanded: false }));
  await keyboard(button(tiles, 'Say amount'));
  const transcript = tiles.getByRole('textbox', { name: 'Review your spoken answer', exact: true });
  const suggestion = button(tiles, 'Use 4');
  const useTranscript = button(tiles, 'Use this answer');
  const keypadDraft = tiles.getByRole('status', { name: `${field} draft`, exact: true });

  async function expectUnchangedAmount() {
    assert.equal(await keypadDraft.innerText(), 'Choose digits');
    assert.equal(await button(tiles, 'Use amount').isDisabled(), true);
    assert.equal(await button(page, 'Discard changes').count(), 0);
    assert.deepEqual(await readSaved(page), saved);
  }

  await transcript.fill('for');
  await suggestion.waitFor();
  assert.equal(await transcript.isVisible(), true);
  assert.equal(await transcript.inputValue(), 'for');
  assert.equal(await useTranscript.isVisible(), false);
  await expectUnchangedAmount();
  await expectFit(page);
  await keyboard(button(page, 'Save measure'));
  await page.getByRole('alert').filter({ hasText: 'Confirm or cancel the spoken amount for Paid subscribers due for month two before continuing.' }).waitFor();
  await expectUnchangedAmount();

  await transcript.fill('for the rest of the group');
  await suggestion.waitFor({ state: 'hidden' });
  await useTranscript.waitFor();
  await expectUnchangedAmount();

  await transcript.fill('for');
  await suggestion.waitFor();
  await expectUnchangedAmount();
  await keyboard(suggestion);
  await tiles.getByRole('button', { expanded: false, name: '4', exact: true }).waitFor();
  assert.deepEqual(await readSaved(page), saved, 'The confirmed amount is saved only after saving the measure');
}

function comparison(page) {
  return page.getByRole('region', { name: 'Cohort comparison', exact: true });
}

async function expectMetric(page, cohort, label, value, denominator) {
  const table = comparison(page).getByRole('table', { name: 'Paid pilot measures by cohort', exact: true });
  const row = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: label, exact: true }) });
  await table.getByRole('columnheader', { name: `Cohort ${cohort}`, exact: true }).waitFor();
  const index = (await table.getByRole('columnheader').allTextContents()).map(text => text.trim()).indexOf(`Cohort ${cohort}`);
  assert.ok(index >= 1, `Missing Cohort ${cohort} column`);
  const cell = row.getByRole('cell').nth(index - 1);
  await cell.getByText(value, { exact: true }).waitFor();
  if (denominator) assert.ok((await cell.innerText()).replace(/\s+/g, ' ').includes(denominator));
}

async function choose(page, name, activate = keyboard) {
  await activate(button(page, name));
  await page.getByRole('button', { name, exact: true, pressed: true }).waitFor();
}

async function saveMeasure(page, cohort, measure, activate = keyboard) {
  await activate(button(page, 'Save measure'));
  await page.getByRole('status').filter({ hasText: `${measure} saved for Cohort ${cohort}.` }).waitFor();
  await page.waitForURL(results);
}

async function readSaved(page) {
  return page.evaluate(key => JSON.parse(sessionStorage.getItem(key)), storageKey);
}

async function expectFresh(page) {
  await heading(page, editorTitle).waitFor();
  for (const cohort of ['A', 'B']) {
    for (const metric of Object.values(metrics)) await expectMetric(page, cohort, metric, 'Unknown');
  }
}

async function enterFirstPayments(page, cohort, offered, paid, activate = keyboard) {
  await choose(page, `Cohort ${cohort}`, activate);
  await choose(page, measures.first, activate);
  await enterDraftAmount(page, fields.offered, offered, activate);
  await enterDraftAmount(page, fields.paid, paid, activate);
  await saveMeasure(page, cohort, measures.first, activate);
}

async function enterCost(page, cohort, spend, paid) {
  await choose(page, measures.cost);
  await numberTiles(page, fields.paid).getByRole('button', { name: String(paid), exact: true, expanded: false }).waitFor();
  await enterAmount(page, fields.spend, spend);
  await saveMeasure(page, cohort, measures.cost);
}

async function expectNoFacilitatorLink(page) {
  assert.equal(await page.locator('a[href*="/nyc/investing/paid-pilots"]').count(), 0);
}

try {
  await inBrowser({ javaScriptEnabled: false }, async (page, context) => {
    assert.equal((await load(page, results))?.status(), 200);
    await heading(page, editorTitle).waitFor();
    assert.equal(await button(page, 'Save measure').count(), 0);
    const worksheet = link(page, 'Download blank worksheet');
    assert.equal(new URL(await worksheet.getAttribute('href'), page.url()).href, worksheetUrl);
    const response = await context.request.get(worksheetUrl, { maxRedirects: 0 });
    assert.equal(response.status(), 200);
    assert.match(response.headers()['content-type'], /^text\/plain\b/i);
    const text = await downloadText(page, worksheet, worksheetFile);
    assert.equal(text, await response.text());
    assert.match(text, /^NYC paid pilot cohort worksheet\b/);
    assert.match(text, /^Cohort A$/m);
    assert.match(text, /^Cohort B$/m);
    assert.match(text, /two opt-in cohorts/i);
    const lines = text.split(/\r?\n/);
    for (const field of ['Acquisition channel', 'Observed through (YYYY-MM-DD)', ...Object.values(fields)]) {
      assert.equal(lines.filter(line => line === `${field} · ________`).length, 2);
    }
    assert.match(text, /A denominator of zero leaves the result undefined/i);
    await expectFit(page);
  });
  console.log('JavaScript-disabled public page and genuine blank worksheet GET/download passed at 320px.');

  await inBrowser({}, async (page, context) => {
    await load(page, origin + '/nyc/investing');
    const shortcut = link(page, editorTitle);
    await shortcut.waitFor();
    const bounds = await shortcut.boundingBox();
    assert.ok(bounds && bounds.y >= 0 && bounds.y + bounds.height <= viewport.height, 'Both pilot paths should be visible on the first phone screen');
    await touch(shortcut);
    await expectFresh(page);
    await keyboard(page.getByRole('link', { name: /Back to the screening test/ }));
    await page.waitForURL(interview);
    // Nine fixture answers put the next public interview one answer away from facilitator results.
    await button(page, 'Start an interview').waitFor();
    await page.evaluate(key => sessionStorage.setItem(key, JSON.stringify({
      counts: { free: 3, monthly: 4, neither: 2 }, last: 'neither',
    })), tallyKey);
    await reload(page);
    await heading(page, '9 of 10 answers').waitFor();
    await touch(button(page, 'Start an interview'));
    await heading(page, 'Which stock screening option would you choose?').waitFor();
    await expectNoFacilitatorLink(page);
    await touch(button(page, '$5 monthly plan'));
    await touch(button(page, 'Count this answer'));
    await heading(page, 'Answer counted').waitFor();
    await expectNoFacilitatorLink(page);
    await keyboard(button(page, 'Return to tally'));
    await keyboard(link(page, editorTitle));
    await page.waitForURL(results);
    await expectFresh(page);
    assert.equal(await readSaved(page), null, 'The screening tally must not seed paid results');
    assert.equal(await button(page, 'Download results').count(), 0);
    assert.ok(await link(page, 'Download blank Excel workbook').isVisible());
    const editRequests = [];
    const recordEditRequest = request => {
      const url = new URL(request.url());
      if (['http:', 'https:'].includes(url.protocol)) editRequests.push(`${request.method()} ${url.pathname}`);
    };
    page.on('request', recordEditRequest);

    await enterFirstPayments(page, 'A', 25, 5, touch);
    await enterCost(page, 'A', '65.50', 5);
    await choose(page, measures.renewals);
    await confirmSpokenFour(page, fields.due);
    await enterAmount(page, fields.renewed, 3);
    await saveMeasure(page, 'A', measures.renewals);
    await expectMetric(page, 'A', metrics.first, '20%', '5 first-month paying subscribers ÷ 25 qualified offers');
    await expectMetric(page, 'A', metrics.cost, '$13.10', '$65.50 acquisition spend ÷ 5 first-month paying subscribers');
    await expectMetric(page, 'A', metrics.renewals, '75%', '3 successful second-month payments ÷ 4 subscribers due for renewal');
    await expectMetric(page, 'B', metrics.first, 'Unknown');

    await enterFirstPayments(page, 'B', 8, 2);
    await enterCost(page, 'B', 0, 2);
    await choose(page, measures.renewals);
    await enterAmount(page, fields.due, 3);
    await enterAmount(page, fields.renewed, 1);
    const beforeInvalid = await readSaved(page);
    await keyboard(button(page, 'Save measure'));
    const invalid = page.getByRole('alert').filter({ hasText: 'People due for renewal must belong to the same paying cohort.' });
    await invalid.waitFor();
    assert.deepEqual(await readSaved(page), beforeInvalid, 'An invalid pair must not partially change saved observations');
    await expectMetric(page, 'B', metrics.renewals, 'Unknown');
    await keyboard(button(page, 'Discard changes'));
    await invalid.waitFor({ state: 'hidden' });
    await numberTiles(page, fields.due).getByRole('button', { name: fields.due, exact: true, expanded: false }).waitFor();

    await enterAmount(page, fields.due, 0);
    await enterAmount(page, fields.renewed, 0);
    await saveMeasure(page, 'B', measures.renewals);
    await expectMetric(page, 'B', metrics.renewals, 'Undefined', '0 successful second-month payments ÷ 0 subscribers due for renewal');
    await choose(page, measures.renewals);
    await enterAmount(page, fields.due, 2);
    await saveMeasure(page, 'B', measures.renewals);
    await expectMetric(page, 'B', metrics.first, '25%', '2 first-month paying subscribers ÷ 8 qualified offers');
    await expectMetric(page, 'B', metrics.cost, '$0.00', '$0.00 acquisition spend ÷ 2 first-month paying subscribers');
    await expectMetric(page, 'B', metrics.renewals, '0%', '0 successful second-month payments ÷ 2 subscribers due for renewal');
    await expectFit(page);

    const text = await downloadText(page, button(page, 'Download results'), resultsFile);
    page.off('request', recordEditRequest);
    assert.deepEqual(editRequests, [], 'Entering and exporting observations should need no HTTP requests');
    const [cohortA, cohortB] = text.split('\nCohort B\n');
    assert.match(cohortA, /^Cohort A$/m);
    assert.ok(cohortA.includes('Paid conversion · 20% · 5 first-month paying subscribers ÷ 25 qualified offers'));
    assert.ok(cohortA.includes('Acquisition cost · $13.10 · $65.50 acquisition spend ÷ 5 first-month paying subscribers'));
    assert.ok(cohortA.includes('Month-two renewal · 75% · 3 successful second-month payments ÷ 4 subscribers due for renewal'));
    assert.ok(cohortB.includes('Paid conversion · 25% · 2 first-month paying subscribers ÷ 8 qualified offers'));
    assert.ok(cohortB.includes('Acquisition cost · $0.00 · $0.00 acquisition spend ÷ 2 first-month paying subscribers'));
    assert.ok(cohortB.includes('Month-two renewal · 0% · 0 successful second-month payments ÷ 2 subscribers due for renewal'));
    const saved = {
      version: 1,
      cohorts: {
        A: { qualified: 25, paid: 5, spend: 65.5, eligible: 4, renewed: 3 },
        B: { qualified: 8, paid: 2, spend: 0, eligible: 2, renewed: 0 },
      },
    };
    assert.deepEqual(await readSaved(page), saved);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), null);
    assert.equal(page.url(), results, 'A shared address must not contain saved observations');

    await reload(page);
    await expectMetric(page, 'A', metrics.cost, '$13.10');
    await expectMetric(page, 'B', metrics.renewals, '0%');
    assert.deepEqual(await readSaved(page), saved);
    const freshTab = await context.newPage();
    try {
      await load(freshTab, results);
      await expectFresh(freshTab);
      assert.equal(await readSaved(freshTab), null);
    } finally {
      await freshTab.close();
    }

    await keyboard(button(page, 'Reset results'));
    await keyboard(button(page, 'Keep results'));
    await expectMetric(page, 'B', metrics.renewals, '0%');
    assert.deepEqual(await readSaved(page), saved);
    await keyboard(button(page, 'Reset results'));
    await keyboard(button(page, 'Clear results'));
    await expectFresh(page);
    assert.equal(await readSaved(page), null);
    await reload(page);
    await expectFresh(page);
  });
  console.log('320px keypad, explicit spoken-number confirmation, both cohort calculations, validation, facilitator boundary, actual export, reload, separate tab and reset passed.');

  await inBrowser({}, async page => {
    await load(page, results);
    await expectFresh(page);
    const back = page.getByRole('link', { name: /Back to the screening test/ });
    const offered = await enterDraftAmount(page, fields.offered, '42', touch);
    const leave = page.waitForEvent('dialog').then(async dialog => {
      await dialog.dismiss();
      return dialog.message();
    });
    const [prompt] = await Promise.all([leave, keyboard(back)]);
    assert.match(prompt, /Leave without saving this measure/);
    await page.waitForURL(results);
    assert.equal(await offered.getByRole('status', { name: fields.offered + ' draft' }).innerText(), '42');
    assert.equal(await readSaved(page), null);

    await enterDraftAmount(page, fields.paid, 0, touch);
    await choose(page, measures.cost, touch);
    assert.deepEqual((await readSaved(page)).cohorts, { A: { qualified: 42, paid: 0 }, B: {} });
    await expectMetric(page, 'A', metrics.first, '0%');
    await expectMetric(page, 'A', metrics.cost, 'Undefined');

    let downloads = 0;
    page.on('download', () => downloads++);
    const spend = await enterDraftAmount(page, fields.spend, '65.', touch);
    const paid = await enterDraftAmount(page, fields.paid, 3, touch);
    const exporter = button(page, 'Download results');
    await touch(exporter);
    const blocked = page.getByRole('alert').filter({ hasText: 'Enter a complete amount' });
    await blocked.waitFor();
    await page.waitForFunction(() => document.activeElement?.id === 'pp-amount-spend');
    await keyboard(button(page, 'Cohort B'));
    await page.getByRole('button', { name: 'Cohort A', exact: true, pressed: true }).waitFor();
    assert.equal(await spend.getByRole('status', { name: fields.spend + ' draft' }).innerText(), '65.');
    assert.equal(await paid.getByRole('status', { name: fields.paid + ' draft' }).innerText(), '3');
    assert.deepEqual((await readSaved(page)).cohorts.A, { qualified: 42, paid: 0 });

    await touch(button(spend, '5'));
    await touch(button(spend, '0'));
    const text = await downloadText(page, exporter, resultsFile);
    assert.match(text, /Acquisition cost · \$21\.83 · \$65\.50 acquisition spend ÷ 3 first-month paying subscribers/);
    assert.deepEqual((await readSaved(page)).cohorts.A, { qualified: 42, paid: 3, spend: 65.5 });
    assert.equal(downloads, 1, 'The incomplete amount must not have started a partial download');

    await enterDraftAmount(page, fields.spend, '100');
    await keyboard(button(spend, 'Cancel amount'));
    await spend.getByRole('button', { name: '65.5', exact: true, expanded: false }).waitFor();
    await page.waitForFunction(() => document.activeElement?.id === 'pp-amount-spend');
    await enterDraftAmount(page, fields.spend, '72');
    await choose(page, 'Cohort B');
    assert.deepEqual((await readSaved(page)).cohorts, { A: { qualified: 42, paid: 3, spend: 72 }, B: {} });
    await expectMetric(page, 'B', metrics.cost, 'Unknown');

    await enterDraftAmount(page, fields.paid, '9');
    await keyboard(paid.getByRole('button', { expanded: true }));
    await keyboard(button(page, 'Save measure'));
    await page.getByText('No changes to save.', { exact: true }).waitFor();
    assert.deepEqual((await readSaved(page)).cohorts.B, {});

    await enterDraftAmount(page, fields.spend, '10');
    const details = page.locator('summary').filter({ hasText: /^Cohort details$/ });
    await keyboard(details);
    const price = await enterDraftAmount(page, fields.price, '5.');
    await keyboard(details);
    await keyboard(button(page, 'Save measure'));
    await blocked.waitFor();
    await page.waitForFunction(() => document.activeElement?.id === 'pp-amount-price');
    assert.deepEqual((await readSaved(page)).cohorts.B, {});
    await keyboard(button(price, '0'));
    await saveMeasure(page, 'B', measures.cost);
    assert.deepEqual((await readSaved(page)).cohorts.B, { spend: 10, price: 5 });
    await expectMetric(page, 'B', metrics.cost, 'Unknown');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), null);
  });
  console.log('Pending entry navigation guard, atomic switch and download, incomplete amounts, cancellation, hidden price and unknown counts passed.');

  await inBrowser({ blockedStorage: true }, async page => {
    await load(page, results);
    await expectFresh(page);
    await enterDraftAmount(page, fields.offered, 3);
    await enterDraftAmount(page, fields.paid, 0);
    await keyboard(button(page, 'Save measure'));
    await page.getByRole('status').filter({ hasText: 'First payments updated in memory for Cohort A.' }).waitFor();
    await page.getByText('This browser couldn’t save the latest results. Download them before reloading or closing this tab.', { exact: true }).waitFor();
    await expectMetric(page, 'A', metrics.first, '0%', '0 first-month paying subscribers ÷ 3 qualified offers');
    const text = await downloadText(page, button(page, 'Download results'), resultsFile);
    assert.match(text, /Paid conversion · 0% · 0 first-month paying subscribers ÷ 3 qualified offers/);
    await reload(page);
    await expectFresh(page);
  });
  console.log('Storage denial permits in-memory calculations and download, then reload starts blank.');
} finally {
  await browser.close();
}
