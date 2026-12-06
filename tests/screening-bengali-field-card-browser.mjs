/** Open, save and print Bengali cards or set FLOW_CARD_LANGUAGE=ar for Arabic. */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { arabicBoroughNames, screeningArabic } from '../src/features/pilot/screeningArabic.ts';
import { bengaliBoroughNames, screeningBengali } from '../src/features/pilot/screeningBengali.ts';
import { screeningFieldCardFor } from '../src/features/pilot/screeningFieldCards.ts';
import { screeningPilotPath } from '../src/features/pilot/screeningPilotRoute.ts';
import { screeningLimit, screeningSource } from '../src/features/pilot/screeningTally.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const language = process.env.FLOW_CARD_LANGUAGE || 'bn';
assert.ok(['ar', 'bn'].includes(language), 'Use FLOW_CARD_LANGUAGE=ar or bn');
const rtl = language === 'ar';
const languageName = rtl ? 'Arabic' : 'Bengali';
const boroughNames = rtl ? arabicBoroughNames : bengaliBoroughNames;
const { question, options, example, card } = rtl ? screeningArabic : screeningBengali;
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});
const scratch = await mkdtemp(join(tmpdir(), 'flow-localized-card-'));
const saved = join(scratch, 'field-card.html');

try {
  const context = await browser.newContext({
    javaScriptEnabled: false, viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true,
    serviceWorkers: 'block', acceptDownloads: true,
  });
  try {
    await context.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      return url.protocol === 'file:' || (url.origin === origin && ['GET', 'HEAD'].includes(request.method()))
        ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    const requests = [];
    context.on('request', request => {
      if (/^https?:/i.test(request.url())) requests.push(request.url());
    });

    for (const borough of [undefined, ...boroughGeography.map(item => item.id)]) {
      const pilot = origin + screeningPilotPath(borough);
      const { path, filename } = screeningFieldCardFor(borough, language);
      await page.emulateMedia({ media: 'screen' });
      const pilotResponse = await page.goto(pilot, { waitUntil: 'domcontentloaded' });
      assert.equal(pilotResponse?.status(), 200);
      assert.doesNotMatch(await pilotResponse.text(), /\/@vite\/client/, 'Use a built preview for the native pilot');
      const links = page.getByRole('navigation', { name: languageName + ' field card', exact: true });
      const open = links.getByRole('link', { name: card.openLabel, exact: true });
      const save = links.getByRole('link', { name: card.saveLabel, exact: true });
      assert.equal(await open.getAttribute('href'), path);
      assert.equal(await open.getAttribute('hreflang'), language);
      assert.equal(await open.getAttribute('lang'), language);
      assert.equal(await open.getAttribute('download'), null);
      assert.equal(await save.getAttribute('href'), path);
      assert.equal(await save.getAttribute('download'), filename);
      if (rtl) {
        assert.equal(await links.getAttribute('dir'), 'rtl');
        assert.equal(await open.getAttribute('dir'), 'rtl');
        assert.equal(await save.getAttribute('dir'), 'rtl');
        assert.equal(await page.locator('body').evaluate(body => getComputedStyle(body).direction), 'ltr');
      }
      const boundingBox = await save.boundingBox();
      assert.ok(boundingBox && boundingBox.height >= 44 && boundingBox.y + boundingBox.height <= 844 &&
        boundingBox.x >= -1 && boundingBox.x + boundingBox.width <= 321, path);
      const [response] = await Promise.all([page.waitForResponse(origin + path), open.tap()]);
      assert.equal(response.status(), 200);
      assert.match(response.headers()['content-type'] ?? '', /^text\/html\b/);
      await page.getByRole('heading', { name: question, exact: true, level: 1 }).waitFor();
      const onlineBytes = await response.body();
      await page.goBack({ waitUntil: 'domcontentloaded' });
      const [download] = await Promise.all([page.waitForEvent('download'), save.tap()]);
      assert.equal(download.suggestedFilename(), filename);
      assert.equal(await download.failure(), null);
      await download.saveAs(saved);
      assert.deepEqual(await readFile(saved), onlineBytes);

      await context.setOffline(true);
      requests.length = 0;
      try {
        await page.goto(pathToFileURL(saved).href, { waitUntil: 'load' });
        assert.equal(await page.locator('html').getAttribute('lang'), language);
        await page.getByRole('heading', { name: question, exact: true, level: 1 }).waitFor();
        const body = page.locator('body');
        if (rtl) {
          assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
          assert.equal(await body.evaluate(node => getComputedStyle(node).direction), 'rtl');
        }
        if (borough) await body.getByText(card.location + ' · ' + boroughNames[borough], { exact: true }).waitFor();
        else assert.equal(await body.getByText(card.locationScope, { exact: true }).count(), 0);
        await body.getByText(card.instructions).waitFor();
        const optionList = body.locator('ul.options');
        for (const { label, detail } of options) {
          await optionList.getByText(label, { exact: true }).waitFor();
          await optionList.getByText(detail, { exact: true }).waitFor();
        }
        const disclosure = body.locator('details.flow-screening-offer');
        const summary = disclosure.locator('summary');
        assert.equal(await disclosure.getAttribute('open'), null);
        await summary.tap();
        for (const text of [example.context, example.free.text, example.monthly.text, example.alert, example.limit]) {
          await disclosure.getByText(text, { exact: true }).waitFor();
        }
        if (rtl) {
          await optionList.getByText(/٥\s+دولارات أمريكية شهريًا/).waitFor();
          await disclosure.getByText(/٢٠٪.*٢٤.*١٢٠|٢٠٪.*١٢٠.*٢٤/).waitFor();
          await disclosure.getByText(/١٥٪.*٢٠٪/).waitFor();
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 321));
        await summary.press('Enter');
        assert.equal(await disclosure.getAttribute('open'), null);
        assert.equal(await body.getByRole('heading', { name: card.tallyHeading }).count(), 0);
        const source = body.getByRole('link', { name: card.sourceTitle });
        assert.equal(await source.getAttribute('href'), screeningSource.url);
        assert.ok(await source.evaluate(link => [...link.getClientRects()].every(box => box.left >= -1 && box.right <= 321)));
        assert.equal(await page.locator('script, form, input, img, iframe, link[rel~="stylesheet"]').count(), 0);

        await page.emulateMedia({ media: 'print' });
        await body.getByRole('heading', { name: example.summary, exact: true }).waitFor();
        await body.getByText(example.monthly.text, { exact: true }).filter({ visible: true }).waitFor();
        const tally = body.getByRole('table', { name: card.tallyLabel, exact: true });
        await tally.waitFor();
        const marks = tally.locator('.marks i');
        assert.equal(await marks.count(), screeningLimit * options.length);
        assert.ok(await marks.evaluateAll(nodes => nodes.every(node => node.getBoundingClientRect().width > 0)));
        if (rtl) {
          assert.equal(await tally.evaluate(table => getComputedStyle(table).direction), 'rtl');
          assert.ok(await tally.locator('.marks').first().evaluate(row =>
            row.firstElementChild.getBoundingClientRect().left > row.lastElementChild.getBoundingClientRect().left));
        }
        const pdf = (await page.pdf({ format: 'Letter', preferCSSPageSize: true })).toString('latin1');
        assert.match(pdf, /\/MediaBox\s*\[\s*0\s+0\s+612\s+792\s*]/);
        assert.equal([...pdf.matchAll(/\/Type\s*\/Page\b/g)].length, 1, filename);
        assert.deepEqual(requests, []);
      } finally {
        await context.setOffline(false);
      }
    }
    console.log(`All six native ${languageName} cards downloaded at 320px, opened without scripts or network, and printed the example and blank tally on one Letter page each.`);
  } finally {
    await context.close();
  }
} finally {
  await browser.close();
  await rm(saved, { force: true });
  await rmdir(scratch);
}
