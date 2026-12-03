/** Verify the portable field card and the already-loaded offline interview with Chromium. */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { screeningLimit, screeningOptions, screeningSource } from '../src/features/pilot/screeningTally.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const pilot = origin + '/nyc/investing/pilot';
const cardUrl = pilot + '/field-card.html';
const cardFilename = 'flow-nyc-screening-field-card.html';
const question = 'Which stock screening option would you choose?';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

const button = (page, name) => page.getByRole('button', { name, exact: true });
const openCard = page => page.getByRole('link', { name: 'Open the field card', exact: true });
const saveCard = page => page.getByRole('link', { name: 'Save for offline use', exact: true });
const offlineDisclosure = page => page.locator('details > summary').filter({ hasText: /^Take the interview offline$/ });
const questionHeading = page => page.getByRole('heading', { name: question, exact: true });

async function withPilot(width, exercise) {
  const mobile = width === 320;
  const context = await browser.newContext({
    viewport: { width, height: 850 }, isMobile: mobile, hasTouch: mobile, acceptDownloads: true,
    serviceWorkers: 'block', reducedMotion: 'reduce',
  });
  try {
    await context.route('**/*', route => {
      const request = route.request();
      return new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(30_000);
    page.setDefaultNavigationTimeout(45_000);
    await page.goto(pilot, { waitUntil: 'domcontentloaded' });
    await button(page, 'Start an interview').waitFor();
    await page.getByText('0 of 10 answers', { exact: true }).waitFor();
    await offlineDisclosure(page).waitFor();
    await exercise(page, context, mobile ? control => control.tap() : control => control.press('Enter'));
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function savePublicCard(page, context, activate, file) {
  await activate(offlineDisclosure(page));
  const opener = openCard(page);
  assert.equal(new URL(await opener.getAttribute('href'), page.url()).href, cardUrl);
  assert.equal(await opener.getAttribute('download'), null);
  const [popup, response] = await Promise.all([
    page.waitForEvent('popup'),
    context.waitForEvent('response', res => res.url() === cardUrl && res.request().resourceType() === 'document'),
    activate(opener),
  ]);
  try {
    assert.equal(response.status(), 200);
    assert.match(response.headers()['content-type'] ?? '', /^text\/html\b/i);
    await popup.getByRole('heading', { name: question, exact: true, level: 1 }).waitFor();
    await popup.waitForURL(cardUrl);
    const bytes = await response.body();
    await page.waitForURL(pilot);
    await page.getByText('1 of 10 answers', { exact: true }).waitFor();
    const save = saveCard(page);
    assert.equal(new URL(await save.getAttribute('href'), page.url()).href, cardUrl);
    assert.equal(await save.getAttribute('download'), cardFilename);
    const [download] = await Promise.all([page.waitForEvent('download'), activate(save)]);
    assert.equal(download.suggestedFilename(), cardFilename);
    assert.equal(await download.failure(), null);
    await download.saveAs(file);
    assert.ok(bytes.equals(await readFile(file)), 'The native download must contain the same bytes as the public HTML');
    await page.getByText('1 of 10 answers', { exact: true }).waitFor();
  } finally {
    await popup.close();
  }
}

async function exerciseLoadedOffline(page, context, activate) {
  await context.setOffline(true);
  try {
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    await activate(button(page, 'Start an interview'));
    await questionHeading(page).waitFor();
    assert.equal(await openCard(page).count(), 0);
    assert.equal(await saveCard(page).count(), 0);
    assert.equal(await page.getByText('Take the interview offline', { exact: true }).count(), 0);
    await activate(button(page, 'Free stock status'));
    await activate(button(page, 'Count this answer'));
    await page.getByRole('heading', { name: 'Answer counted', exact: true }).waitFor();
    await activate(button(page, 'Return to tally'));
    await page.getByText('1 of 10 answers', { exact: true }).waitFor();
    const [download] = await Promise.all([page.waitForEvent('download'), activate(button(page, 'Download tally'))]);
    assert.equal(download.suggestedFilename(), 'flow-nyc-screening-test.txt');
    const notes = await readFile(await download.path(), 'utf8');
    assert.match(notes, /Free stock status[^\n]*\b1\b/);
    await page.waitForURL(pilot);
  } finally {
    await context.setOffline(false);
  }
  assert.equal(await page.evaluate(() => navigator.onLine), true);
}

async function verifyPrintedOfflineCard(file) {
  const context = await browser.newContext({
    viewport: { width: 320, height: 850 }, isMobile: true, hasTouch: true,
    javaScriptEnabled: false, offline: true, serviceWorkers: 'block',
  });
  try {
    const requests = [];
    context.on('request', request => {
      if (/^(https?|wss?):/i.test(request.url())) requests.push(request.url());
    });
    const page = await context.newPage();
    await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
    assert.equal(new URL(page.url()).protocol, 'file:');
    await page.getByRole('heading', { name: question, exact: true, level: 1 }).waitFor();
    const text = await page.locator('body').innerText();
    for (const option of screeningOptions) await page.getByText(option.label, { exact: true }).filter({ visible: true }).waitFor();
    assert.match(text, /voluntar/i);
    assert.match(text, /skip/i);
    assert.match(text, /point to an option, say your answer/i);
    assert.match(text, /no purchase/i);
    assert.equal(await page.getByRole('heading', { name: /\?$/ }).count(), 1);
    assert.match(await page.locator('meta[name="description"]').getAttribute('content'), /one-question/i);
    assert.match(text, /\$5\s*(?:a month|monthly|\/month)/i);
    assert.equal(await page.getByRole('link', { name: 'Zoya’s published free and Pro features', exact: true }).getAttribute('href'), screeningSource.url);
    assert.equal(await page.locator('script, form, input, textarea, select, [contenteditable], iframe, object, embed, img, video, audio, link[rel~="stylesheet"]').count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 321), 'The offline card must fit a 320px phone');

    const tally = page.getByRole('heading', { name: 'Facilitator tally', exact: true });
    await tally.waitFor({ state: 'hidden' });
    await page.emulateMedia({ media: 'print' });
    await tally.waitFor();
    await page.getByText(`Invite up to ${screeningLimit} volunteers in total.`, { exact: false }).waitFor();
    for (const option of screeningOptions) {
      const row = page.getByRole('row').filter({ has: page.getByRole('rowheader', { name: option.label, exact: true }) });
      const marks = row.getByRole('cell', { name: 'Blank tally', exact: true }).locator('.marks i');
      assert.equal(await marks.count(), screeningLimit);
      assert.ok(await marks.evaluateAll(nodes => nodes.every(node => !node.textContent.trim() && node.getBoundingClientRect().width > 0)));
    }
    const pdf = (await page.pdf({ format: 'Letter', preferCSSPageSize: true })).toString('latin1');
    assert.match(pdf, /^%PDF-/);
    assert.match(pdf, /\/MediaBox\s*\[\s*0\s+0\s+612\s+792\s*]/);
    // Chromium exposes each printed page as a /Page dictionary distinct from the /Pages tree.
    assert.equal([...pdf.matchAll(/\/Type\s*\/Page\b/g)].length, 1);
    assert.deepEqual(requests, [], 'Loading and printing the local file must make no network requests');
  } finally {
    await context.close();
  }
}

let scratch;
try {
  scratch = await mkdtemp(join(tmpdir(), 'flow-field-card-'));
  const file = join(scratch, cardFilename);
  await withPilot(1440, async (page, context, activate) => {
    await exerciseLoadedOffline(page, context, activate);
    await savePublicCard(page, context, activate, file);
  });
  await verifyPrintedOfflineCard(file);
  console.log('The actual downloaded field card matches public bytes, opens without scripts or network at 320px, and prints on one Letter page.');
  await withPilot(320, exerciseLoadedOffline);
  console.log('Desktop and 320px in-app interviews counted and downloaded offline, with facilitator links hidden during the interview.');
} finally {
  await browser.close();
  if (scratch) {
    await rm(join(scratch, cardFilename), { force: true });
    await rmdir(scratch);
  }
}
