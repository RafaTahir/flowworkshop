import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { unzipSync } from 'fflate';
import ExcelJS from 'exceljs';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { dividendFile, dividendSummary } from '../src/features/nyc/dividendReturns.ts';
import { localInvestingFindings } from '../src/features/entry/investingResearchData.ts';
import { investingGuideFile } from '../src/features/entry/investingFiles.ts';
import { investingKitFile } from '../src/features/entry/investingBenchmarks.ts';
import { checkKitIndex } from './investing-kit-browser.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const guide = new URL('/nyc/investing', process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').href;
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const link = (page, name) => page.getByRole('link', { name, exact: true });
const areaGroup = page => page.getByRole('group', { name: /Choose an area for the findings/ });

async function checkArea(page, id) {
  const borough = boroughGeography.find(entry => entry.id === id);
  const name = borough?.name;
  const selected = button(areaGroup(page), name ?? 'All NYC');
  await selected.waitFor();
  assert.equal(await selected.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('.fi-area-trigger strong').innerText(), name ?? 'All NYC');
  const findings = page.locator('#fi-area-findings');
  const dividends = page.locator('.fi-dividends');
  assert.ok((await dividends.locator('summary').textContent()).includes(dividendSummary(borough?.id)));
  assert.equal(await dividends.locator('a[download$="-dividends.pdf"]').getAttribute('href'), dividendFile(borough?.id).url);
  assert.deepEqual(await dividends.locator('tr.fi-selected-area th').allTextContents(), name ? [name] : []);
  assert.deepEqual(await findings.getByRole('heading').allTextContents(), localInvestingFindings(borough?.id).map(item => item.title));
  const suffix = borough ? '/' + id : '';
  assert.equal(await link(page, 'Run a customer test').getAttribute('href'), '/nyc/investing/pilot' + suffix);
  assert.equal(await page.locator('.fi-paid-link').getAttribute('href'), '/nyc/investing/paid-pilots' + suffix);
  assert.equal(await page.locator('.fi-kit-link').getAttribute('aria-label'), 'Download ' + (name ?? 'NYC') + ' research kit (ZIP)');
  assert.equal(await page.locator('.fi-downloads .fi-export button').getAttribute('aria-label'),
    'Download ' + (name ? name + ' ' : '') + 'research (PDF)');
  if (borough) {
    assert.equal(await link(page, name + ' brief (PDF)').getAttribute('download'), 'flow-nyc-investing-market-brief-' + id + '.pdf');
    assert.equal(await link(page, 'Open ' + name + ' plan').getAttribute('href'), '/nyc/investing/launch-plans/' + id);
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
}

function checkReport(bytes, queens) {
  const report = Buffer.from(bytes).toString('latin1');
  const uri = url => report.includes('/URI (' + url + ')');
  const path = 'https://flowworkshop.vercel.app/nyc/investing/';
  assert.ok(report.includes(queens ? 'Queens findings' : 'NYC demand'));
  for (const next of ['pilot', 'paid-pilots']) {
    assert.equal(uri(path + next + '/queens'), queens);
    assert.equal(uri(path + next), !queens);
  }
  assert.equal(uri(path + 'launch-plans/queens'), queens);
  assert.ok(localInvestingFindings('queens').every(row => uri(row.sources[0].url)));
  assert.equal(uri(localInvestingFindings('bronx')[0].sources[0].url), !queens);
}

async function downloadReport(page, queens) {
  const name = 'Download ' + (queens ? 'Queens ' : '') + 'research (PDF)';
  const [pdf] = await Promise.all([page.waitForEvent('download'), button(page, name).tap()]);
  assert.equal(pdf.suggestedFilename(), 'flow-nyc-' + (queens ? 'queens-' : '') + 'halal-investing-research-500-shares.pdf');
  checkReport(await readFile(await pdf.path()), queens);
}

async function say(page, value, group = areaGroup(page)) {
  await page.evaluate(text => { window.boroughTranscript = text; }, value);
  await button(group, 'Speak a borough').tap();
  await button(group, 'Finish speaking').tap();
  assert.equal(await group.getByRole('textbox', { name: 'Review your spoken answer' }).inputValue(), value);
  await button(group, 'Use this answer').tap();
}

try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', acceptDownloads: true,
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 30000));
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      processLocally = true;
      static async available() { return 'available'; }
      start() {}
      abort() {}
      stop() {
        this.onresult({ results: [[{ transcript: window.boroughTranscript }]] });
        this.onend();
      }
    };
  });
  await page.goto(guide, { waitUntil: 'domcontentloaded' });
  const toggle = page.locator('.fi-area-trigger');
  const options = page.getByRole('group', { name: 'Choose an area for downloads, findings and tests' });
  await toggle.waitFor();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  assert.ok(await toggle.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight && el.offsetHeight >= 44));
  await toggle.tap();
  await button(options, 'All NYC').waitFor();
  assert.equal(await button(options, 'All NYC').getAttribute('aria-pressed'), 'true');
  await button(options, 'Queens').press('Escape');
  await toggle.and(page.locator(':focus')).waitFor();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await toggle.tap();
  await say(page, 'Queens or Brooklyn', options);
  await options.getByText(/selection is unchanged/).waitFor();
  assert.equal(page.url(), guide);
  await say(page, 'Queens', options);
  await page.waitForURL(guide + '?borough=queens');
  await toggle.and(page.locator(':focus')).waitFor();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await checkArea(page, 'queens');
  await page.goto(guide + '#fi-demand', { waitUntil: 'domcontentloaded' });
  const summary = page.locator('.fi-evidence-group').first().locator('summary');
  await summary.tap();
  await checkArea(page);
  for (const { name, id } of boroughGeography) {
    await button(areaGroup(page), name).tap();
    await page.waitForURL(guide + '?borough=' + id);
    await checkArea(page, id);
    if (id === 'bronx') {
      await page.goBack();
      await page.waitForURL(guide + '#fi-demand');
      await checkArea(page);
      await page.goForward();
      await checkArea(page, 'bronx');
    }
  }
  await page.reload();
  await checkArea(page, 'staten-island');
  await say(page, 'Queens or Brooklyn');
  await areaGroup(page).getByText(/selection is unchanged/).waitFor();
  await checkArea(page, 'staten-island');
  await say(page, 'the borough of Queens');
  await page.waitForURL(guide + '?borough=queens');
  await checkArea(page, 'queens');
  await button(page, 'Screening').press('Enter');
  await page.waitForURL(guide + '?filter=screening&borough=queens');
  await page.locator('#fi-costs').press('Enter');
  await button(page, '$25,000').press('Enter');
  const custom = guide + '?filter=screening&balance=25000&borough=queens';
  await page.waitForURL(custom);
  await checkArea(page, 'queens');
  await page.goto(custom + '#fi-demand');
  await page.reload();
  await checkArea(page, 'queens');
  const example = page.locator('.fi-purification');
  await example.locator('summary').tap();
  for (const transcript of ['ten or five hundred', 'five hundred shares']) {
    await page.evaluate(text => { window.boroughTranscript = text; }, transcript);
    await button(example, 'Say a share count').tap();
    await button(example, 'Finish speaking').tap();
    assert.equal(await example.getByRole('textbox', { name: 'Review your spoken answer' }).inputValue(), transcript);
    assert.equal(await button(example, '100').getAttribute('aria-pressed'), 'true');
    await button(example, 'Use this answer').tap();
  }
  assert.equal(await button(example, '500').getAttribute('aria-pressed'), 'true');
  await toggle.tap();
  assert.equal(await button(options, 'Queens').getAttribute('aria-pressed'), 'true');
  await button(options, 'Brooklyn').tap();
  await page.waitForURL(guide + '?filter=screening&balance=25000&borough=brooklyn');
  await checkArea(page, 'brooklyn');
  assert.equal(await button(example, '500').getAttribute('aria-pressed'), 'true');
  assert.ok(await page.locator('#fi-kit-summary').innerText().then(text => text.includes('$25,000') && text.includes('500 shares')));
  await page.goBack();
  await page.waitForURL(custom + '#fi-demand');
  await checkArea(page, 'queens');
  const [exampleFile] = await Promise.all([page.waitForEvent('download'), link(example, 'Edit shares (Excel)').tap()]);
  assert.equal(exampleFile.suggestedFilename(), 'flow-nyc-dividend-examples-500-shares.xlsx');
  await downloadReport(page, true);
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Download Queens research kit (ZIP)').tap()]);
  assert.equal(file.suggestedFilename(), 'flow-nyc-queens-investing-kit-screening-25000-500-shares.zip');
  const members = unzipSync(await readFile(await file.path()));
  assert.equal(Object.keys(members).length, 26);
  checkKitIndex(members, { borough: 'queens', custom: true, shares: 500 });
  checkReport(members['04 Competitors and launch checks.pdf'], true);
  assert.ok(Buffer.from(members['10 Screening comparison.pdf']).includes('/URI (https://flowworkshop.vercel.app/nyc/investing/pilot/queens)'));
  assert.ok(Buffer.from(members['Dividend examples/Dividend calculations.pdf']).includes('500 shares'));
  for (const bytes of [members['Dividend examples/Change share counts.xlsx'], await readFile(await exampleFile.path())]) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(Buffer.from(bytes));
    assert.equal(workbook.worksheets[0].getCell('C6').value, 500);
    assert.equal(workbook.worksheets[0].getCell('I7').result, 0.65);
  }
  assert.deepEqual(Object.keys(members).filter(name => name.startsWith('Launch plans/')).sort(),
    ['Launch plans/Queens.pdf', 'Launch plans/Queens.xlsx']);
  await say(page, 'All boroughs');
  await page.waitForURL(guide + '?filter=screening&balance=25000&borough=citywide');
  await checkArea(page);
  await downloadReport(page, false);
  await page.reload();
  await checkArea(page);
  assert.deepEqual(errors, []);
  await page.close();
  const native = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true });
  await native.goto(guide, { waitUntil: 'domcontentloaded' });
  const choices = native.locator('.flow-borough-downloads');
  await choices.locator('summary').tap();
  for (const { name, id } of boroughGeography) {
    for (const [title, file] of [['Guide PDF', investingGuideFile(id)], ['Kit ZIP', investingKitFile(id)]]) {
      const option = link(choices, title + ' for ' + name);
      assert.equal(await option.getAttribute('href'), file.url);
      assert.ok(await option.evaluate(el => el.offsetHeight >= 44 && el.getBoundingClientRect().right <= innerWidth));
      const [download] = await Promise.all([native.waitForEvent('download'), option.tap()]);
      assert.equal(download.suggestedFilename(), file.download);
      assert.equal(await download.failure(), null);
    }
  }
  assert.ok(await native.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  console.log('Five boroughs, all NYC, back/forward, voice review, reload, scoped research PDFs, $25,000 screening kit and pilot paths passed.');
} finally {
  await browser.close();
}
