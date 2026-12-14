/** Speak industry and measure choices through the actual transcript review flow. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import ExcelJS from 'exceljs';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL('/nyc/industries/', process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').href;
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

try {
  const page = await browser.newPage({ viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  page.setDefaultTimeout(30_000);
  page.setDefaultNavigationTimeout(60_000);
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    // The browser supplies only a synthetic local transcript. No microphone or network recognizer is involved.
    window.SpeechRecognition = class {
      processLocally = false;
      static async available() { return 'available'; }
      start() {}
      abort() {}
      stop() {
        this.onresult({ results: [[{ transcript: window.flowIndustryTestPhrase }]] });
        this.onend();
      }
    };
  });
  await page.goto(base + '72', { waitUntil: 'commit' });
  const button = name => page.getByRole('button', { name, exact: true });
  const mic = button('Speak an industry or measure');
  const measures = page.getByRole('group', { name: 'Business activity measures' });
  const workbook = page.getByRole('link', { name: /^Download Excel · / });
  await mic.waitFor({ timeout: 90000 });

  async function speak(phrase, confirm = true) {
    const before = page.url();
    await page.evaluate(text => { window.flowIndustryTestPhrase = text; }, phrase);
    await mic.press('Enter');
    await button('Finish speaking').press('Enter');
    assert.equal(await page.getByRole('textbox', { name: 'Review your spoken answer' }).inputValue(), phrase);
    assert.equal(page.url(), before);
    await button(confirm ? 'Use this answer' : 'Cancel').press('Enter');
  }
  async function expectMeasure(address, label) {
    await page.waitForURL(base + address);
    const tile = measures.getByRole('button', { name: label, exact: true, pressed: true });
    await tile.waitFor();
    await page.waitForFunction(name => document.activeElement?.textContent === name, label);
  }

  await speak('change in jobs', false);
  assert.equal(page.url(), base + '72');
  assert.equal(await workbook.getAttribute('download'), 'flow-nyc-industry-72-payroll-employers.xlsx');
  for (const [phrase, query, label] of [
    ['show me the change in jobs', '?measure=jobsTrend', 'Change in jobs'],
    ['non-employers please', '?measure=nonemployers', 'Businesses without paid employees'],
    ['payroll employers', '', 'Payroll employers'],
    ['openings and closings', '?measure=openings', 'Openings and closings'],
  ]) {
    await speak(phrase);
    await expectMeasure('72' + query, label);
  }

  await speak('change in jobs for finance');
  await expectMeasure('52?measure=jobsTrend', 'Change in jobs');
  const [download] = await Promise.all([page.waitForEvent('download'), workbook.tap()]);
  assert.equal(download.suggestedFilename(), 'flow-nyc-industry-52-job-change.xlsx');
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile(await download.path());
  assert.equal(book.getWorksheet('Boroughs').getCell('A2').text, 'Change in jobs');
  assert.equal(book.getWorksheet('Boroughs').getCell('D12').result, 12887);
  await page.goBack();
  await page.waitForURL(base + '72?measure=openings');
  await page.goForward();
  await page.waitForURL(base + '52?measure=jobsTrend');
  await speak('grocery');
  await page.waitForURL(base + '44-45?measure=jobsTrend');
  assert.equal(await workbook.getAttribute('download'), 'flow-nyc-industry-44-45-job-change.xlsx');
  await speak('NAICS code fifty two');
  await page.waitForURL(base + '52?measure=jobsTrend');

  for (const ambiguous of ['finance or retail', 'payroll employers or nonemployers', 'not payroll employers', 'change in jobs for finance or retail']) {
    await speak(ambiguous);
    await page.getByRole('status').filter({ hasText: 'Say one industry or measure' }).waitFor();
    assert.equal(page.url(), base + '52?measure=jobsTrend');
  }
  const directory = base.replace(/\/$/, '');
  const choices = page.getByRole('navigation', { name: 'Choose an industry', exact: true });
  const finance = choices.getByRole('link', { name: 'Finance and Insurance', exact: true });
  await page.goto(directory, { waitUntil: 'domcontentloaded' });
  await mic.waitFor();
  assert.equal(await choices.getByRole('link').count(), 20);
  assert.equal(await page.locator('main a[download]').count(), 0);
  assert.equal(await measures.count(), 0);
  await speak('change in jobs', false);
  assert.equal(page.url(), directory);
  await speak('change in jobs');
  await page.waitForURL(directory + '?measure=jobsTrend');
  await page.getByRole('status').filter({ hasText: 'Choose an industry to see change in jobs.' }).waitFor();
  assert.equal(await finance.getAttribute('href'), '/nyc/industries/52?measure=jobsTrend');
  await finance.press('Enter');
  await page.waitForURL(base + '52?measure=jobsTrend');
  await measures.getByRole('button', { name: 'Change in jobs', exact: true, pressed: true }).waitFor();
  await page.waitForFunction(() => document.activeElement?.textContent === 'Finance and Insurance');
  await page.goBack();
  await page.waitForURL(directory + '?measure=jobsTrend');
  await mic.waitFor();
  await speak('openings and closings for retail');
  await expectMeasure('44-45?measure=openings', 'Openings and closings');
  assert.equal(await workbook.getAttribute('download'), 'flow-nyc-industry-44-45-openings-and-closings.xlsx');
  assert.deepEqual(pageErrors, []);
  console.log('320px directory and scoped transcript choices passed, including all four measures, compound requests, aliases, cancellation, history and focus.');
} finally {
  await browser.close();
}
