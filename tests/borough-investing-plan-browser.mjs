/** Verify the Queens atlas, investing checklist, and shared download against a built Flow app. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const atlasPath = '/nyc/muslim-markets?borough=queens';
const financePlan = '/#/entry/new-york?industry=52';
const launchPlans = '/nyc/investing/launch-plans/';
const queensPlan = launchPlans + 'queens';
const legacyQueensPlan = financePlan + '&borough=queens';
const queensPublicLink = 'https://flowworkshop.vercel.app' + queensPlan;
const queensHeading = 'Queens halal investing launch plan';
const filename = 'flow-nyc-queens-halal-investing-plan.txt';
const downloadPath = launchPlans + filename;
const firstTask = 'Test free screening against the $5 option';
const taskIds = ['customers', 'alternatives', 'requirements', 'pilot', 'results', 'decision'];
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

async function withGuest(width, exercise, { javaScriptEnabled = true } = {}) {
  const context = await browser.newContext({
    javaScriptEnabled, acceptDownloads: true, serviceWorkers: 'block', viewport: { width, height: 844 }, reducedMotion: 'reduce',
  });
  try {
    await context.route('**/*', route => {
      const request = route.request();
      return new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    page.setDefaultNavigationTimeout(45_000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await exercise(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function progress(page, count) {
  const tracker = page.getByRole('region', { name: 'Your 90-day plan', exact: true });
  await tracker.getByText(`${count} of 6 tasks complete`, { exact: true }).waitFor();
  const tally = tracker.getByRole('progressbar', { name: 'Action plan progress', exact: true });
  assert.equal(await tally.getAttribute('value'), String(count));
  assert.equal(await tally.getAttribute('max'), '6');
  assert.equal(await tracker.getByRole('checkbox', { checked: true }).count(), count);
  const tasks = await tracker.getByRole('checkbox').all();
  assert.deepEqual(await Promise.all(tasks.map(task => task.getAttribute('aria-labelledby'))), taskIds.map(id => 'task-' + id));
}

async function captureDownload(page, control) {
  const [file] = await Promise.all([page.waitForEvent('download'), control.click()]);
  assert.equal(file.suggestedFilename(), filename);
  assert.equal(await file.failure(), null);
  return readFile(await file.path());
}

function downloadPlan(page) {
  return captureDownload(page, page.getByRole('button', { name: 'Download plan', exact: true }));
}

function queensAtlasLink(page) {
  return page.getByRole('region', { name: 'Selected borough details', exact: true })
    .getByRole('link', { name: /Open the Queens investing plan/i });
}

async function expectQueensPlan(page, count) {
  await page.waitForURL(origin + queensPlan);
  await page.getByRole('heading', { level: 1, name: queensHeading, exact: true }).waitFor();
  await progress(page, count);
}

try {
  const [get, head] = await Promise.all([fetch(origin + downloadPath), fetch(origin + downloadPath, { method: 'HEAD' })]);
  for (const response of [get, head]) {
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^text\/plain(?:;|$)/);
  }
  assert.equal(await head.text(), '');
  const blank = Buffer.from(await get.arrayBuffer());
  const blankText = blank.toString();
  assert.match(blankText, /^Queens, New York City \/ Halal investing launch plan$/m);
  assert.match(blankText, /\n0 of 6 tasks complete\n/);
  const blankTasks = [...blankText.matchAll(/^\[ \] (.+)$/gm)].map(task => task[1]);
  assert.equal(blankTasks.length, 6);
  assert.equal(blankTasks[0], firstTask);
  assert.ok(blankText.includes('https://flowworkshop.vercel.app' + atlasPath));

  await withGuest(320, async page => {
    await page.goto(origin + queensPlan, { waitUntil: 'domcontentloaded' });
    const main = page.getByRole('main');
    await main.getByRole('heading', { level: 1, name: queensHeading, exact: true }).waitFor();
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), queensPublicLink);
    for (const title of blankTasks) await main.getByText(title, { exact: true }).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    const nativeDownload = main.getByRole('link', { name: 'Download the unfilled Queens plan', exact: true });
    assert.equal(await nativeDownload.getAttribute('href'), downloadPath);
    assert.equal(await nativeDownload.getAttribute('download'), filename);
    assert.deepEqual(await captureDownload(page, nativeDownload), blank);
  }, { javaScriptEnabled: false });

  let copiedPath;
  await withGuest(390, async page => {
    await page.goto(origin + atlasPath, { waitUntil: 'domcontentloaded' });
    const openQueens = queensAtlasLink(page);
    await openQueens.waitFor();
    assert.equal(new URL(await openQueens.getAttribute('href'), page.url()).href, origin + queensPlan);
    await openQueens.click();
    await expectQueensPlan(page, 0);
    assert.deepEqual(await downloadPlan(page), blank);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

    await page.getByRole('button', { name: 'Save plan', exact: true }).click();
    const task = page.getByRole('checkbox', { name: firstTask, exact: true });
    const nextTask = page.getByRole('button', { name: /^View next task · By day 30 Test free screening against the \$5 option$/ });
    await nextTask.press('Enter');
    assert.ok(await task.evaluate(control => control === document.activeElement));
    await task.press('Space');
    await progress(page, 1);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectQueensPlan(page, 1);
    assert.equal(await task.getAttribute('aria-checked'), 'true');
    await page.getByRole('button', { name: 'Saved', exact: true, pressed: true }).waitFor();
    const worked = (await downloadPlan(page)).toString();
    assert.match(worked, /\n1 of 6 tasks complete\n/);
    assert.ok(worked.includes('[x] ' + firstTask));
    assert.equal((worked.match(/^\[x\]/gm) ?? []).length, 1);

    // Observe the copy request inside this page without changing the computer's clipboard.
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async value => { document.documentElement.dataset.copiedPlan = value; } },
    }));
    await page.getByRole('button', { name: 'Copy public link', exact: true }).click();
    await page.getByText('Copied a link to the public plan. Checklist progress stays in this browser.', { exact: true }).waitFor();
    const copied = await page.locator('html').getAttribute('data-copied-plan');
    assert.equal(copied, queensPublicLink);
    const recipient = new URL(copied);
    copiedPath = recipient.pathname + recipient.search + recipient.hash;

    await page.getByRole('link', { name: 'Open the borough evidence', exact: true }).click();
    await page.waitForURL(origin + atlasPath);
    await queensAtlasLink(page).click();
    await expectQueensPlan(page, 1);

    const tracker = page.getByRole('region', { name: 'Your 90-day plan', exact: true });
    await tracker.getByRole('link', { name: 'Saved work', exact: true }).click();
    await page.getByRole('heading', { level: 1, name: 'Saved work', exact: true }).waitFor();
    const savedQueens = page.getByRole('link', { name: /Queens.*1 of 6 tasks complete/i });
    await savedQueens.click();
    await expectQueensPlan(page, 1);

    for (const [path, heading] of [
      [financePlan, 'New York City'],
      [launchPlans + 'bronx', /^(The )?Bronx halal investing launch plan$/i],
    ]) {
      await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
      await page.getByRole('heading', { level: 1, name: heading, exact: true }).waitFor();
      await progress(page, 0);
      await page.getByRole('button', { name: 'Save plan', exact: true, pressed: false }).waitFor();
    }
  });

  await withGuest(1440, async page => {
    assert.equal(copiedPath, queensPlan);
    await page.goto(origin + copiedPath, { waitUntil: 'domcontentloaded' });
    await expectQueensPlan(page, 0);
    await page.getByRole('button', { name: 'Save plan', exact: true, pressed: false }).waitFor();
    assert.deepEqual(await downloadPlan(page), blank);
    await page.goto(origin + legacyQueensPlan, { waitUntil: 'domcontentloaded' });
    await expectQueensPlan(page, 0);
  });
  console.log('Queens atlas round trip, canonical and legacy sharing, isolated progress, and no-JS tasks and download passed.');
} finally {
  await browser.close();
}
