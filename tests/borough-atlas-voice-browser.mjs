/** Use a synthetic, local-only recognizer to exercise the map and its actual notes at phone width. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL('/nyc/muslim-markets', process.env.FLOW_TEST_URL || 'http://127.0.0.1:5173').href;
const browser = await chromium.launch({ headless: true, ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }) });

try {
  const context = await browser.newContext({ viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      processLocally = false;
      static async available() { return 'available'; }
      start() { if (window.mapSpeechTestDenied) queueMicrotask(() => this.onerror({ error: 'not-allowed' })); }
      stop() { this.onresult({ results: [[{ transcript: window.mapSpeechTestPhrase }]] }); this.onend(); }
      abort() {}
    };
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const writeRequests = [];
  await page.route('**/*', route => {
    if (['GET', 'HEAD'].includes(route.request().method())) return route.continue();
    writeRequests.push(route.request().method());
    return route.abort();
  });
  await page.goto(base, { waitUntil: 'commit' });
  const button = name => page.getByRole('button', { name, exact: true });
  const mic = button('Speak a borough or map topic');
  const profile = page.getByRole('region', { name: 'Selected borough details' });
  const topics = page.getByRole('group', { name: 'Map layer' });
  await mic.waitFor({ timeout: 90_000 });

  async function speak(value, confirm = true) {
    const before = page.url();
    await page.evaluate(phrase => { window.mapSpeechTestPhrase = phrase; }, value);
    await mic.tap();
    await button('Finish speaking').tap();
    assert.equal(await page.getByRole('textbox', { name: 'Review your spoken answer' }).inputValue(), value);
    assert.equal(page.url(), before, 'The transcript must be confirmed before changing the map');
    await button(confirm ? 'Use this answer' : 'Cancel').tap();
  }
  async function expectQueens(layer, label) {
    await page.waitForURL(base + '?borough=queens' + (layer === 'finance' ? '' : '&layer=' + layer));
    await topics.getByRole('button', { name: label, pressed: true, exact: true }).waitFor();
    await profile.getByRole('heading', { name: 'Queens', exact: true }).waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent === 'Queens');
  }

  await speak('Queens');
  await expectQueens('finance', 'Islamic finance programs');
  for (const [phrase, layer, label] of [
    ['Show Muslim affiliation please', 'affiliation', 'Muslim affiliation'],
    ['household income', 'households', 'Household context'],
    ['cellular data in Queens', 'households', 'Household context'],
    ['financial counselling', 'counseling', 'Financial counseling'],
    ['school menus', 'schools', 'Halal school meals'],
    ['restaurant counts', 'restaurants', 'Restaurant establishments'],
    ['total population', 'population', 'Borough population'],
    ['Islamic finance workshops in Queens', 'finance', 'Islamic finance programs'],
  ]) {
    await speak(phrase);
    await expectQueens(layer, label);
  }
  const same = page.url();
  await speak('population', false);
  assert.equal(page.url(), same);
  await speak('Muslim population');
  await page.getByRole('status').filter({ hasText: 'Muslim affiliation or Borough population' }).waitFor();
  await page.waitForFunction(() => document.activeElement?.textContent === 'Speak a borough or map topic');
  assert.equal(page.url(), same);
  await speak('income for Queens or Brooklyn');
  await page.getByRole('status').filter({ hasText: 'Choose one borough' }).waitFor();
  assert.equal(page.url(), same);
  await speak('do not choose household income');
  await page.getByRole('status').filter({ hasText: 'Say a borough or one map topic' }).waitFor();
  assert.equal(page.url(), same);
  await speak('broadband in Kings County');
  await page.waitForURL(base + '?borough=brooklyn&layer=households');
  await speak('Queens');
  await expectQueens('households', 'Household context');
  await page.goBack();
  await page.waitForURL(base + '?borough=brooklyn&layer=households');
  await page.goForward();
  await page.reload();
  await profile.getByRole('heading', { name: 'Queens', exact: true }).waitFor();
  const shared = await context.newPage();
  await shared.goto(page.url(), { waitUntil: 'commit' });
  await shared.getByRole('region', { name: 'Selected borough details' }).getByRole('heading', { name: 'Queens', exact: true }).waitFor();
  await shared.getByRole('group', { name: 'Map layer' }).getByRole('button', { name: 'Household context', pressed: true }).waitFor();
  await shared.close();
  const notes = profile.getByRole('link', { name: 'Download Queens notes (PDF)', exact: true });
  const [file] = await Promise.all([page.waitForEvent('download'), notes.tap()]);
  assert.equal(file.suggestedFilename(), 'flow-nyc-queens-households.pdf');
  assert.equal(await file.failure(), null);
  const pdf = await readFile(await file.path());
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.ok(pdf.includes('/URI (https://flowworkshop.vercel.app/nyc/muslim-markets?borough=queens&layer=households)'));
  const url = new URL(await notes.getAttribute('href'), page.url());
  assert.equal(url.pathname, '/nyc/muslim-markets/field-notes/' + file.suggestedFilename());
  const companion = await page.request.get(url.href.replace(/\.pdf$/, '.txt'));
  assert.equal(companion.status(), 200);
  const text = (await companion.text()).replaceAll('\r\n', '\n');
  assert.match(text, /Queens County \(36081\)/);
  assert.match(text, /Household context[\s\S]+2025 ACS/);
  await profile.locator('summary').filter({ hasText: 'Read or copy text' }).tap();
  assert.equal(await profile.getByRole('textbox', { name: 'Queens notes text', exact: true }).inputValue(), text);

  await page.evaluate(() => { window.mapSpeechTestDenied = true; });
  await mic.tap();
  await page.getByText(/Microphone access was declined/).waitFor();
  await button('Close voice input').press('Enter');
  await topics.getByRole('button', { name: 'Borough population', exact: true }).tap();
  await button('Read Queens details').tap();
  await expectQueens('population', 'Borough population');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  assert.deepEqual(writeRequests, []);
  console.log('320px confirmed voice, seven map topics, borough preservation, ambiguity and cancel, note focus/download, sharing, history and denied-mic tile fallback passed.');
} finally {
  await browser.close();
}
