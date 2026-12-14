/** Run against Flow with Chromium and a fresh, synthetic browser session. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:5173').origin;
const guide = origin + '/nyc/investing?filter=screening';
const pilot = origin + '/nyc/investing/pilot';
const choices = ['Free stock status', '$5 monthly plan', 'Neither option'];
const tallyKey = 'flow-nyc-screening-tally-v1';
const testId = 'SYNTHETIC-PARTICIPANT-PD4802';
const sampleSummary = 'See what each option includes';
const currentMethod = 'The optional example was available for every counted answer.';
const legacyMethod = 'All counted answers came from the earlier version, before the optional example was available.';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

function button(page, name) {
  return page.getByRole('button', { name, exact: true });
}

async function withPage(options, storageBlocked, exercise) {
  const context = await browser.newContext({ ...options, acceptDownloads: true, serviceWorkers: 'block' });
  const writes = [];
  try {
    await context.route('**/*', route => {
      const method = route.request().method();
      if (method !== 'GET' && method !== 'HEAD') {
        writes.push(method);
        return route.abort();
      }
      return new URL(route.request().url()).origin === origin ? route.continue() : route.abort();
    });
    await context.addInitScript(blocked => {
      // Exercise the device-dictation editor without invoking a real microphone or speech service.
      Object.defineProperty(window, 'SpeechRecognition', { value: undefined });
      Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined });
      Object.defineProperty(navigator, 'mediaDevices', { value: undefined });
      if (blocked) Object.defineProperty(window, 'sessionStorage', {
        get() { throw new DOMException('Synthetic storage denial', 'SecurityError'); },
      });
    }, storageBlocked);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 30_000);
    page.setDefaultNavigationTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 45_000);
    await exercise(page, context);
    assert.deepEqual(writes, [], 'The customer test must not make write requests');
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function expectTally(page, counts) {
  await page.waitForURL(pilot);
  const total = counts.reduce((sum, count) => sum + count, 0);
  await page.getByRole('heading', { name: total === 10 ? 'Screening test results' : 'Test a $5 screening subscription', exact: true }).waitFor();
  await page.getByText(`${total} of 10 answers`, { exact: true }).waitFor();
  const next = page.getByRole('link', { name: 'Compare paid pilots', exact: true });
  assert.equal(await next.count(), 1);
  assert.equal(await page.locator('.fs-next-test').getByRole('link', { name: 'Compare paid pilots' }).count(), total === 10 ? 1 : 0);
  assert.equal(await page.getByRole('heading', { name: 'Would free alerts change the answer?' }).count(), total === 10 ? 1 : 0);
  assert.equal(await page.locator('.fs-next-test a[href="https://halal.sh/"]').count(), total === 10 ? 1 : 0);
  if (total < 10) {
    assert.ok(await page.getByText(/hypothetical.*collects no payments/).isVisible());
    assert.equal(await button(page, 'Start an interview').getAttribute('aria-describedby'), 'fs-scope');
  }
  for (const [index, label] of choices.entries()) {
    const term = page.locator('dt').and(page.getByText(label, { exact: true }));
    assert.equal(await term.locator('xpath=following-sibling::dd[1]').innerText(), String(counts[index]));
    assert.equal(await term.locator('..').locator('.fs-answer-marks .counted').count(), counts[index]);
  }
}

async function expectHiddenTally(page) {
  assert.equal(await page.getByText(/^\d+ of 10 answers$/).count(), 0, 'The volunteer view must not show accumulated results');
  assert.equal(await button(page, 'Undo last answer').count(), 0);
  assert.equal(await page.getByText(/^The proposed \$5 monthly plan received/).count(), 0);
  assert.equal(await page.getByRole('heading', { name: 'Next paid test' }).count(), 0);
  assert.equal(await page.locator('.fs-answer-marks').count(), 0);
  assert.equal(await button(page, 'Download tally').count(), 0);
  assert.equal(await page.getByText('Recruit at New York Fintech Week', { exact: true }).count(), 0);
}

async function expectQuestion(page) {
  await page.waitForURL(pilot);
  await page.getByRole('heading', { name: 'Which stock screening option would you choose?', exact: true }).waitFor();
  await expectHiddenTally(page);
  assert.equal(await button(page, 'Count this answer').isDisabled(), true);
  assert.equal(await page.getByRole('group', { name: 'Stock screening options', exact: true })
    .getByRole('button', { pressed: true }).count(), 0, 'A fresh interview must have no recorded or preselected answer');
}

async function expectHandback(page, title, checkFocus = true) {
  await page.getByRole('heading', { name: title, exact: true }).waitFor();
  await expectHiddenTally(page);
  if (checkFocus) await page.waitForFunction(label => document.activeElement?.textContent.trim() === label, title);
}

async function inspectExample(page, activate, selected, countEnabled) {
  const details = page.locator('summary').filter({ hasText: sampleSummary }).locator('..');
  const summary = details.locator(':scope > summary');
  const options = page.getByRole('group', { name: 'Stock screening options' }).getByRole('button');
  const stored = () => page.evaluate(key => sessionStorage.getItem(key), tallyKey);
  const prior = await stored();
  const order = await options.allTextContents();
  const length = await page.evaluate(() => history.length);
  assert.equal(await details.getAttribute('open'), null);
  await activate(summary);
  assert.equal(await details.getAttribute('open'), '');
  const copy = (await details.innerText()).replace(/\s+/g, ' ');
  assert.match(copy, /fictional/i);
  assert.match(copy, /Example Company/i);
  const free = details.locator('dt').filter({ hasText: /^Free stock status$/ }).locator('xpath=following-sibling::dd[1]');
  assert.match(await free.innerText(), /Pending human review/i);
  const explanation = details.locator('dt').filter({ hasText: /^\$5 monthly plan$/ }).locator('xpath=following-sibling::dd[1]');
  assert.match(await explanation.innerText(), /sample report shows debt at 20% of assets/i);
  assert.match(copy, /sample alert.{0,110}15%\s*→\s*20%/i);
  assert.match(copy, /reviewer still needs to check/i);
  assert.equal(await details.locator('a,button,input,textarea,select,[contenteditable=true]').count(), 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await expectHiddenTally(page);
  assert.equal(page.url(), pilot);
  assert.equal(await page.evaluate(() => history.length), length);
  assert.equal(await stored(), prior, 'Inspecting the example must not record activity or preferences');
  await activate(summary);
  assert.equal(await details.getAttribute('open'), null);
  assert.deepEqual(await options.allTextContents(), order);
  const pressed = page.getByRole('group', { name: 'Stock screening options' }).getByRole('button', { pressed: true });
  assert.equal(await pressed.count(), selected ? 1 : 0);
  if (selected) assert.equal(await button(page, selected).getAttribute('aria-pressed'), 'true');
  assert.equal(await button(page, 'Count this answer').isEnabled(), countEnabled);
  assert.equal(await stored(), prior);
}

async function readDownload(page, activate) {
  const [download] = await Promise.all([page.waitForEvent('download'), activate(button(page, 'Download tally'))]);
  assert.equal(download.suggestedFilename(), 'flow-nyc-screening-test.txt');
  assert.equal(await download.failure(), null);
  const text = await readFile(await download.path(), 'utf8');
  assert.doesNotMatch(text, new RegExp(testId));
  return text;
}

function expectExportedExample(text) {
  assert.ok(text.includes(sampleSummary));
  assert.match(text, /fictional stock, Example Company/i);
  assert.match(text, /^Free stock status · Pending human review$/m);
  assert.match(text, /^\$5 monthly plan · The sample report shows debt at 20% of assets/m);
  assert.match(text, /^Sample alert.*15%\s*→\s*20%/m);
}

const desktop = { viewport: { width: 1440, height: 960 } };
const phoneWidth = Number(process.env.FLOW_MOBILE_WIDTH || 320);
const mobile = { viewport: { width: phoneWidth, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const keyboard = control => control.press('Enter');
const tap = control => control.tap();

try {
  await withPage(desktop, false, async (page, context) => {
    await page.goto(guide, { waitUntil: 'domcontentloaded' });
    const start = page.getByRole('link', { name: 'Run a customer test', exact: true });
    await keyboard(start);
    await expectTally(page, [0, 0, 0]);
    const recruiting = page.getByText('Recruit at New York Fintech Week', { exact: true });
    const hostSteps = page.getByRole('link', { name: 'New York Fintech Week host steps', exact: true });
    assert.equal(await hostSteps.isVisible(), false);
    await keyboard(recruiting);
    assert.equal(await hostSteps.getAttribute('href'), 'https://www.newyorkfintechweek.org/submit-event');
    assert.equal(await page.getByRole('link', { name: 'Priority listing terms', exact: true }).getAttribute('href'),
      'https://www.newyorkfintechweek.org/priority-listing-terms');
    await page.getByText(/Optional priority placement costs \$1,000 per event per calendar date/).waitFor();
    await page.goBack();
    await page.waitForURL(guide);
    await page.getByRole('button', { name: 'Screening', exact: true, pressed: true }).waitFor();
    await page.goForward();
    await expectTally(page, [0, 0, 0]);

    await keyboard(button(page, 'Start an interview'));
    await expectQuestion(page);
    await inspectExample(page, keyboard, null, false);
    await keyboard(button(page, 'Skip without answering'));
    await expectHandback(page, 'Interview skipped');
    await keyboard(button(page, 'Return to tally'));
    await expectTally(page, [0, 0, 0]);

    await keyboard(button(page, 'Start an interview'));
    await expectQuestion(page);
    await keyboard(button(page, choices[2]));
    await page.goBack();
    await page.waitForURL(guide);
    await page.goForward();
    await expectQuestion(page);
    await keyboard(button(page, choices[1]));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectQuestion(page);
    await keyboard(button(page, 'Skip without answering'));
    await expectHandback(page, 'Interview skipped');
    await keyboard(button(page, 'Return to tally'));
    await expectTally(page, [0, 0, 0]);

    await keyboard(button(page, 'Start an interview'));
    await expectQuestion(page);
    await page.waitForFunction(() => document.activeElement?.textContent.trim() === 'Which stock screening option would you choose?');
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('summary').filter({ hasText: sampleSummary }).evaluate(el => el === document.activeElement));
    await page.keyboard.press('Tab');
    assert.equal(await button(page, choices[0]).evaluate(el => el === document.activeElement), true);
    await page.keyboard.press('Space');
    await inspectExample(page, keyboard, choices[0], true);
    await keyboard(button(page, 'Count this answer'));
    await expectHandback(page, 'Answer counted');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectHandback(page, 'Return the device', false);
    await keyboard(button(page, 'Return to tally'));
    await expectTally(page, [1, 0, 0]);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectTally(page, [1, 0, 0]);

    await keyboard(button(page, 'Start an interview'));
    await expectQuestion(page);
    const speech = button(page, 'Speak my choice');
    const editor = page.getByRole('textbox', { name: 'Review your spoken answer', exact: true });
    await keyboard(speech);
    await editor.fill(testId);
    await keyboard(button(page, 'Cancel'));
    await speech.waitFor();
    assert.equal(await speech.evaluate(el => el === document.activeElement), true);
    await expectQuestion(page);
    await keyboard(speech);
    await editor.fill(testId);
    await keyboard(button(page, 'Use this answer'));
    await page.getByText(/^Choose one tile or say/).waitFor();
    await expectQuestion(page);
    await keyboard(speech);
    await editor.fill('five dollar monthly plan');
    await keyboard(button(page, 'Use this answer'));
    await keyboard(button(page, 'Count this answer'));
    await expectHandback(page, 'Answer counted');
    await keyboard(button(page, 'Next interview'));
    await expectQuestion(page);
    await keyboard(button(page, choices[2]));
    await keyboard(button(page, 'Count this answer'));
    await expectHandback(page, 'Answer counted');
    await keyboard(button(page, 'Return to tally'));
    await expectTally(page, [1, 1, 1]);

    await keyboard(button(page, 'Undo last answer'));
    await expectTally(page, [1, 1, 0]);
    const downloaded = await readDownload(page, keyboard);
    assert.match(downloaded, /Free stock status[^\n]*\b1\b/i);
    assert.match(downloaded, /\$5 monthly plan[^\n]*\b1\b/i);
    assert.match(downloaded, /Neither option[^\n]*\b0\b/i);
    assert.match(downloaded, /No payment was collected\. These are stated preferences/i);
    assert.ok(downloaded.includes(currentMethod));
    expectExportedExample(downloaded);
    assert.deepEqual(await page.evaluate(key => JSON.parse(sessionStorage.getItem(key)), tallyKey), {
      counts: { free: 1, monthly: 1, neither: 0 }, last: null, sampleCounts: { free: 1, monthly: 1, neither: 0 },
      languageCounts: { en: { free: 1, monthly: 1, neither: 0 } },
    });
    assert.equal(await page.evaluate(key => localStorage.getItem(key), tallyKey), null);
    assert.doesNotMatch(await page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)])), new RegExp(testId));

    const otherTab = await context.newPage();
    try {
      await otherTab.goto(pilot, { waitUntil: 'commit' });
      await expectTally(otherTab, [0, 0, 0]);
    } finally {
      await otherTab.close();
    }
  });
  console.log('Desktop keyboard and synthetic dictation, Back/Forward, consent, tab isolation, reload, undo and actual tally download passed.');

  await withPage(mobile, false, async page => {
    const speak = button(page, 'Speak my choice');
    const count = button(page, 'Count this answer');
    const review = page.getByRole('textbox', { name: 'Review your spoken answer' });
    await page.goto(pilot, { waitUntil: 'domcontentloaded' });
    await expectTally(page, [0, 0, 0]);
    await tap(button(page, 'Start an interview'));
    await expectQuestion(page);
    assert.ok(await page.evaluate(width => document.documentElement.scrollWidth <= width + 1, phoneWidth));
    await tap(button(page, choices[1]));
    await tap(speak);
    await review.fill('free stock status');
    assert.ok(await count.isDisabled());
    await inspectExample(page, tap, choices[1], false);
    assert.equal(await review.inputValue(), 'free stock status', 'Reading the example must preserve the unconfirmed transcript');
    await tap(button(page, 'Skip without answering'));
    await expectHandback(page, 'Interview skipped');
    await tap(button(page, 'Return to tally'));
    await expectTally(page, [0, 0, 0]);
    await tap(button(page, 'Start an interview'));
    await expectQuestion(page);
    await tap(button(page, choices[0]));
    await tap(speak);
    await review.fill('$5 monthly plan');
    assert.ok(await count.isDisabled(), 'An earlier tile must not be counted during spoken review');
    await tap(button(page, 'Cancel'));
    assert.equal(await button(page, choices[0]).getAttribute('aria-pressed'), 'true');
    assert.ok(await count.isEnabled());
    await tap(speak);
    await review.fill('$5 monthly plan');
    await tap(button(page, 'Use this answer'));
    assert.equal(await button(page, choices[1]).getAttribute('aria-pressed'), 'true');
    await tap(count);
    await expectHandback(page, 'Answer counted');
    await tap(button(page, 'Return to tally'));
    await expectTally(page, [0, 1, 0]);

    await tap(button(page, 'Start an interview'));
    await expectQuestion(page);
    await tap(button(page, choices[2]));
    await tap(speak);
    await review.fill('free stock status');
    await tap(button(page, choices[2]));
    await review.waitFor({ state: 'detached' });
    await tap(count);
    await expectHandback(page, 'Answer counted');
    await tap(button(page, 'Return to tally'));
    await expectTally(page, [0, 1, 1]);
    assert.match(await readDownload(page, tap), /Neither option[^\n]*\b1\b/i);
    await tap(button(page, 'Start a new tally'));
    await tap(button(page, 'Keep tally'));
    await expectTally(page, [0, 1, 1]);
    await tap(button(page, 'Start a new tally'));
    await tap(button(page, 'Clear this tally'));
    await expectTally(page, [0, 0, 0]);
    assert.equal(await page.evaluate(key => sessionStorage.getItem(key), tallyKey), null);

    await page.evaluate(key => sessionStorage.setItem(key, JSON.stringify({
      counts: { free: 4, monthly: 4, neither: 1 }, last: 'monthly',
    })), tallyKey);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectTally(page, [4, 4, 1]);
    const legacy = await readDownload(page, tap);
    assert.ok(legacy.includes(legacyMethod));
    assert.ok(!legacy.includes(currentMethod));
    assert.ok(!legacy.includes(sampleSummary));
    await tap(button(page, 'Start an interview'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectQuestion(page);
    const firstChoice = page.getByRole('group', { name: 'Stock screening options' }).getByRole('button').first();
    assert.equal(await firstChoice.getAttribute('aria-labelledby'), 'fs-monthly', 'A resumed interview must keep the alternating offer order');
    await inspectExample(page, tap, null, false);
    await tap(button(page, 'Neither option'));
    await tap(button(page, 'Count this answer'));
    await expectHandback(page, 'Answer counted');
    assert.equal(await button(page, 'Next interview').count(), 0);
    await tap(button(page, 'Return to tally'));
    await expectTally(page, [4, 4, 2]);
    const result = page.getByText(/^The proposed \$5 monthly plan received 4 of 10 answers in this group/);
    const complete = await readDownload(page, tap);
    expectExportedExample(complete);
    assert.match(complete, /optional example was available for 1 of 10 counted answers\. The remaining answers came from the earlier version\./i);
    const currentSection = complete.split('Optional example available\n')[1]?.split('Earlier version\n')[0];
    const earlierSection = complete.split('Earlier version\n')[1];
    assert.ok(currentSection && earlierSection, 'Mixed results need separate option counts by interview version');
    for (const [index, label] of choices.entries()) {
      assert.ok(currentSection.includes(label + ' · ' + [0, 0, 1][index]));
      assert.ok(earlierSection.includes(label + ' · ' + [4, 4, 1][index]));
    }
    assert.match(await result.innerText(), /tied for the most choices at 4 each/);
    assert.ok(complete.includes(await result.innerText()));
    assert.ok(complete.includes(await page.getByText(/^In a separate opt-in pilot/).innerText()));
    assert.ok(await page.evaluate(width => document.documentElement.scrollWidth <= width + 1, phoneWidth));
    await tap(button(page, 'Undo last answer'));
    await expectTally(page, [4, 4, 1]);
    assert.ok((await readDownload(page, tap)).includes(legacyMethod), 'Undo must restore the legacy-only interpretation');
    await page.getByText(/4 of 9 answers so far/).waitFor();
    assert.equal(await page.getByRole('heading', { name: 'Next paid test' }).count(), 0);
  });
  console.log(`Mobile (${phoneWidth}px) pending voice review, cancel, confirm, tile override, skip, completed tie, download and undo passed.`);

  await withPage(desktop, true, async page => {
    await page.goto(pilot, { waitUntil: 'domcontentloaded' });
    await expectTally(page, [0, 0, 0]);
    await page.getByText(/^This browser couldn’t save the latest tally/).waitFor();
    await keyboard(button(page, 'Start an interview'));
    await expectQuestion(page);
    await keyboard(button(page, choices[0]));
    await keyboard(button(page, 'Count this answer'));
    await expectHandback(page, 'Answer counted');
    await keyboard(button(page, 'Return to tally'));
    await expectTally(page, [1, 0, 0]);
    assert.match(await readDownload(page, keyboard), /Free stock status[^\n]*\b1\b/i);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectTally(page, [0, 0, 0]);
  });
  console.log('Blocked session storage still permits counting and download, with a fresh tally on reload.');
} finally {
  await browser.close();
}
