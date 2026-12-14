/** Check a reader's place in a guide and the evidence included when printing it. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { cityMarketEvidence, marketTopics } from '../src/features/cities/evidence/index.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const phone = { viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' };
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL ? { channel: process.env.FLOW_BROWSER_CHANNEL } : {}),
});

async function checkLocalTime() {
  const context = await browser.newContext({ ...phone, timezoneId: 'UTC' });
  try {
    const page = await context.newPage();
    await page.clock.install({ time: new Date('2026-01-14T12:00:00Z') });
    await page.clock.pauseAt(new Date('2026-01-14T12:55:58Z'));
    await page.goto(origin + '/cities/mumbai', { waitUntil: 'commit' });
    const clock = page.locator('.city-hub-local-time');
    const instant = clock.locator('time');
    await instant.waitFor();
    assert.match(await instant.innerText(), /Wed, Jan 14.*6:25\s*PM/);
    assert.equal(await instant.getAttribute('datetime'), '2026-01-14T12:55:00.000Z');
    assert.equal(await clock.getAttribute('aria-live'), null);
    await page.clock.runFor(2_000);
    await page.waitForFunction(() => document.querySelector('.city-hub-local-time time')?.dateTime === '2026-01-14T12:56:00.000Z');
    assert.match(await instant.innerText(), /6:26\s*PM/);
    const links = page.getByRole('navigation', { name: 'In this city guide' }).getByRole('link');
    assert.ok(await links.evaluateAll(anchors => anchors.length > 0 && anchors.every(anchor => {
      const text = document.createRange();
      text.selectNodeContents(anchor);
      return text.getClientRects().length === 1 && anchor.getBoundingClientRect().height >= 44;
    })), '320px guide navigation keeps each full label on one line in a 44px touch target');
    await page.emulateMedia({ media: 'print' });
    assert.equal(await clock.isVisible(), false);
  } finally {
    await context.close();
  }
}

async function checkSharedTopic() {
  const context = await browser.newContext(phone);
  try {
    const page = await context.newPage();
    const guide = origin + '/cities/new-york';
    await page.goto(guide);
    await page.getByRole('button', { name: 'Play flyover' }).waitFor();
    await page.getByRole('link', { name: 'Local market', exact: true }).tap();
    const summary = page.locator('[data-topic="competitors"] > summary');
    await summary.tap();
    const shared = guide + '#city-market-competitors';
    await page.waitForURL(shared);
    const copiedAddress = page.url();

    // A recipient has a separate history entry and no saved source-link focus.
    const recipient = await context.newPage();
    await recipient.goto(copiedAddress);
    await recipient.waitForFunction(() => document.activeElement?.matches('[data-topic="competitors"][open] > summary'));
    await recipient.reload();
    await recipient.waitForFunction(() => document.activeElement?.matches('[data-topic="competitors"][open] > summary'));
    assert.equal(recipient.url(), shared);

    // Two distinct findings cite the same publisher URL. Back should restore the second one.
    await recipient.locator('[data-topic="demographics"] > summary').tap();
    const demographicAddress = guide + '#city-market-demographics';
    await recipient.waitForURL(demographicAddress);
    const demographicSources = recipient.locator('#city-market-demographics').getByRole('link');
    const source = recipient.locator('#city-market-demographics').getByRole('link', { name: /language spoken at home/i });
    const publisher = await source.getAttribute('href');
    assert.ok(publisher && new URL(publisher).origin !== origin);
    assert.equal(await demographicSources.first().getAttribute('href'), publisher);
    assert.notEqual(await demographicSources.first().innerText(), await source.innerText());
    await context.route(publisher, route => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><title>Publisher</title><h1>Publisher research page</h1>',
    }));
    await source.focus();
    await recipient.keyboard.press('Enter');
    await recipient.getByRole('heading', { name: 'Publisher research page' }).waitFor();
    await recipient.goBack();
    await recipient.waitForURL(demographicAddress);
    await recipient.waitForFunction(() =>
      document.activeElement?.closest('[data-topic="demographics"][open]') &&
      document.activeElement.textContent.toLowerCase().includes('language spoken at home'));
    assert.equal(await source.evaluate(link => link === document.activeElement), true);
    assert.equal(await recipient.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

    const business = guide + '#business-finance-costs';
    await recipient.goto(business);
    await recipient.waitForFunction(() => document.activeElement?.matches('input[aria-controls="business-finance-costs"]:checked'));
    const pricing = recipient.locator('#business-finance-costs a').first();
    const href = await pricing.getAttribute('href');
    await context.route(href, route => route.fulfill({
      contentType: 'text/html', body: '<!doctype html><title>Costs</title><h1>Pricing source</h1>',
    }));
    await pricing.tap();
    await recipient.getByRole('heading', { name: 'Pricing source' }).waitFor();
    await recipient.goBack();
    await recipient.waitForURL(business);
    await recipient.waitForFunction(() => document.activeElement?.closest('#business-finance-costs'));
    assert.equal(await pricing.evaluate(link => link === document.activeElement), true);
  } finally {
    await context.close();
  }
}

// Optional independent text check: point FLOW_PDF_PYTHON at a Python with pypdf installed.
function checkPdfText(pdf) {
  if (!process.env.FLOW_PDF_PYTHON) return;
  const script = [
    'from io import BytesIO',
    'from pypdf import PdfReader',
    'import sys',
    'reader = PdfReader(BytesIO(sys.stdin.buffer.read()))',
    "text = ' '.join(' '.join(p.extract_text() for p in reader.pages).split())",
    "sys.stdout.buffer.write(text.encode('utf-8'))",
  ].join('\n');
  const result = spawnSync(process.env.FLOW_PDF_PYTHON, ['-c', script], { input: pdf });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr.toString());
  const text = result.stdout.toString();
  for (const excerpt of ['food courts', '12 Marina View', 'tourist guide licence', 'dedicated dining area', '43.6 years']) {
    assert.ok(text.includes(excerpt), 'Printed PDF includes finding detail: ' + excerpt);
  }
}

async function checkPrint() {
  const context = await browser.newContext({ ...phone, javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(origin + '/cities/singapore');
    const topics = page.locator('.city-market-topic');
    const details = topics.locator('.city-market-findings > li > p:first-of-type');
    assert.equal(await topics.count(), 4);
    const market = cityMarketEvidence.singapore;
    const expected = marketTopics.flatMap(({ key }) => market[key].map(row => row.detail));
    assert.deepEqual(await details.allTextContents(), expected);
    const openTopics = () => topics.evaluateAll(nodes => nodes.filter(node => node.open).map(node => node.dataset.topic));
    const visibleFindings = () => details.evaluateAll(nodes => nodes.filter(node => node.checkVisibility()).length);
    for (const state of [[], ['competitors']]) {
      if (state.length) await page.locator('[data-topic="competitors"] > summary').tap();
      assert.deepEqual(await openTopics(), state);
      assert.equal(await visibleFindings(), state.length ? 2 : 0);
      await page.emulateMedia({ media: 'print' });
      assert.equal(await visibleFindings(), expected.length, 'Every published finding is visible to the print engine');
      const pdf = await page.pdf({ format: 'A4' });
      assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
      checkPdfText(pdf);
      await page.emulateMedia({ media: 'screen' });
      assert.deepEqual(await openTopics(), state, 'Printing preserves the original set of open disclosures');
      assert.equal(await visibleFindings(), state.length ? 2 : 0);
    }
  } finally {
    await context.close();
  }
}

try {
  await checkLocalTime();
  console.log('Passed Mumbai local-time zone, minute refresh and print visibility.');
  await checkPrint();
  console.log('Passed closed and partially open guide print checks.');
  await checkSharedTopic();
  console.log('Passed city topic sharing and publisher Back focus.');
} finally {
  await browser.close();
}
