/** Verify the public NYC industry choice and its plan against a running Flow app. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { NYC_SECTORS } from '../src/features/nyc/sectors.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const pickerUrl = origin + '/#/markets/new-york';
const examples = [['All industries', 'Citywide starter checklist'], ...NYC_SECTORS.map(sector => [sector.title, sector.example])];
const ambiguity = ['Retail Trade', 'Finance and Insurance'];
const financeLabel = 'Finance and Insurance';
const imperfectInvestingAnswer = 'hello investing up';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

const link = (page, name) => page.getByRole('link', { name, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });

async function expectExample(page, label, example) {
  const tile = link(page, label);
  await tile.getByText(example, { exact: true }).waitFor();
  assert.equal(await tile.evaluate(element => document.getElementById(element.getAttribute('aria-describedby'))?.textContent), example);
}

async function reviewAnswer(page, activate, text) {
  await activate(button(page, 'Speak your answer'));
  await page.getByRole('textbox', { name: 'Review your spoken answer', exact: true }).fill(text);
  await activate(button(page, 'Use this answer'));
}

async function expectFinancePlan(page) {
  await page.waitForURL(origin + '/#/entry/new-york?industry=52');
  await page.getByRole('heading', { name: 'Your 90-day plan', exact: true }).waitFor();
  await page.getByText(/Finance and Insurance · Your download includes a 6-task checklist/).waitFor();
  assert.equal(await page.getByRole('checkbox').count(), 6);
}

async function exercise(width, height, mobile) {
  const context = await browser.newContext({
    viewport: { width, height }, isMobile: mobile, hasTouch: mobile, acceptDownloads: true,
    serviceWorkers: 'block', reducedMotion: 'reduce',
  });
  try {
    await context.route('**/*', route => {
      const request = route.request();
      return new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort();
    });
    await context.addInitScript(() => {
      Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true });
      Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined, configurable: true });
      if (navigator.mediaDevices) Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { value: undefined, configurable: true });
    });
    const page = await context.newPage();
    const activate = control => mobile ? control.tap() : control.press('Enter');
    await page.goto(origin + '/#/nyc', { waitUntil: 'domcontentloaded' });
    await activate(link(page, 'Open the New York market-entry plan'));
    await activate(link(page, 'Change industry'));
    await page.waitForURL(pickerUrl);
    await page.getByRole('heading', { name: 'Which industry?', exact: true }).waitFor();
    await page.getByText(/downloadable six-task, 90-day plan/).waitFor();

    const grid = page.locator('.fe-industry-choices');
    const choices = grid.getByRole('link');
    assert.equal(await choices.count(), examples.length);
    for (const [label, example] of examples) await expectExample(page, label, example);
    const layout = await grid.evaluate(element => {
      const tiles = [...element.querySelectorAll('a')].map(tile => tile.getBoundingClientRect());
      return {
        gridHeight: Math.round(element.getBoundingClientRect().height),
        shortestTile: Math.round(Math.min(...tiles.map(tile => tile.height))),
        fullTilesOnFirstScreen: tiles.filter(tile => tile.top >= 0 && tile.bottom <= innerHeight).length,
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    assert.ok(layout.shortestTile >= 44);
    assert.equal(layout.overflow, false);
    console.log(width + 'px industry picker', JSON.stringify(layout));

    const feedback = page.locator('.fe-status');
    for (const rejected of ['specialty greens', 'not investing', 'weather forecast tomorrow']) {
      await reviewAnswer(page, activate, rejected);
      await feedback.filter({ hasText: rejected }).waitFor();
      assert.match(await feedback.innerText(), /No listed industry matched/);
      assert.equal(await choices.count(), examples.length);
      assert.equal(await button(page, 'Show all choices').count(), 0);
      assert.equal(page.url(), pickerUrl);
    }
    await reviewAnswer(page, activate, 'finance or retail');
    await feedback.filter({ hasText: /tap the choice you meant/ }).waitFor();
    assert.equal(page.url(), pickerUrl);
    assert.equal(await choices.count(), 2);
    for (const label of ambiguity) await expectExample(page, label, examples.find(([name]) => name === label)[1]);

    if (mobile) await activate(link(page, 'Finance and Insurance'));
    else {
      assert.ok(await feedback.evaluate(element => element === document.activeElement));
      await page.keyboard.press('Tab');
      assert.ok(await button(page, 'Show all choices').evaluate(element => element === document.activeElement));
      await page.keyboard.press('Tab');
      assert.ok(await link(page, 'Retail Trade').evaluate(element => element === document.activeElement));
      await page.keyboard.press('Tab');
      assert.ok(await link(page, 'Finance and Insurance').evaluate(element => element === document.activeElement));
      await page.keyboard.press('Enter');
    }
    await expectFinancePlan(page);
    const [download] = await Promise.all([page.waitForEvent('download'), activate(button(page, 'Download plan'))]);
    assert.equal(download.suggestedFilename(), 'flow-new-york-52-plan.txt');
    const body = await readFile(await download.path(), 'utf8');
    assert.match(body, /New York City \/ Finance and Insurance/);
    assert.match(body, /0 of 6 tasks complete/);
    assert.deepEqual([...body.matchAll(/^DAY (\d+) ·/gm)].map(match => match[1]), ['30', '60', '90']);
    assert.match(body, /Interview owners who already pay for the financial workflow/);

    await activate(link(page, 'Change industry'));
    await page.waitForURL(pickerUrl);
    await reviewAnswer(page, activate, imperfectInvestingAnswer);
    await feedback.filter({ hasText: imperfectInvestingAnswer }).waitFor();
    assert.match(await feedback.innerText(), /tap the suggested choice to continue/i);
    assert.equal(page.url(), pickerUrl);
    assert.equal(await choices.count(), 1);
    await expectExample(page, financeLabel, examples.find(([name]) => name === financeLabel)[1]);
    await button(page, 'Show all choices').waitFor();
    await activate(link(page, financeLabel));
    await expectFinancePlan(page);
  } finally {
    await context.close();
  }
}

try {
  await exercise(Number(process.env.FLOW_MOBILE_WIDTH || 320), 844, true);
  await exercise(1440, 900, false);
  console.log('NYC tile examples, imperfect and rejected device answers, and selected plan download passed.');
} finally {
  await browser.close();
}
