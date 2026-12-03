/** Check location-scoped tallies with synthetic answers in isolated 320px browser tabs. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:5173').origin;
const pilot = origin + '/nyc/investing/pilot';
const atlas = origin + '/nyc/muslim-markets';
const generic = 'Borough unspecified';
const labels = ['Free stock status', '$5 monthly plan', 'Neither option'];
const address = scope => scope === generic ? pilot : pilot + '/' + scope.toLowerCase();
const button = (page, name) => page.getByRole('button', { name, exact: true });
const chooser = page => page.locator('details').filter({ has: page.locator('summary').filter({ hasText: /^Change collection location$/ }) });
const scopeTile = (picker, scope) => picker.getByRole('link', { name: scope, exact: true }).or(picker.getByRole('button', { name: scope, exact: true }));
const browser = await chromium.launch({ headless: true, ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }) });

async function expectTally(page, scope, counts) {
  await page.waitForURL(address(scope));
  await page.getByText('Collection location · ' + scope, { exact: true }).waitFor();
  const total = counts.reduce((sum, count) => sum + count, 0);
  await page.getByRole('heading', { name: total + ' of 10 answers', exact: true }).waitFor();
  for (const [i, label] of labels.entries()) {
    const term = page.getByRole('term').filter({ hasText: label });
    assert.equal(await term.locator('..').getByRole('definition').innerText(), String(counts[i]));
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function changeLocation(page, scope) {
  const picker = chooser(page);
  const summary = picker.locator('summary');
  if (!await picker.evaluate(details => details.open)) await summary.press('Enter');
  await scopeTile(picker, scope).press('Enter');
  await page.waitForURL(address(scope));
}

async function dictateLocation(page, phrase) {
  const picker = chooser(page);
  if (!await picker.evaluate(details => details.open)) await picker.locator('summary').press('Enter');
  await picker.getByRole('button', { name: 'Speak a collection location', exact: true }).tap();
  const editor = picker.getByRole('textbox', { name: 'Review your spoken answer' });
  await editor.fill(phrase);
  await picker.getByRole('button', { name: 'Use this answer', exact: true }).tap();
}

async function count(page, label) {
  await button(page, 'Start an interview').tap();
  await page.getByRole('heading', { name: 'Which stock screening option would you choose?', exact: true }).waitFor();
  assert.equal(await chooser(page).count(), 0);
  assert.equal(await page.getByRole('term').count(), 0, 'Participants should not see earlier answers');
  await button(page, label).tap();
  await button(page, 'Count this answer').tap();
  await page.getByRole('heading', { name: 'Answer counted', exact: true }).waitFor();
  await button(page, 'Return to tally').tap();
}

async function download(page, scope) {
  const control = button(page, 'Download tally');
  const [file] = await Promise.all([page.waitForEvent('download'), control.press('Enter')]);
  const place = scope === generic ? '' : scope.toLowerCase() + '-';
  assert.equal(file.suggestedFilename(), `flow-nyc-${place}screening-test.txt`);
  assert.equal(await file.failure(), null);
  const text = await readFile(await file.path(), 'utf8');
  assert.ok(text.includes('Collection location · ' + scope));
  return text;
}

async function visitPaidComparison(page, scope, counts) {
  await page.getByRole('link', { name: 'Compare paid pilots', exact: true }).press('Enter');
  await page.getByRole('heading', { name: 'Compare paid pilots', exact: true }).waitFor();
  const back = page.getByRole('link', { name: /Back to the screening test/i });
  assert.equal(await back.getAttribute('href'), new URL(address(scope)).pathname);
  await back.press('Enter');
  await expectTally(page, scope, counts);
}

try {
  const context = await browser.newContext({ viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', acceptDownloads: true });
  // Drive only the device-dictation review. No recording permission or model is required.
  await context.addInitScript(() => {
    for (const name of ['SpeechRecognition', 'webkitSpeechRecognition']) Object.defineProperty(window, name, { value: undefined });
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined });
  });
  const writes = [];
  const errors = [];
  context.on('page', page => page.on('pageerror', err => errors.push(err.message)));
  await context.route('**/*', route => {
    if (['GET', 'HEAD'].includes(route.request().method())) return route.continue();
    writes.push(route.request().method());
    return route.abort();
  });
  const page = await context.newPage();
  const oldKey = 'flow-nyc-screening-tally-v1';
  await page.goto(pilot, { waitUntil: 'commit' });
  await expectTally(page, generic, [0, 0, 0]);
  const picker = chooser(page);
  await picker.locator('summary').press('Enter');
  for (const location of ['Bronx', 'Brooklyn', 'Manhattan', 'Queens', 'Staten Island', generic]) {
    await scopeTile(picker, location).waitFor();
  }
  await page.evaluate(key => sessionStorage.setItem(key, JSON.stringify({ counts: { free: 0, monthly: 0, neither: 1 }, last: 'neither' })), oldKey);
  await page.reload();
  await expectTally(page, generic, [0, 0, 1]);

  await page.goto(atlas + '?borough=queens', { waitUntil: 'commit' });
  const profile = page.getByRole('region', { name: 'Selected borough details' });
  const run = profile.getByRole('link', { name: 'Run the one-question screening test', exact: true });
  await run.tap();
  await expectTally(page, 'Queens', [0, 0, 0]);
  await count(page, labels[1]);
  await expectTally(page, 'Queens', [0, 1, 0]);
  const queensText = await download(page, 'Queens');
  assert.match(queensText, /\$5 monthly plan · 1/);
  const shared = await context.newPage();
  await shared.goto(page.url(), { waitUntil: 'commit' });
  await expectTally(shared, 'Queens', [0, 0, 0]);
  await shared.close();

  await page.goBack();
  await page.getByRole('region', { name: 'Borough map' }).getByRole('button', { name: /^Bronx\b/ }).tap();
  await run.tap();
  await expectTally(page, 'Bronx', [0, 0, 0]);
  assert.ok(await button(page, 'Undo last answer').isDisabled());
  await count(page, labels[0]);
  await expectTally(page, 'Bronx', [1, 0, 0]);
  const bronxText = await download(page, 'Bronx');
  assert.match(bronxText, /Free stock status · 1/);
  assert.match(bronxText, /\$5 monthly plan · 0/);
  await visitPaidComparison(page, 'Bronx', [1, 0, 0]);
  await dictateLocation(page, 'Queens or Brooklyn');
  await chooser(page).getByRole('status').filter({ hasText: /choose one borough/i }).waitFor();
  await expectTally(page, 'Bronx', [1, 0, 0]);
  await dictateLocation(page, 'Queens');
  await expectTally(page, 'Queens', [0, 1, 0]);
  await page.reload();
  await expectTally(page, 'Queens', [0, 1, 0]);
  await page.goBack();
  await expectTally(page, 'Bronx', [1, 0, 0]);
  await page.goForward();
  await expectTally(page, 'Queens', [0, 1, 0]);

  await page.evaluate(() => { URL.createObjectURL = () => { throw new Error('Synthetic unavailable download'); }; });
  await button(page, 'Download tally').tap();
  const copy = page.getByRole('textbox', { name: 'Tally text', exact: true });
  assert.equal(await copy.inputValue(), queensText);
  assert.ok(await copy.evaluate(el => el.readOnly && el.selectionStart === 0 && el.selectionEnd === el.value.length));
  await changeLocation(page, 'Bronx');
  await expectTally(page, 'Bronx', [1, 0, 0]);
  await copy.waitFor({ state: 'detached' });
  await changeLocation(page, 'Queens');
  await button(page, 'Undo last answer').tap();
  await expectTally(page, 'Queens', [0, 0, 0]);
  await copy.waitFor({ state: 'detached' });
  await changeLocation(page, 'Bronx');
  await expectTally(page, 'Bronx', [1, 0, 0]);
  await button(page, 'Start a new tally').tap();
  await button(page, 'Keep tally').press('Enter');
  await expectTally(page, 'Bronx', [1, 0, 0]);
  await button(page, 'Start a new tally').tap();
  await button(page, 'Clear this tally').press('Enter');
  await expectTally(page, 'Bronx', [0, 0, 0]);
  await changeLocation(page, generic);
  await expectTally(page, generic, [0, 0, 1]);
  await visitPaidComparison(page, generic, [0, 0, 1]);
  await page.reload();
  assert.match(await download(page, generic), /Neither option · 1/);

  const inMemory = await context.newPage();
  await inMemory.addInitScript(() => Object.defineProperty(window, 'sessionStorage', {
    get() { throw new DOMException('Synthetic storage refusal', 'SecurityError'); },
  }));
  await inMemory.goto(address('Queens'), { waitUntil: 'commit' });
  await count(inMemory, labels[1]);
  await expectTally(inMemory, 'Queens', [0, 1, 0]);
  await changeLocation(inMemory, 'Bronx');
  await expectTally(inMemory, 'Bronx', [0, 0, 0]);
  await count(inMemory, labels[2]);
  await changeLocation(inMemory, 'Queens');
  await expectTally(inMemory, 'Queens', [0, 1, 0]);
  assert.match(await download(inMemory, 'Queens'), /Neither option · 0/);
  await inMemory.close();
  assert.deepEqual(writes, []);
  assert.deepEqual(errors, []);
  console.log('320px Queens/Bronx independent counting, history, chooser, undo/reset, generic legacy restore, scoped downloads, exact copy and denied-storage fallback passed.');
} finally {
  await browser.close();
}
