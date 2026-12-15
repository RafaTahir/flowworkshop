// Run against a local preview. Neither path opens a real microphone.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import ExcelJS from 'exceljs';
import { cityReportSections } from '../src/features/cities/cityReportSections.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
const url = new URL('/cities/sydney', process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').href;
const all = cityReportSections.map(section => section.label);

async function report(mobile) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 320, height: 844 } : { width: 1280, height: 900 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', acceptDownloads: true,
  });
  context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 30_000));
  const page = await context.newPage();
  const downloads = [], errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('download', file => downloads.push(file.suggestedFilename()));
  await page.addInitScript(phone => {
    // Force keyboard dictation on the phone, without relying on installed speech packs.
    Object.defineProperty(window, 'MediaRecorder', { value: undefined });
    Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined });
    window.reportSpeech = { aborted: 0, phrase: 'demand and spending' };
    window.SpeechRecognition = phone ? undefined : class {
      processLocally = false;
      static async available(options) { return options.processLocally ? 'available' : 'unavailable'; }
      start() {
        if (!this.processLocally) throw new Error('Speech must be local');
        // Retain the callbacks to simulate an already queued result even after abort().
        const { onresult, onend } = this;
        window.reportSpeech.deliver = text => {
          onresult({ results: [[{ transcript: text }]] });
          onend();
        };
      }
      stop() { window.reportSpeech.deliver(window.reportSpeech.phrase); }
      abort() { window.reportSpeech.aborted++; }
    };
  }, mobile);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const dialog = page.getByRole('dialog', { name: 'Customize PDF or Excel' });
  const tiles = dialog.getByRole('group', { name: 'Report sections' });
  const button = name => dialog.getByRole('button', { name, exact: true });
  const mic = button('Say sections');
  const review = dialog.getByRole('textbox', { name: 'Review your spoken answer' });
  const pdf = button('Download PDF'), excel = button('Download Excel'), pair = button('Download both (ZIP)');
  const retry = dialog.getByRole('link', { name: /Save selected .* again/ });
  const activate = locator => mobile ? locator.tap() : locator.click();

  async function expectSelection(expected, pending = false) {
    const pressed = tiles.getByRole('button', { pressed: true });
    assert.deepEqual((await pressed.allTextContents()).map(value => value.trim()), expected);
    for (const control of [pdf, excel, pair]) assert.equal(await control.isDisabled(), pending || !expected.length);
    if (pending) assert.ok(!await retry.isVisible(), 'Pending speech must hide the old file');
    assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1 &&
      el.getBoundingClientRect().width <= innerWidth + 1), 'Report controls overflow the viewport');
  }
  async function save(control, filename) {
    const [file] = await Promise.all([page.waitForEvent('download'), activate(control)]);
    assert.equal(file.suggestedFilename(), filename);
    assert.equal(await file.failure(), null);
    return readFile(await file.path());
  }
  async function expectExcel(names) {
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await save(excel, 'flow-sydney-' + names.join('-').toLowerCase() + '.xlsx'));
    const sheets = names.flatMap(name => name === 'Spending' ? ['Spending', 'Household budget'] : [name]);
    assert.deepEqual(book.worksheets.map(sheet => sheet.name), [...sheets, 'Sources']);
  }

  if (mobile) {
    await page.getByRole('button', { name: 'Export spending', exact: true }).tap();
    await expectExcel(['Spending']);
    await retry.waitFor();
    await mic.tap();
    await review.fill('demand and spending');
    const confirm = button('Use Demand, Spending');
    await confirm.waitFor();
    assert.ok(await confirm.evaluate(el => {
      const bounds = el.getBoundingClientRect();
      const panel = el.closest('dialog').getBoundingClientRect();
      return bounds.top >= panel.top && bounds.bottom <= panel.bottom;
    }), 'The voice confirmation must be visible without scrolling');
    await expectSelection(['Spending'], true);
    await button('Cancel').tap();
    await expectSelection(['Spending']);
    for (const invalid of ['demand and moonlight', 'do not select demand']) {
      await mic.tap();
      await review.fill(invalid);
      await button('Use this answer').tap();
      await dialog.getByText(/Selection unchanged/i).first().waitFor();
      await expectSelection(['Spending']);
    }
    await mic.tap();
    await review.fill('demand and spending');
    await button('Use Demand, Spending').tap();
    await expectSelection(['Demand', 'Spending']);
    assert.ok(!await retry.isVisible(), 'Changing sections must invalidate the earlier file');
    assert.equal(downloads.length, 1);
    await expectExcel(['Demand', 'Spending']);
    for (const [preset, labels] of [
      ['Market brief', ['Demand', 'Spending', 'Competition']],
      ['Pilot kit', ['Competition', 'Opportunity']],
    ]) {
      await mic.tap();
      await review.fill(preset);
      await button('Use ' + labels.join(', ')).tap();
      await expectSelection(labels);
      assert.equal(await button(preset).getAttribute('aria-pressed'), 'true');
      assert.ok(!await retry.isVisible());
    }
    await mic.tap();
    await review.fill('all sections');
    await button('Use all sections').tap();
    await expectSelection(all);
    assert.equal(downloads.length, 2);
  } else {
    const opener = page.getByRole('button', { name: 'Customize PDF or Excel', exact: true });
    await opener.click();
    await mic.click();
    await button('Finish speaking').click();
    assert.equal(await review.inputValue(), 'demand and spending');
    await expectSelection(all, true);
    await button('Use Demand, Spending').click();
    await expectSelection(['Demand', 'Spending']);
    assert.deepEqual(downloads, []);
    const bytes = await save(pdf, 'flow-sydney-demand-spending.pdf');
    assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
    await retry.waitFor();
    await mic.click();
    await button('Finish speaking').waitFor();
    await expectSelection(['Demand', 'Spending'], true);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => window.reportSpeech.aborted === 1);
    assert.ok(await opener.evaluate(el => document.activeElement === el));
    await page.getByRole('button', { name: 'Export opportunity', exact: true }).click();
    await mic.waitFor();
    await page.evaluate(async () => {
      window.reportSpeech.deliver('all sections');
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    await expectSelection(['Opportunity']);
    assert.ok(!await review.isVisible());
    for (const [action, selected] of [['Demand', ['Demand', 'Opportunity']], ['Select all', all], ['Clear', []]]) {
      await mic.click();
      await button('Finish speaking').click();
      await review.waitFor();
      await button(action).click();
      await mic.waitFor();
      await expectSelection(selected);
    }
    assert.equal(downloads.length, 1, 'Speech, dismissal and tile changes cannot request a download');
  }
  assert.deepEqual(errors, []);
  await context.close();
}

try {
  await report(true);
  await report(false);
  console.log('City report voice passed at 320px and 1280px, including cancellation, late results and selected files.');
} finally {
  await browser.close();
}
