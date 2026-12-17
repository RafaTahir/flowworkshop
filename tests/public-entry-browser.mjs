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
const homeTitle = 'World market guide · Flow';
const guidePath = '/cities/new-york';
const starterPdf = filename.replace('.txt', '.pdf');
const downloadName = 'Download the unfilled citywide NYC checklist (PDF)';
const boroughChooserPath = '/nyc/investing/launch-plans';
const boroughs = [
  ['Bronx', 'bronx'], ['Brooklyn', 'brooklyn'], ['Manhattan', 'manhattan'], ['Queens', 'queens'], ['Staten Island', 'staten-island'],
];
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

function directDownload(page) {
  return page.getByRole('link', { name: downloadName, exact: true });
}

function investingPlanLink(page) {
  return page.getByRole('link', { name: 'Get a halal investing launch plan', exact: true });
}

async function openNewYorkPlanner(page) {
  await page.locator('#gl-cities > summary').click();
  await page.locator('#gl-cities a[data-city="new-york"]').click();
  await page.waitForURL(origin + guidePath);
  await page.getByRole('link', { name: 'New York planning overview', exact: true }).click();
  await page.waitForURL(origin + '/#/nyc');
}

async function captureDownload(page, action, expectedFilename = filename) {
  const [download] = await Promise.all([page.waitForEvent('download'), action()]);
  assert.equal(download.suggestedFilename(), expectedFilename);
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
  const pdf = await fetch(origin + '/nyc/' + starterPdf);
  assert.equal(pdf.status, 200);
  assert.match(pdf.headers.get('content-type'), /^application\/pdf\b/i);
  const unfilledPdf = Buffer.from(await pdf.arrayBuffer());
  assert.equal(unfilledPdf.subarray(0, 5).toString(), '%PDF-');
  assert.match(unfilled.toString(), /New York City \/ All industries[\s\S]*\n0 of 6 tasks complete\n/);
  assert.equal((unfilled.toString().match(/^\[ \]/gm) || []).length, 6);

  for (const width of [320, 1440]) {
    await withPage({ javaScriptEnabled: false, hasTouch: width === 320, viewport: { width, height: 780 } }, async page => {
      for (const route of ['/', planPath, financePlan]) {
        await page.goto(origin + '/?from=test' + route.slice(1), { waitUntil: 'domcontentloaded' });
        assert.equal(await page.title(), homeTitle);
        await page.getByRole('heading', { level: 1, name: 'Choose a city', exact: true }).waitFor();
        assert.equal(await page.getByRole('main').count(), 1);
        const directory = page.getByRole('navigation', { name: 'Browse cities' });
        assert.equal(await directory.getByRole('link').count(), 24);
        const city = directory.getByRole('link', { name: 'New York City', exact: true });
        assert.equal(await city.getAttribute('href'), guidePath);
        const bounds = await city.boundingBox();
        assert.ok(bounds && bounds.y >= 0 && bounds.height >= 44 && bounds.y + bounds.height <= 780);
        assert.equal(await page.locator('link[rel="canonical"]').count(), 0);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      await page.getByRole('link', { name: 'Skip to regional downloads' }).focus();
      await page.keyboard.press('Tab');
      const nyc = page.getByRole('link', { name: 'New York City', exact: true });
      assert.equal(await nyc.evaluate(link => link === document.activeElement), true);
      assert.ok(await nyc.evaluate(link => parseInt(getComputedStyle(link).outlineWidth) >= 2));
      await page.keyboard.press('Enter');
      await page.waitForURL(origin + guidePath);
      for (const path of ['/nyc/investing', '/nyc/industries', '/nyc/muslim-markets']) {
        assert.ok(await page.locator(`a[href="${path}"]`).count());
      }
      assert.deepEqual(await captureDownload(page, () => directDownload(page).press('Enter'), starterPdf), unfilledPdf);
      const industries = page.locator('details.city-hub-detail').filter({ has: page.locator('a[href="/nyc/industries"]') });
      await industries.locator('summary').press('Enter');
      await industries.getByRole('link', { name: 'Open the NYC industry research directory', exact: true }).click();
      await page.getByRole('heading', { name: 'New York City industry research', exact: true, level: 1 }).waitFor();
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://flowworkshop.vercel.app/nyc/industries');

      const activate = link => width === 320 ? link.tap() : link.press('Enter');
      for (const [name, borough] of boroughs) {
        await page.goto(origin + guidePath, { waitUntil: 'domcontentloaded' });
        await activate(investingPlanLink(page));
        await page.waitForURL(origin + boroughChooserPath);
        await page.getByRole('heading', { level: 1, name: 'Choose a borough for your investing launch', exact: true }).waitFor();
        await activate(page.getByRole('link', { name, exact: true }));
        await page.waitForURL(origin + boroughChooserPath + '/' + borough);
        await page.getByRole('heading', { level: 1, name: name + ' halal investing launch plan', exact: true }).waitFor();
        const planDownload = page.getByRole('link', { name: 'Download the unfilled ' + name + ' plan', exact: true });
        const boroughFilename = `flow-nyc-${borough}-halal-investing-plan.txt`;
        assert.equal(await planDownload.getAttribute('href'), boroughChooserPath + '/' + boroughFilename);
        const planBytes = await captureDownload(page, () => activate(planDownload), boroughFilename);
        const planText = planBytes.toString('utf8');
        assert.ok(planText.includes(name + ', New York City / Halal investing launch plan'));
        assert.match(planText, /^0 of 6 tasks complete$/m);
        assert.equal((planText.match(/^\[ \]/gm) || []).length, 6);
      }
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
      await page.locator('.flow-native-globe h1').waitFor();
      await page.locator('.flow-native-globe a[href="/cities/new-york"]').waitFor();
    } finally {
      releaseScripts();
    }
    await page.locator('#gl-cities > summary').waitFor();
    assert.equal(await page.locator('.flow-native-globe').count(), 0);
    assert.equal(await page.title(), homeTitle);
    await openNewYorkPlanner(page);
    const openPlan = page.getByRole('link', { name: 'Open the New York market-entry plan', exact: true });
    await openPlan.waitFor();
    assert.equal(await page.title(), 'New York planning overview · Flow');
    assert.deepEqual(await captureDownload(page, () => directDownload(page).click(), starterPdf), unfilledPdf);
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
    await openNewYorkPlanner(page);
    await page.getByRole('link', { name: /^Continue your plan/ }).waitFor();
    assert.deepEqual(await captureDownload(page, () => directDownload(page).click(), starterPdf), unfilledPdf);

    await page.goto(origin + financePlan, { waitUntil: 'domcontentloaded' });
    await page.getByText(/^Finance and Insurance · Your download includes/).waitFor();
    assert.equal(await page.title(), 'New York City action plan · Flow');
    await page.goto(origin + '/#/client', { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { level: 1, name: 'Private client workspace', exact: true }).waitFor();
    assert.equal(await directDownload(page).count(), 0);
    assert.equal(await page.locator('link[rel="canonical"]').count(), 0);
  });
  console.log(`Public home, all five no-script borough plan downloads by touch and keyboard, native starter parity and saved progress verified (${unfilled.length} starter bytes).`);
} finally {
  await browser.close();
}
