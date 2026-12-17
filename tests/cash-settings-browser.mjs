/** Exercise the cash-settings handoff and downloads. Use pdftotext or FLOW_PDF_PYTHON with pypdf. */
import assert from 'node:assert/strict';
import { pdfText } from './downloadedPdf.mjs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const guide = origin + '/nyc/investing?filter=mainstream';
const targetId = 'fi-cash-settings';
const destination = guide + '#' + targetId;
const filename = 'flow-uninvested-cash-checklist.pdf';
const path = '/nyc/investing/examples/' + filename;
const title = 'Where does uninvested cash go?';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

function panel(page) {
  return page.locator('details > summary').filter({ hasText: title }).locator('..');
}

function checklistLink(page) {
  return panel(page).getByRole('link', { name: 'Download the cash checklist (PDF)', exact: true });
}

async function withPage(width, javaScriptEnabled, exercise) {
  const mobile = width === 320;
  const context = await browser.newContext({
    viewport: { width, height: 844 }, isMobile: mobile, hasTouch: mobile, javaScriptEnabled,
    acceptDownloads: true, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.setDefaultTimeout(30_000);
    await exercise(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

function expectCashTerms(text) {
  const copy = text.replace(/\s+/g, ' ');
  assert.match(copy, /November 2, 2026/);
  assert.match(copy, /\$12,000 in settled, eligible cash/i);
  assert.match(copy, /Brokerage-held cash[ ·]*\$10,000/i);
  assert.match(copy, /Bank sweep[ ·]*\$2,000/i);
  assert.match(copy, /same base interest rate/i);
  assert.match(copy, /SIPC.{1,130}\$500,000 per customer in each separate capacity, including up to \$250,000 for cash/i);
  assert.match(copy, /SIPC excludes market losses/i);
  assert.match(copy, /FDIC.{1,100}pass-through requirements/i);
  assert.match(copy, /\$250,000 per depositor, per insured bank, per ownership category/i);
  assert.match(copy, /enrolled self-directed account.{1,160}Disable High-Yield Cash/i);
}

async function checkOpened(page, hydrated) {
  await page.waitForURL(destination);
  const target = page.locator('#' + targetId);
  await target.waitFor();
  await checklistLink(page).waitFor();
  assert.ok(await panel(page).evaluate(element => element.open));
  if (hydrated) await page.waitForFunction(id => document.activeElement?.id === id, targetId);
  await page.waitForFunction(id => {
    const element = document.getElementById(id);
    const box = element.getBoundingClientRect();
    return box.top >= -1 && box.bottom <= innerHeight + 1 &&
      element.contains(document.elementFromPoint(box.left + 8, box.top + box.height / 2));
  }, targetId);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const text = await panel(page).innerText();
  expectCashTerms(text);
  const urls = await panel(page).locator('a[href^="https://"]').evaluateAll(links => links.map(link => link.href));
  assert.ok(urls.includes('https://www.sipc.org/list-of-members'));
  assert.ok(urls.includes('https://banks.data.fdic.gov/bankfind-suite/bankfind'));
  assert.ok(urls.some(url => url.startsWith('https://robinhood.com/') && url.includes('high-yield-cash-program')));
  return urls;
}

async function download(page, trigger, expected, mobile) {
  const [file] = await Promise.all([
    page.waitForEvent('download'), mobile ? trigger.tap() : trigger.press('Enter'),
  ]);
  assert.equal(file.suggestedFilename(), expected);
  assert.equal(await file.failure(), null);
  return readFile(await file.path());
}

async function tabTo(page, target) {
  for (let i = 0; i < 9; i++) {
    if (await target.evaluate(node => node === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  assert.fail('Tab did not reach ' + await target.innerText());
}

function checkCashCopy(text, sources) {
  assert.ok(text.includes(title));
  expectCashTerms(text);
  // Long URLs wrap between lines in the printable document.
  const joined = text.replace(/\s+/g, '');
  for (const source of sources) assert.ok(joined.includes(source), 'Missing source in the downloaded checklist: ' + source);
}

let checklistBytes;
async function downloadChecklist(page, sources, mobile) {
  const trigger = checklistLink(page);
  assert.equal(await trigger.getAttribute('href'), path);
  assert.equal(await trigger.getAttribute('download'), filename);
  if (!mobile) await tabTo(page, trigger);
  const bytes = await download(page, trigger, filename, mobile);
  if (checklistBytes) assert.deepEqual(bytes, checklistBytes);
  else {
    const response = await page.request.get(origin + path, { maxRedirects: 0 });
    assert.equal(response.status(), 200);
    assert.match(response.headers()['content-type'], /^application\/pdf\b/i);
    assert.deepEqual(bytes, await response.body());
    checklistBytes = bytes;
    const alternate = await page.request.get(origin + path.replace(/\.pdf$/, '.txt'), { maxRedirects: 0 });
    assert.equal(alternate.status(), 200);
    assert.match(alternate.headers()['content-type'], /^text\/plain\b/i);
    checkCashCopy(await alternate.text(), sources);
  }
  checkCashCopy(pdfText(bytes), sources);
}

async function comparisonExports(page) {
  const cashGuideUrl = 'https://flowworkshop.vercel.app/nyc/investing#' + targetId;
  const trigger = page.getByRole('button', { name: 'Download comparison (PDF)', exact: true });
  for (const label of ['Mainstream membership', 'All products', 'Screening', 'Self-directed', 'Managed', 'Fund']) {
    const filter = page.getByRole('button', { name: label, exact: true });
    if (await filter.getAttribute('aria-pressed') !== 'true') await filter.tap();
    await page.getByRole('button', { name: label, exact: true, pressed: true }).waitFor();
    const text = pdfText(await download(page, trigger, 'flow-us-investing-comparison.pdf', true));
    assert.ok(text.includes(label + ' comparison'), text.slice(0, 120));
    assert.ok(text.replace(/[—–]/g, '-').includes('Compare US products - ' + label), label);
    assert.equal(text.replace(/\s+/g, '').includes(cashGuideUrl), ['Mainstream membership', 'All products'].includes(label), label);
    assert.ok(!text.includes(title), label + ' must keep the full checklist in its own file');
  }
}

async function interactive(page, mobile) {
  await page.goto(guide, { waitUntil: 'domcontentloaded' });
  const selected = page.getByRole('button', { name: 'Mainstream membership', pressed: true, exact: true });
  await selected.waitFor();
  const card = page.getByRole('list', { name: 'Product comparison', exact: true }).getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: 'Robinhood Gold', exact: true }) });
  const handoff = card.getByRole('link', { name: 'Check uninvested cash', exact: true });
  assert.equal(new URL(await handoff.getAttribute('href'), page.url()).href, destination);
  assert.equal(await panel(page).evaluate(el => el.open), false);
  if (mobile) await handoff.tap();
  else {
    await card.locator('details > summary').focus();
    await tabTo(page, handoff);
    await page.keyboard.press('Enter');
  }
  const sources = await checkOpened(page, true);
  await downloadChecklist(page, sources, mobile);
  await page.goBack();
  await page.waitForURL(guide);
  await selected.waitFor();
  await handoff.waitFor();
  await page.goForward();
  await checkOpened(page, true);
  if (mobile) {
    const full = await download(page, page.getByRole('button', { name: 'Download research (PDF)', exact: true }),
      'flow-nyc-halal-investing-research.pdf', true);
    checkCashCopy(pdfText(full), sources);
    await comparisonExports(page);
  }
}

try {
  await withPage(320, true, page => interactive(page, true));
  await withPage(1280, true, page => interactive(page, false));
  await withPage(320, false, async page => {
    const response = await page.goto(destination, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200);
    assert.doesNotMatch(await response.text(), /\/@vite\/client/, 'Use a compiled local preview for the native document');
    const sources = await checkOpened(page, false);
    await downloadChecklist(page, sources, true);
  });
  console.log('320px touch, 1280px keyboard, native direct fragment, filter history, cash sources and downloaded bytes passed.');
} finally {
  await browser.close();
}
