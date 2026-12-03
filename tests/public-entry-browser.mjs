/** Run against a built preview or the deployed public app. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const filename = 'flow-new-york-all-plan.txt';
const downloadPath = '/nyc/' + filename;
const planPath = '/#/entry/new-york';
const financePlan = planPath + '?industry=52&day=60';
const homeTitle = 'Flow — Market-entry plans';
const downloadName = 'Download the unfilled citywide NYC checklist';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

function directDownload(page) {
  return page.getByRole('link', { name: downloadName, exact: true });
}

async function captureDownload(page, action) {
  const [download] = await Promise.all([page.waitForEvent('download'), action()]);
  assert.equal(download.suggestedFilename(), filename);
  return readFile(await download.path());
}

async function withPage(options, exercise) {
  const context = await browser.newContext({ acceptDownloads: true, serviceWorkers: 'block', ...options });
  try {
    await context.route('**/*', route => {
      const request = route.request();
      return new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await exercise(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

try {
  const rootHead = await fetch(origin, { method: 'HEAD' });
  assert.equal(rootHead.status, 200);
  assert.match(rootHead.headers.get('content-type'), /^text\/html(?:;|$)/);
  assert.equal(await rootHead.text(), '');
  const get = await fetch(origin + downloadPath + '?from=test');
  const head = await fetch(origin + downloadPath + '?from=test', { method: 'HEAD' });
  for (const response of [get, head]) {
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^text\/plain(?:;|$)/);
  }
  assert.equal(await head.text(), '');
  const unfilled = Buffer.from(await get.arrayBuffer());
  assert.match(unfilled.toString(), /New York City \/ All industries[\s\S]*\n0 of 6 tasks complete\n/);
  assert.equal((unfilled.toString().match(/^\[ \]/gm) || []).length, 6);

  for (const width of [320, 1440]) {
    await withPage({ javaScriptEnabled: false, viewport: { width, height: 780 } }, async page => {
      for (const route of ['/', planPath, financePlan]) {
        await page.goto(origin + '/?from=test' + route.slice(1), { waitUntil: 'domcontentloaded' });
        assert.equal(await page.title(), homeTitle);
        await page.getByRole('heading', { level: 1, name: 'Enter New York with a plan.', exact: true }).waitFor();
        assert.equal(await page.getByRole('main').count(), 1);
        assert.match(await page.getByRole('main').innerText(), /citywide starting plan across all industries[\s\S]*no saved selections or progress/);
        for (const path of ['/nyc/investing', '/nyc/industries', '/nyc/muslim-markets']) {
          assert.equal(await page.getByRole('navigation').locator(`a[href="${path}"]`).count(), 1);
        }
        assert.equal(await page.locator('link[rel="canonical"]').count(), 0);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        const bounds = await directDownload(page).boundingBox();
        assert.ok(bounds && bounds.height >= 44 && bounds.y + bounds.height <= 780);
      }
      await page.keyboard.press('Tab');
      assert.equal(await directDownload(page).evaluate(link => link === document.activeElement), true);
      assert.ok(await directDownload(page).evaluate(link => parseInt(getComputedStyle(link).outlineWidth) >= 2));
      assert.deepEqual(await captureDownload(page, () => page.keyboard.press('Enter')), unfilled);
      await page.getByRole('link', { name: 'NYC industries', exact: true }).click();
      await page.getByRole('heading', { name: 'New York City industry research', exact: true, level: 1 }).waitFor();
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://flowworkshop.vercel.app/nyc/industries');
    });
  }

  await withPage({ viewport: { width: 390, height: 844 } }, async page => {
    const { promise: bundledScripts, resolve: releaseScripts } = Promise.withResolvers();
    await page.route('**/assets/*.js', async route => {
      await bundledScripts;
      await route.continue();
    });
    try {
      await page.goto(origin, { waitUntil: 'commit' });
      await page.locator('.flow-public-entry h1').waitFor();
      await directDownload(page).waitFor();
    } finally {
      releaseScripts();
    }
    const openPlan = page.getByRole('link', { name: 'Open the New York market-entry plan', exact: true });
    await openPlan.waitFor();
    assert.equal(await page.locator('.flow-public-entry').count(), 0);
    assert.equal(await page.title(), homeTitle);
    assert.deepEqual(await captureDownload(page, () => directDownload(page).click()), unfilled);
    await openPlan.click();
    await page.waitForURL(origin + planPath);
    await page.getByRole('heading', { level: 1, name: 'New York City', exact: true }).waitFor();
    const planDownload = page.getByRole('button', { name: 'Download plan', exact: true });
    assert.deepEqual(await captureDownload(page, () => planDownload.click()), unfilled);
    await page.getByRole('checkbox', { name: 'Talk to potential customers', exact: true }).click();
    await page.getByText('1 of 6 tasks complete', { exact: true }).waitFor();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByText('1 of 6 tasks complete', { exact: true }).waitFor();
    const worked = await captureDownload(page, () => planDownload.click());
    assert.match(worked.toString(), /^\[x\] Talk to potential customers$/m);
    await page.getByRole('link', { name: '‹ Home', exact: true }).click();
    await page.getByRole('link', { name: /^Continue your plan/ }).waitFor();
    assert.deepEqual(await captureDownload(page, () => directDownload(page).click()), unfilled);

    await page.goto(origin + financePlan, { waitUntil: 'domcontentloaded' });
    await page.getByText(/^Finance and Insurance · Your download includes/).waitFor();
    assert.equal(await page.title(), 'New York City action plan · Flow');
    await page.goto(origin + '/#/client', { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { level: 1, name: 'Private client workspace', exact: true }).waitFor();
    assert.equal(await directDownload(page).count(), 0);
    assert.equal(await page.locator('link[rel="canonical"]').count(), 0);
  });
  console.log(`Public home, no-script hashes, keyboard downloads, default parity and saved progress verified (${unfilled.length} bytes).`);
} finally {
  await browser.close();
}
