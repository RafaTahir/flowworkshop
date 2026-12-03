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
const rule = {
  id: 'fi-example-rule-change', label: 'Rule change', heading: 'When the screening rule changes',
  download: 'Download rule change example', filename: 'flow-sample-rule-change.txt',
};
const views = [report, alert, rule];
const methodology = 'https://www.spglobal.com/spdji/en/documents/methodologies/methodology-sp-shariah-indices.pdf';
const ruleSources = [
  'https://www.spglobal.com/spdji/en/documents/indexnews/announcements/20260820-1484595/1484595_sp-shariah-indices-update-20260820.pdf#page=2',
  methodology + '#page=8',
  methodology + '#page=33',
];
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

async function withViewport(javaScriptEnabled, exercise, width = 320) {
  const context = await browser.newContext({
    javaScriptEnabled, viewport: { width, height: 844 }, isMobile: width === 320, hasTouch: width === 320,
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
  const widths = await page.evaluate(() => ({ viewport: innerWidth, layout: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  assert.equal(widths.viewport, page.viewportSize().width);
  assert.ok(widths.content <= widths.layout + 1, 'The example must fit the viewport');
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
  assert.match(text, /Pending human review/i);
  if (view === rule) {
    assert.match(text, /effective after market close (?:on )?September 18, 2026/i);
    assert.match(text, /same fictional inputs/i);
    assert.match(text, /\$6\.5 billion ÷ \$20 billion in 36-month average market value of equity/i);
    assert.match(text, /32\.5%/);
    assert.match(text, /Below 33%/i);
    assert.match(text, /Below 30%/i);
    assert.match(text, /32% upper buffer for a previously compliant stock/i);
    assert.match(text, /business activity and the separate cash ratio/i);
    return;
  }
  assert.match(text, /fictional (?:company and figures|reporting date)/i);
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

function expectRuleSources(text) {
  assert.match(text, /two[- ]percentage[- ]point buffer/i);
  assert.match(text, /rule and its effective date are published by S&P Dow Jones Indices/i);
  assert.match(text, /prior review result, and financial inputs are fictional/i);
  assert.match(text, /August 20, 2026/);
  for (const url of ruleSources) assert.ok(text.includes(url), 'Missing rule source ' + url);
}

async function expectRuleLinks(container) {
  for (const url of ruleSources) {
    const link = container.locator('a[href="' + url + '"]');
    await link.waitFor();
    assert.match(await link.innerText(), /S&P/i);
  }
}

async function openExampleSources(page) {
  const toggle = example(page).locator('summary').filter({ hasText: /^Sources for the example$/ });
  if (await toggle.locator('..').getAttribute('open') === null) await toggle.press('Enter');
}

async function reviewSpokenChoice(page, text, current) {
  await page.evaluate(phrase => { window.screeningExampleTestPhrase = phrase; }, text);
  await button(page, 'Speak an example').tap();
  await button(page, 'Finish speaking').tap();
  const draft = example(page).getByRole('textbox', { name: 'Review your spoken answer' });
  await draft.waitFor();
  assert.equal(await draft.inputValue(), text);
  assert.equal(page.url(), shared + '#' + current.id, 'A transcript must be confirmed before moving');
  await viewButton(page, current, true).waitFor();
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
  for (const other of views.filter(item => item !== view)) await sample(page, other).waitFor({ state: 'hidden' });
  const result = example(page).getByRole('region', { name: view.heading, exact: true });
  expectExampleContent(await result.innerText(), view);
  await expectFit(page);
}

try {
  await withViewport(false, async page => {
    const response = await page.goto(guide, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200);
    assert.doesNotMatch(await response.text(), /\/@vite\/client/, 'Run the script-disabled phase against a built preview or Vercel');
    await summary(page).waitFor();
    assert.equal(await example(page).getAttribute('open'), null);
    await summary(page).press('Enter');
    assert.equal(await example(page).getAttribute('open'), '');
    for (const view of views) {
      const disclosure = example(page).locator('summary').filter({ hasText: new RegExp('^' + view.label + '$') });
      await disclosure.press('Enter');
      const trigger = await expectSampleLink(page, view);
      const contents = await downloadText(page, trigger, view.filename);
      expectExampleContent(contents, view);
      if (view === rule) {
        expectRuleSources(contents);
        await expectRuleLinks(disclosure.locator('..'));
      } else {
        assert.ok(contents.includes(secSource));
        assert.match(contents, /Flow created the company, dates, and figures for this example/);
      }
    }
    await expectFit(page);

    // Each native fragment jump must reveal the appropriate disclosure in a fresh document.
    await page.goto('about:blank');
    await page.goto(shared + '#fi-example', { waitUntil: 'domcontentloaded' });
    await example(page).getByText(/Fictional company and (?:financial )?figures/).waitFor();
    for (const view of views) {
      await page.goto('about:blank');
      await page.goto(shared + '#' + view.id, { waitUntil: 'domcontentloaded' });
      const heading = example(page).getByRole('heading', { name: view.heading, exact: true });
      await heading.waitFor();
      const link = await expectSampleLink(page, view);
      for (const other of views.filter(item => item !== view)) await sample(page, other).waitFor({ state: 'hidden' });
      if (view === rule) {
        expectExampleContent(await heading.locator('xpath=ancestor::details[1]').innerText(), rule);
        const contents = await downloadText(page, link, view.filename);
        expectRuleSources(contents);
      }
      await expectFit(page);
    }
  });
  console.log('JavaScript-disabled disclosure, direct sample anchors, actual sample files and 320px layout passed.');

  await withViewport(true, async page => {
    await page.goto(shared + '#fi-example', { waitUntil: 'domcontentloaded' });
    await viewButtons(page).waitFor();
    await expectFocus(page, 'fi-example');
    await page.goto(shared + '#' + report.id, { waitUntil: 'domcontentloaded' });
    await expectInteractiveView(page, report);
    await page.evaluate(() => { window.flowExampleNavigationFixture = 'ready'; });
    await viewButton(page, alert).tap();
    await expectInteractiveView(page, alert);
    await viewButton(page, rule).tap();
    await expectInteractiveView(page, rule);
    assert.equal(await page.evaluate(() => window.flowExampleNavigationFixture), 'ready');
    await page.goBack();
    await expectInteractiveView(page, alert);
    await page.goBack();
    await expectInteractiveView(page, report);
    await page.goForward();
    await expectInteractiveView(page, alert);
    await page.goForward();
    await expectInteractiveView(page, rule);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectInteractiveView(page, rule);
    await openExampleSources(page);
    await expectRuleLinks(example(page));
    const ruleText = await downloadText(page, sample(page, rule), rule.filename);
    expectExampleContent(ruleText, rule);
    expectRuleSources(ruleText);
    await viewButton(page, report).press('Enter');
    await expectInteractiveView(page, report);
    await openExampleSources(page);
    const source = example(page).getByRole('link', { name: 'SEC guide to financial statements', exact: true });
    await source.waitFor();
    assert.equal(await source.getAttribute('href'), secSource);
    await source.focus();
    assert.ok(await source.evaluate(link => link === document.activeElement));
    const research = await downloadText(page, button(page, 'Download research'), 'flow-nyc-halal-investing-research.txt');
    expectExampleContent(research, report);
    expectExampleContent(research, alert);
    expectExampleContent(research, rule);
    expectRuleSources(research);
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
  await withViewport(true, async page => {
    await page.addInitScript(() => {
      window.SpeechRecognition = class {
        processLocally = false;
        static async available({ processLocally }) { return processLocally ? 'available' : 'unavailable'; }
        start() { if (!this.processLocally) throw new Error('Local recognition required'); }
        abort() {}
        stop() {
          this.onresult({ results: [[{ transcript: window.screeningExampleTestPhrase }]] });
          this.onend();
        }
      };
    });
    await page.goto(shared + '#' + report.id, { waitUntil: 'domcontentloaded' });
    await expectInteractiveView(page, report);
    await reviewSpokenChoice(page, 'rule change', report);
    await button(page, 'Cancel').tap();
    await button(page, 'Speak an example').waitFor();
    await viewButton(page, report, true).waitFor();
    assert.equal(page.url(), shared + '#' + report.id);
    for (const [phrase, current, next] of [['rule change', report, rule], ['report', rule, report], ['alert', report, alert]]) {
      await reviewSpokenChoice(page, phrase, current);
      await button(page, 'Use this answer').tap();
      await expectInteractiveView(page, next);
    }
    await viewButton(page, rule).tap();
    await expectInteractiveView(page, rule);
    await reviewSpokenChoice(page, 'report or alert', rule);
    await button(page, 'Use this answer').tap();
    await button(page, 'Speak an example').waitFor();
    assert.equal(page.url(), shared + '#' + rule.id);
    await viewButton(page, rule, true).waitFor();
    const status = example(page).getByRole('status');
    await status.waitFor();
    assert.match(await status.innerText(), /choose one example.*report.*alert.*rule change/i);
    for (const view of views) assert.ok(await viewButton(page, view).isEnabled());
    await viewButton(page, alert).tap();
    await expectInteractiveView(page, alert);
  });
  console.log('320px local recognition fixture, transcript review/cancel, all three confirmed choices and ambiguous-answer tile recovery passed.');
  await withViewport(true, async page => {
    await page.goto(shared + '#' + report.id, { waitUntil: 'domcontentloaded' });
    await expectInteractiveView(page, report);
    await page.keyboard.press('Tab');
    await expectFocus(page, alert.id);
    await page.keyboard.press('Tab');
    await expectFocus(page, rule.id);
    await page.keyboard.press('Enter');
    await expectInteractiveView(page, rule);
    await page.keyboard.press('Tab');
    const link = sample(page, rule);
    const speak = button(page, 'Speak an example');
    if (await speak.evaluate(node => node === document.activeElement)) await page.keyboard.press('Tab');
    assert.ok(await link.evaluate(node => node === document.activeElement), 'Tab reaches the rule change download');
    expectRuleSources(await downloadText(page, link, rule.filename));
    await page.goBack();
    await expectInteractiveView(page, report);
  }, 1280);
  console.log('1280px desktop keyboard navigation, rule sample download and Back passed.');
} finally {
  await browser.close();
}
