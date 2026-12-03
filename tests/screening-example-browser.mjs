/** Verify the hypothetical screening example in built HTML and the interactive guide. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const guide = origin + '/nyc/investing';
const shared = guide + '?filter=screening&balance=25000';
const pilot = guide + '/pilot';
const tallyKey = 'flow-nyc-screening-tally-v1';
const secSource = 'https://www.sec.gov/about/reports-publications/beginners-guide-financial-statements';
const report = {
  id: 'fi-example-report', label: 'Screening explanation', heading: 'Example screening report',
  download: 'Download sample report', filename: 'flow-sample-screening-report.txt',
};
const alert = {
  id: 'fi-example-alert', label: 'Change alert', heading: 'Example change alert',
  download: 'Download sample alert', filename: 'flow-sample-change-alert.txt',
};
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

const summary = page => page.locator('details > summary').filter({ hasText: /^Preview the \$5 screening plan$/ });
const example = page => summary(page).locator('..');
const viewButtons = page => example(page).getByRole('group', { name: 'Screening example views', exact: true });
const viewButton = (page, view, pressed) => viewButtons(page).getByRole('button', { name: view.label, exact: true, pressed });
const sample = (page, view) => example(page).getByRole('link', { name: view.download, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });

async function withPhone(javaScriptEnabled, exercise) {
  const context = await browser.newContext({
    javaScriptEnabled, viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true,
    acceptDownloads: true, serviceWorkers: 'block', reducedMotion: 'reduce',
  });
  try {
    const writes = [];
    await context.route('**/*', route => {
      const request = route.request();
      if (!['GET', 'HEAD'].includes(request.method())) {
        writes.push(request.method());
        return route.abort();
      }
      return new URL(request.url()).origin === origin ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    const errors = [];
    page.setDefaultTimeout(30_000);
    page.setDefaultNavigationTimeout(45_000);
    page.on('pageerror', error => errors.push(error.message));
    await exercise(page);
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function expectFit(page) {
  const widths = await page.evaluate(() => ({ layout: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  assert.equal(widths.layout, 320);
  assert.ok(widths.content <= 321, 'The example must fit a 320px phone');
}

async function expectFocus(page, id) {
  await page.waitForFunction(target => document.activeElement?.id === target, id);
}

async function expectSampleLink(page, view) {
  const link = sample(page, view);
  await link.waitFor();
  assert.equal(new URL(await link.getAttribute('href'), page.url()).href, `${guide}/examples/${view.filename}`);
  return link;
}

function expectExampleContent(text, view) {
  assert.ok(text.includes(view.heading));
  assert.match(text, /fictional (?:company and figures|reporting date)/i);
  assert.match(text, /Pending human review/i);
  assert.match(text, /illustrates one financial measure/i);
  assert.match(text, /A full review also checks business activity/i);
  assert.match(text, /June 30, 2026/);
  assert.match(text, /\b20%/);
  assert.match(text, /\b15%/);
  if (view === alert) {
    assert.match(text, /March 31, 2026/);
    assert.match(text, /\b5 percentage points\b/i);
    assert.match(text, /Notification delivery is disabled/i);
  }
}

async function downloadText(page, trigger, filename) {
  const [download] = await Promise.all([page.waitForEvent('download'), trigger.press('Enter')]);
  assert.equal(download.suggestedFilename(), filename);
  assert.equal(await download.failure(), null);
  return readFile(await download.path(), 'utf8');
}

async function expectInteractiveView(page, view) {
  await page.waitForURL(shared + '#' + view.id);
  await viewButton(page, view, true).waitFor();
  assert.equal(await viewButtons(page).getByRole('button', { pressed: true }).count(), 1);
  await expectFocus(page, view.id);
  await page.getByRole('button', { name: 'Screening', exact: true, pressed: true }).waitFor();
  await page.getByRole('group', { name: 'Example balance', exact: true })
    .getByRole('button', { name: '$25,000', exact: true, pressed: true }).waitFor();
  await expectSampleLink(page, view);
  await sample(page, view === report ? alert : report).waitFor({ state: 'hidden' });
  const result = example(page).getByRole('region', { name: view.heading, exact: true });
  expectExampleContent(await result.innerText(), view);
  await expectFit(page);
}

try {
  await withPhone(false, async page => {
    const response = await page.goto(guide, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200);
    assert.doesNotMatch(await response.text(), /\/@vite\/client/, 'Run the script-disabled phase against a built preview or Vercel');
    await summary(page).waitFor();
    assert.equal(await example(page).getAttribute('open'), null);
    await summary(page).press('Enter');
    assert.equal(await example(page).getAttribute('open'), '');
    for (const view of [report, alert]) {
      const disclosure = example(page).locator('summary').filter({ hasText: new RegExp('^' + view.label + '$') });
      await disclosure.press('Enter');
      const trigger = await expectSampleLink(page, view);
      const contents = await downloadText(page, trigger, view.filename);
      expectExampleContent(contents, view);
      assert.ok(contents.includes(secSource));
      assert.match(contents, /Flow created the company, dates, and figures for this example/);
    }
    await expectFit(page);

    // Each native fragment jump must reveal the appropriate disclosure in a fresh document.
    await page.goto('about:blank');
    await page.goto(shared + '#fi-example', { waitUntil: 'domcontentloaded' });
    await example(page).getByText(/Fictional company and figures/).waitFor();
    for (const view of [report, alert]) {
      await page.goto('about:blank');
      await page.goto(shared + '#' + view.id, { waitUntil: 'domcontentloaded' });
      await example(page).getByRole('heading', { name: view.heading, exact: true }).waitFor();
      await expectSampleLink(page, view);
      await sample(page, view === report ? alert : report).waitFor({ state: 'hidden' });
    }
  });
  console.log('JavaScript-disabled disclosure, direct sample anchors, actual sample files and 320px layout passed.');

  await withPhone(true, async page => {
    await page.goto(shared + '#fi-example', { waitUntil: 'domcontentloaded' });
    await viewButtons(page).waitFor();
    await expectFocus(page, 'fi-example');
    await page.goto(shared + '#' + report.id, { waitUntil: 'domcontentloaded' });
    await expectInteractiveView(page, report);
    await page.evaluate(() => { window.flowExampleNavigationFixture = 'ready'; });
    await viewButton(page, alert).tap();
    await expectInteractiveView(page, alert);
    assert.equal(await page.evaluate(() => window.flowExampleNavigationFixture), 'ready');
    await page.goBack();
    await expectInteractiveView(page, report);
    await page.goForward();
    await expectInteractiveView(page, alert);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectInteractiveView(page, alert);
    await viewButton(page, report).press('Enter');
    await expectInteractiveView(page, report);
    await example(page).locator('summary').filter({ hasText: /^Sources for the example$/ }).press('Enter');
    const source = example(page).getByRole('link', { name: 'SEC guide to financial statements', exact: true });
    await source.waitFor();
    assert.equal(await source.getAttribute('href'), secSource);
    await source.focus();
    assert.ok(await source.evaluate(link => link === document.activeElement));
    const research = await downloadText(page, button(page, 'Download research'), 'flow-nyc-halal-investing-research.txt');
    expectExampleContent(research, report);
    expectExampleContent(research, alert);
    assert.match(research, /Annual fees at \$25,000/i);

    await page.goto(pilot, { waitUntil: 'domcontentloaded' });
    await button(page, 'Start an interview').waitFor();
    // Use a fixture for the first nine results, then complete the last interview through the UI.
    const startingTally = { counts: { free: 3, monthly: 4, neither: 2 }, last: 'neither' };
    await page.evaluate(({ key, tally }) => sessionStorage.setItem(key, JSON.stringify(tally)), { key: tallyKey, tally: startingTally });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: '9 of 10 answers', exact: true }).waitFor();
    await button(page, 'Start an interview').tap();
    await page.getByRole('heading', { name: 'Which stock screening option would you choose?', exact: true }).waitFor();
    async function expectPilotPrivacy() {
      assert.equal(await summary(page).count(), 0);
      assert.equal(await page.locator('a[href*="#fi-example"], a[href*="/nyc/investing/examples/"]').count(), 0);
      assert.equal(await viewButtons(page).count(), 0);
    }
    await expectPilotPrivacy();
    await button(page, 'Free stock status').tap();
    await button(page, 'Count this answer').tap();
    await page.getByRole('heading', { name: 'Answer counted', exact: true }).waitFor();
    await expectPilotPrivacy();
    await button(page, 'Return to tally').tap();
    const sampleReport = page.getByRole('link', { name: 'View the sample screening report', exact: true });
    await sampleReport.tap();
    await page.waitForURL(guide + '#' + report.id);
    await viewButton(page, report, true).waitFor();
    await expectFocus(page, report.id);
    assert.equal(await page.getByText('10 of 10 answers', { exact: true }).count(), 0);
    await page.goBack();
    await page.waitForURL(pilot);
    const totals = page.getByRole('region', { name: '10 of 10 answers', exact: true });
    await totals.waitFor();
    assert.deepEqual(await totals.locator('dd').allTextContents(), ['4', '4', '2']);
  });
  console.log('320px example focus, touch and keyboard views, filter/balance preservation, Back/Forward/reload, research export and completed pilot handoff passed.');
} finally {
  await browser.close();
}
