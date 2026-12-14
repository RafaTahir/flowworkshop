/** Check native and interactive screening samples. Set FLOW_PDF_PYTHON to a Python with pypdf. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const guide = origin + '/nyc/investing';
const shared = guide + '?filter=screening&balance=25000';
const pilot = guide + '/pilot';
const tallyKey = 'flow-nyc-screening-tally-v1';
const secSource = 'https://www.sec.gov/about/reports-publications/beginners-guide-financial-statements';
const backgroundSources = [
  secSource,
  'https://www.investor.gov/introduction-investing/investing-basics/glossary/market-capitalization',
  'https://www.msci.com/indexes/group/islamic-indexes',
];
const report = {
  id: 'fi-example-report', label: 'Screening explanation', heading: 'Example screening report',
  download: 'Download sample report (PDF)', filename: 'flow-sample-screening-report.pdf',
};
const alert = {
  id: 'fi-example-alert', label: 'Change alert', heading: 'Example change alert',
  download: 'Download sample alert (PDF)', filename: 'flow-sample-change-alert.pdf',
};
const rule = {
  id: 'fi-example-rule-change', label: 'Rule change', heading: 'When the screening rule changes',
  download: 'Download rule change example (PDF)', filename: 'flow-sample-rule-change.pdf',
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
    page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 30_000));
    page.setDefaultNavigationTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 45_000));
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
  assert.ok(text.includes(view.heading), view.heading);
  assert.match(text, /Example Company/i);
  assert.match(text, /Pending human review/i);
  if (view === rule) {
    assert.match(text, /effective after market close (?:on )?September 18, 2026/i);
    assert.match(text, /same fictional inputs/i);
    assert.match(text, /\$6\.5 billion ÷ \$20 billion in 36-month average market value of equity/i);
    assert.match(text, /32\.5%/);
    assert.match(text, /Previous leverage threshold/i);
    assert.match(text, /Updated leverage threshold/i);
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
  assert.match(text, /Debt as a share of total assets/i);
  if (view === report) {
    assert.match(text, /Debt as a share of market value/i);
    assert.match(text, /\$24 million ÷ \$120 million in total assets/);
    assert.match(text, /\$24 million ÷ \$160 million in stock market value/);
  } else {
    assert.match(text, /March 31, 2026/);
    assert.match(text, /\$18 million ÷ \$120 million, then \$24 million ÷ \$120 million/);
    assert.match(text, /20% minus 15%/);
    assert.match(text, /\b5 percentage points\b/i);
    assert.match(text, /Notification delivery is disabled/i);
  }
}

async function expectRuleLinks(container) {
  assert.match(await container.innerText(), /two[- ]percentage[- ]point buffer/i);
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

async function downloadPdf(page, trigger, filename) {
  const [download] = await Promise.all([page.waitForEvent('download'), trigger.press('Enter')]);
  assert.equal(download.suggestedFilename(), filename);
  assert.equal(await download.failure(), null);
  // A horizontal bar has a track and a value rectangle sharing its origin and height.
  const extract = `
import json, sys
from pypdf import PdfReader
pages = PdfReader(sys.argv[1]).pages
text, urls, bars = [], set(), {}
for page in pages:
    text.append(page.extract_text())
    for ref in page.get('/Annots', []):
        obj = ref.get_object()
        if obj.get('/Subtype') == '/Link' and '/A' in obj and '/URI' in obj['/A']:
            urls.add(obj['/A']['/URI'])
    if len(pages) == 1:
        for args, op in page.get_contents().operations:
            if op == b're':
                x, y, width, height = map(float, args)
                if width > abs(height) > 0:
                    bars.setdefault((x, y, height), []).append(width)
print(json.dumps(dict(text=' '.join(text), urls=sorted(urls), pages=len(pages),
                      bars=sum(len(row) == 2 and row[0] >= row[1] for row in bars.values()))))
`;
  const result = spawnSync(process.env.FLOW_PDF_PYTHON || 'python', ['-c', extract, await download.path()], { encoding: 'utf8' });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  const pdf = JSON.parse(result.stdout);
  pdf.text = pdf.text.replace(/\s+/g, ' ')
    .replace(/Shariah-compliant investing in New York\s*(?:Contents\s*)?\d+\s*\/\s*\d+\s*flow\.\s*\$5 screening plan/g, '');
  return pdf;
}

function expectPdfExample({ text, urls }, view) {
  expectExampleContent(text, view);
  assert.match(text, /Proposed \$5 monthly plan/i);
  if (view === rule) {
    assert.match(text, /rule and its effective date are published by S&P Dow Jones Indices/i);
    assert.match(text, /prior review result, and financial inputs are fictional/i);
    assert.match(text, /August 20, 2026/);
  } else {
    assert.match(text, /Flow created the company, dates, and figures for this example/);
  }
  for (const url of view === rule ? ruleSources : backgroundSources) {
    assert.ok(urls.includes(url), 'Missing clickable PDF source ' + url);
  }
}

async function checkSample(page, view) {
  const sampleLink = await expectSampleLink(page, view);
  const chart = sampleLink.locator('xpath=ancestor::*[self::section or self::details][1]').locator('figure');
  const values = view === report ? [20, 15] : view === alert ? [15, 20] : [32.5, 33, 30, 32];
  assert.deepEqual(await chart.locator('strong').allTextContents(), values.map(value => value + '%'));
  const bars = await chart.locator('meter, .fi-example-track').evaluateAll(tracks => tracks.map(track =>
    track.tagName === 'METER' ? track.value / track.max : track.firstElementChild.offsetWidth / track.offsetWidth));
  assert.equal(bars.length, values.length);
  assert.ok(bars.every((ratio, i) => Math.abs(ratio - values[i] / (view === rule ? 35 : 25)) < .015));
  const pdf = await downloadPdf(page, sampleLink, view.filename);
  assert.equal(pdf.pages, 1, view.filename);
  assert.equal(pdf.bars, values.length, view.filename + ' must show all comparison bars');
  expectPdfExample(pdf, view);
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
      await checkSample(page, view);
      if (view === rule) await expectRuleLinks(disclosure.locator('..'));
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
      await expectSampleLink(page, view);
      for (const other of views.filter(item => item !== view)) await sample(page, other).waitFor({ state: 'hidden' });
      expectExampleContent(await heading.locator('xpath=ancestor::details[1]').innerText(), view);
      if (view === rule) await checkSample(page, view);
      await expectFit(page);
    }
  });
  console.log('JavaScript-disabled disclosure, direct sample anchors, one-page sample PDFs, charts, linked sources and 320px layout passed.');

  await withViewport(true, async page => {
    await page.goto(shared + '#fi-example', { waitUntil: 'domcontentloaded' });
    await viewButtons(page).waitFor();
    await expectFocus(page, 'fi-example');
    await page.goto(shared + '#' + report.id, { waitUntil: 'domcontentloaded' });
    await expectInteractiveView(page, report);
    await checkSample(page, report);
    await page.evaluate(() => { window.flowExampleNavigationFixture = 'ready'; });
    await viewButton(page, alert).tap();
    await expectInteractiveView(page, alert);
    await checkSample(page, alert);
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
    await checkSample(page, rule);
    await viewButton(page, report).press('Enter');
    await expectInteractiveView(page, report);
    await openExampleSources(page);
    const source = example(page).getByRole('link', { name: 'SEC guide to financial statements', exact: true });
    await source.waitFor();
    assert.equal(await source.getAttribute('href'), secSource);
    await source.focus();
    assert.ok(await source.evaluate(link => link === document.activeElement));
    const research = await downloadPdf(page, button(page, 'Download research (PDF)'), 'flow-nyc-halal-investing-research.pdf');
    for (const view of views) expectPdfExample(research, view);
    assert.match(research.text, /Annual fees at \$25,000/i);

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
    await checkSample(page, rule);
    await page.goBack();
    await expectInteractiveView(page, report);
  }, 1280);
  console.log('1280px desktop keyboard navigation, rule sample download and Back passed.');
} finally {
  await browser.close();
}
