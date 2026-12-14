/** Check the paid-pilot editor's guided handoffs using synthetic local observations. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { paidValueLabels, paidValueNote, paidValueTitle } from '../src/features/pilot/paidPilotValue.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const address = new URL('/nyc/investing/paid-pilots', process.env.FLOW_TEST_URL || 'http://127.0.0.1:5173').href;
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});
const button = (within, name) => within.getByRole('button', { name, exact: typeof name === 'string' });
const group = (within, name) => within.getByRole('group', { name, exact: true });
const offered = 'Qualified people offered this price';
const paying = 'First-month paying subscribers';
const spend = 'Acquisition spend for this cohort (USD)';
const price = 'Monthly subscription price (USD)';
const nextB = /qualified offers.*Cohort B/i;
const nextCost = /spend.*Cohort A/i;

async function expectFocus(page, id) {
  await page.waitForFunction(target => document.activeElement?.id === target, id);
  const box = await page.locator('#' + id).boundingBox();
  assert.ok(box && box.y + box.height > 0 && box.y < page.viewportSize().height, 'Focused destination must be visible');
}

async function exercise(width) {
  const touch = width === 320;
  const context = await browser.newContext({
    viewport: { width, height: 844 }, isMobile: touch, hasTouch: touch, acceptDownloads: true,
    serviceWorkers: 'block', reducedMotion: 'reduce',
  });
  try {
    const writes = [];
    await context.route('**/*', route => {
      const request = route.request();
      if (['GET', 'HEAD', 'OPTIONS'].includes(request.method())) return route.continue();
      writes.push(request.method() + ' ' + new URL(request.url()).pathname);
      return route.abort();
    });
    await context.addInitScript(() => {
      // Enter the device dictation review without opening a physical microphone.
      Object.defineProperty(window, 'SpeechRecognition', { value: undefined });
      Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined });
      Object.defineProperty(navigator, 'mediaDevices', { value: undefined });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const activate = control => touch ? control.tap() : control.press('Enter');
    const editor = page.getByRole('region', { name: 'Enter cohort observations', exact: true });
    const comparison = page.getByRole('region', { name: 'Cohort comparison', exact: true });
    const table = comparison.getByRole('table', { name: 'Paid pilot measures by cohort', exact: true });
    const estimates = comparison.getByRole('table', { name: paidValueTitle, exact: true });
    const save = button(editor, 'Save measure');
    const view = button(editor, 'View comparison');

    async function enter(label, value, accept = true) {
      const field = group(editor, label);
      await activate(field.getByRole('button', { expanded: false }));
      for (const digit of value) await activate(button(field, digit));
      if (accept) await activate(button(field, 'Use amount'));
      return field;
    }
    async function details(amount, date) {
      const disclosure = editor.locator('summary').filter({ hasText: /^Cohort details$/ });
      await activate(disclosure);
      await enter(price, amount);
      await group(editor, 'Observed through').getByLabel('Observed through', { exact: true }).fill(date);
      await activate(disclosure);
    }
    function row(label, within = table) {
      return within.getByRole('row').filter({ has: page.getByRole('rowheader', { name: label, exact: true }) });
    }
    async function estimate(label, expected) {
      const cells = row(label, estimates).getByRole('cell');
      await cells.first().waitFor();
      assert.deepEqual((await cells.allInnerTexts()).map(value => value.trim()), expected, label);
    }

    await page.goto(address, { waitUntil: 'domcontentloaded' });
    await activate(view);
    await expectFocus(page, 'pp-comparison');
    assert.equal(await estimates.count(), 0, 'No estimate before recording a monthly price');
    await activate(button(comparison, /qualified offers.*Cohort A/i));
    await expectFocus(page, 'pp-amount-qualified');
    await details('5', '2025-04-01');
    await enter(offered, '20');
    await enter(paying, '4', false);
    await activate(save);
    await editor.getByRole('status').filter({ hasText: 'First payments saved for Cohort A.' }).waitFor();
    const next = button(editor, nextB);
    const nextBox = await next.boundingBox();
    assert.ok(nextBox && nextBox.y >= 0 && nextBox.y + nextBox.height <= 844, 'Show the next action beside Save');
    if (touch) await activate(next);
    else {
      await activate(view);
      await expectFocus(page, 'pp-comparison');
      await activate(button(comparison, nextB));
    }
    await expectFocus(page, 'pp-amount-qualified');
    await editor.getByRole('button', { name: 'Cohort B', exact: true, pressed: true }).waitFor();
    await editor.getByRole('button', { name: 'First payments', exact: true, pressed: true }).waitFor();
    await details('8', '2025-05-01');
    await enter(offered, '10');
    await enter(paying, '11');
    await activate(view);
    await editor.getByRole('alert').filter({ hasText: /cannot exceed/i }).waitFor();
    await expectFocus(page, 'pp-amount-paid');
    await row('Paid conversion').getByRole('cell').nth(1).getByText('Unknown', { exact: true }).waitFor();
    await estimate(paidValueLabels.first, ['$20.00', 'Unknown']);

    const field = group(editor, paying);
    await activate(field.getByRole('button', { expanded: false }));
    await activate(button(field, 'Say amount'));
    const review = field.getByRole('textbox', { name: 'Review your spoken answer', exact: true });
    await review.fill('three');
    await activate(view);
    await editor.getByRole('alert').filter({ hasText: /Confirm or cancel the spoken amount/i }).waitFor();
    await expectFocus(page, 'pp-amount-paid');
    assert.equal(await review.inputValue(), 'three');
    await estimate(paidValueLabels.first, ['$20.00', 'Unknown']);
    await activate(button(field, 'Use this answer'));
    await activate(view);
    await expectFocus(page, 'pp-comparison');

    const conversion = row('Paid conversion').getByRole('cell');
    assert.match(await conversion.nth(0).innerText(), /20%[\s\S]*4 first-month paying subscribers ÷ 20 qualified offers/);
    assert.match(await conversion.nth(1).innerText(), /30%[\s\S]*3 first-month paying subscribers ÷ 10 qualified offers/);
    assert.deepEqual(await row('Monthly subscription price').getByRole('cell').allInnerTexts(), ['$5.00', '$8.00']);
    assert.deepEqual(await row('Observed through').getByRole('cell').allInnerTexts(), ['2025-04-01', '2025-05-01']);
    await estimate(paidValueLabels.first, ['$20.00', '$24.00']);
    await estimate(paidValueLabels.second, ['Unknown', 'Unknown']);
    await estimate(paidValueLabels.afterSpend, ['Unknown', 'Unknown']);
    await comparison.getByText(paidValueNote, { exact: true }).waitFor();
    assert.ok(await estimates.evaluate(el => el.getBoundingClientRect().width <= innerWidth + 1));
    const readingLines = await comparison.locator('.pp-reading p').allInnerTexts();
    const reading = readingLines.join('\n');
    assert.match(reading, /Cohort A[^.]*4 first-month paying subscribers[^.]*20 qualified offers/i);
    assert.match(reading, /Cohort B[^.]*3 first-month paying subscribers[^.]*10 qualified offers/i);
    assert.match(reading, /monthly prices and observation dates differ/i);
    const [file] = await Promise.all([page.waitForEvent('download'), activate(button(comparison, 'Download results'))]);
    assert.equal(file.suggestedFilename(), 'flow-paid-pilot-comparison.txt');
    assert.equal(await file.failure(), null);
    const report = await readFile(await file.path(), 'utf8');
    assert.ok(report.includes(paidValueTitle) && report.includes(paidValueNote));
    assert.ok(report.includes(paidValueLabels.first + ' · A $20.00 · B $24.00'));
    for (const detail of [...readingLines, '4 first-month paying subscribers ÷ 20 qualified offers', '3 first-month paying subscribers ÷ 10 qualified offers', '2025-04-01', '2025-05-01', '$5.00', '$8.00']) {
      assert.ok(report.includes(detail), 'Include ' + detail + ' in the comparison download');
    }
    await activate(button(comparison, nextCost));
    await expectFocus(page, 'pp-amount-spend');
    await editor.getByRole('button', { name: 'Acquisition cost', exact: true, pressed: true }).waitFor();
    await enter(spend, '0', false);
    await activate(view);
    await expectFocus(page, 'pp-comparison');
    await row('Acquisition cost').getByRole('cell').nth(0).getByText('$0.00', { exact: true }).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal(page.url(), address);
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
    console.log(width + 'px ' + (touch ? 'touch' : 'keyboard') + ' passed guided totals, focus, guarded drafts/voice, cohort context and download.');
  } finally { await context.close(); }
}

try {
  await exercise(320);
  await exercise(1280);
} finally { await browser.close(); }
