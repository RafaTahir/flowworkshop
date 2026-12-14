/** Verify handoff between independent browser contexts without touching the system clipboard. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
const sydney = origin + '/cities/sydney';
const newYork = origin + '/cities/new-york';
const title = 'Customize PDF or Excel';
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const errors = [];
const downloads = [];

async function openGuide(url, touch, rejectCopy = false) {
  const page = await browser.newPage({
    viewport: touch ? { width: 320, height: 844 } : { width: 1280, height: 900 },
    isMobile: touch, hasTouch: touch, acceptDownloads: true, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 30_000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('download', file => downloads.push(file.suggestedFilename()));
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.addInitScript(reject => {
    window.clipboardWrites = [];
    Object.defineProperty(navigator, 'clipboard', {
      value: { async writeText(value) {
        window.clipboardWrites.push(value);
        if (reject) throw new DOMException('Clipboard access denied', 'NotAllowedError');
      } },
    });
  }, rejectCopy);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const dialog = page.getByRole('dialog', { name: title, exact: true });
  const selected = dialog.getByRole('group', { name: 'Report sections' }).getByRole('button', { pressed: true });
  return { page, dialog, selected, opener: button(page, title), copy: button(dialog, 'Copy selection link') };
}

try {
  const sender = await openGuide(sydney + '?privateKey=demo', true);
  await sender.opener.tap();
  await button(sender.dialog, 'Clear').tap();
  assert.ok(await sender.copy.isDisabled());
  for (const name of ['90-day plan', 'Spending', 'Demand']) await button(sender.dialog, name).tap();
  await sender.copy.tap();
  const success = sender.dialog.getByText(/Link copied/);
  await success.waitFor();
  const writes = await sender.page.evaluate(() => window.clipboardWrites);
  assert.deepEqual(writes, [sydney + '#city-report-demand-spending-plan']);
  await button(sender.dialog, 'Demand').tap();
  await success.waitFor({ state: 'hidden' });
  await sender.page.close();

  const recipient = await openGuide(writes[0], false);
  await recipient.dialog.waitFor();
  await recipient.copy.waitFor();
  assert.deepEqual(await recipient.selected.allInnerTexts(), ['Demand', 'Spending', '90-day plan']);
  await button(recipient.dialog, 'Demand').press('Space');
  assert.deepEqual(await recipient.selected.allInnerTexts(), ['Spending', '90-day plan']);
  assert.deepEqual(downloads, [], 'A shared link must open a preview without downloading anything');
  const [pdf] = await Promise.all([
    recipient.page.waitForEvent('download'), button(recipient.dialog, 'Download PDF').press('Enter'),
  ]);
  assert.equal(await pdf.failure(), null);
  assert.equal(pdf.suggestedFilename(), 'flow-sydney-spending-90-day-plan.pdf');
  assert.equal((await readFile(await pdf.path())).subarray(0, 5).toString(), '%PDF-');
  await recipient.page.keyboard.press('Escape');
  await recipient.dialog.waitFor({ state: 'hidden' });
  await recipient.opener.and(recipient.page.locator(':focus')).waitFor();
  await recipient.page.waitForURL(sydney);
  await recipient.page.close();

  const blocked = await openGuide(newYork + '#city-report-demand-something', true, true);
  await blocked.opener.waitFor();
  assert.equal(await blocked.dialog.isVisible(), false);
  await blocked.opener.tap();
  await button(blocked.dialog, 'Market brief').tap();
  await blocked.copy.tap();
  const fallback = blocked.dialog.locator('.city-report-share a');
  await fallback.waitFor();
  const expected = newYork + '#city-report-demand-spending-competition';
  assert.deepEqual(await blocked.page.evaluate(() => window.clipboardWrites), [expected]);
  assert.equal(await fallback.evaluate(a => a.href), expected);
  assert.ok(await blocked.dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await button(blocked.dialog, 'Competition').tap();
  await fallback.waitFor({ state: 'hidden' });
  await blocked.page.close();
  assert.deepEqual(downloads, [pdf.suggestedFilename()]);
  assert.deepEqual(errors, []);
  console.log('City report sharing passed for mobile copy, keyboard edits, selected PDF, invalid links and clipboard denial.');
} finally { await browser.close(); }
