/** Open, save and print each Bengali card from the JavaScript-free pilot. */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { bengaliBoroughNames, screeningBengali } from '../src/features/pilot/screeningBengali.ts';
import { screeningFieldCardFor } from '../src/features/pilot/screeningFieldCards.ts';
import { screeningPilotPath } from '../src/features/pilot/screeningPilotRoute.ts';
import { screeningLimit, screeningSource } from '../src/features/pilot/screeningTally.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});
const { question, options, example, card } = screeningBengali;
const scratch = await mkdtemp(join(tmpdir(), 'flow-bengali-card-'));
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
      const { path, filename } = screeningFieldCardFor(borough, 'bn');
      await page.emulateMedia({ media: 'screen' });
      const pilotResponse = await page.goto(pilot, { waitUntil: 'domcontentloaded' });
      assert.equal(pilotResponse?.status(), 200);
      assert.doesNotMatch(await pilotResponse.text(), /\/@vite\/client/, 'Use a built preview for the native pilot');
      const links = page.getByRole('navigation', { name: 'Bengali field card', exact: true });
      const open = links.getByRole('link', { name: card.openLabel, exact: true });
      const save = links.getByRole('link', { name: card.saveLabel, exact: true });
      assert.equal(await open.getAttribute('href'), path);
      assert.equal(await open.getAttribute('hreflang'), 'bn');
      assert.equal(await open.getAttribute('download'), null);
      assert.equal(await save.getAttribute('href'), path);
      assert.equal(await save.getAttribute('download'), filename);
      const boundingBox = await save.boundingBox();
      assert.ok(boundingBox && boundingBox.height >= 44 && boundingBox.y + boundingBox.height <= 844);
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
        assert.equal(await page.locator('html').getAttribute('lang'), 'bn');
        await page.getByRole('heading', { name: question, exact: true, level: 1 }).waitFor();
        const body = page.locator('body');
        if (borough) await body.getByText(card.location + ' · ' + bengaliBoroughNames[borough], { exact: true }).waitFor();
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
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 321));
        await summary.press('Enter');
        assert.equal(await disclosure.getAttribute('open'), null);
        assert.equal(await body.getByRole('heading', { name: card.tallyHeading }).count(), 0);
        assert.equal(await body.getByRole('link', { name: card.sourceTitle }).getAttribute('href'), screeningSource.url);
        assert.equal(await page.locator('script, form, input, img, iframe, link[rel~="stylesheet"]').count(), 0);

        await page.emulateMedia({ media: 'print' });
        await body.getByRole('heading', { name: example.summary, exact: true }).waitFor();
        await body.getByText(example.monthly.text, { exact: true }).filter({ visible: true }).waitFor();
        const tally = body.getByRole('table', { name: card.tallyLabel, exact: true });
        await tally.waitFor();
        const marks = tally.locator('.marks i');
        assert.equal(await marks.count(), screeningLimit * options.length);
        assert.ok(await marks.evaluateAll(nodes => nodes.every(node => node.getBoundingClientRect().width > 0)));
        const pdf = (await page.pdf({ format: 'Letter', preferCSSPageSize: true })).toString('latin1');
        assert.match(pdf, /\/MediaBox\s*\[\s*0\s+0\s+612\s+792\s*]/);
        assert.equal([...pdf.matchAll(/\/Type\s*\/Page\b/g)].length, 1, filename);
        assert.deepEqual(requests, []);
      } finally {
        await context.setOffline(false);
      }
    }
    console.log('All six native Bengali cards downloaded at 320px, opened without scripts or network, and printed the example and blank tally on one Letter page each.');
  } finally {
    await context.close();
  }
} finally {
  await browser.close();
  await rm(saved, { force: true });
  await rmdir(scratch);
}
