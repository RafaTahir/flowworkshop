/** Verify borough investing plan handoffs, scoped progress and native blank downloads. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const atlasPath = '/nyc/muslim-markets?borough=queens';
const mapOrigin = atlasPath + '&layer=affiliation';
const financePlan = '/#/entry/new-york?industry=52';
const launchPlans = '/nyc/investing/launch-plans/';
const queensPlan = launchPlans + 'queens';
const statenPlan = launchPlans + 'staten-island';
const legacyQueensPlan = financePlan + '&borough=queens';
const queensPublicLink = 'https://flowworkshop.vercel.app' + queensPlan;
const queensHeading = 'Queens halal investing launch plan';
const filename = 'flow-nyc-queens-halal-investing-plan.txt';
const statenFilename = 'flow-nyc-staten-island-halal-investing-plan.txt';
const downloadPath = launchPlans + filename;
const firstTask = 'Test free screening against the $5 option';
const taskIds = ['customers', 'alternatives', 'requirements', 'pilot', 'results', 'decision'];
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

async function withGuest(width, exercise, { javaScriptEnabled = true, storageState } = {}) {
  const context = await browser.newContext({
    javaScriptEnabled, acceptDownloads: true, serviceWorkers: 'block', viewport: { width, height: 844 }, reducedMotion: 'reduce',
    isMobile: width === 320, hasTouch: width === 320, storageState,
  });
  try {
    await context.route('**/*', route => {
      const request = route.request();
      return new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 30_000);
    page.setDefaultNavigationTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 45_000);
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

async function captureDownload(page, control, expectedFilename = filename) {
  const activate = () => page.viewportSize().width === 320 ? control.tap() : control.press('Enter');
  const [file] = await Promise.all([page.waitForEvent('download'), activate()]);
  assert.equal(file.suggestedFilename(), expectedFilename);
  assert.equal(await file.failure(), null);
  return readFile(await file.path());
}

function downloadPlan(page, expectedFilename = filename) {
  return captureDownload(page, page.getByRole('button', { name: 'Download plan', exact: true }), expectedFilename);
}

async function firstScreen(control) {
  const box = await control.evaluate(node => {
    const { top, right, bottom, left, width, height } = node.getBoundingClientRect();
    return { top, bottom, left, right, hit: node.contains(document.elementFromPoint(left + width / 2, top + height / 2)) };
  });
  assert.ok(box.top >= -1 && box.left >= -1 && box.bottom <= 845 && box.right <= 321 && box.hit,
    (await control.innerText()) + ' must be visible and tappable before scrolling: ' + JSON.stringify(box));
  return box;
}

async function checkHandoff(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.getByText(/Download a 90-day checklist with local evidence, pilot steps and your current progress/).waitFor();
  const download = page.getByRole('button', { name: 'Download plan', exact: true });
  const change = page.getByRole('link', { name: 'Choose another borough', exact: true });
  const jump = page.getByRole('button', { name: /^View next task/ });
  assert.equal(await change.getAttribute('href'), launchPlans.slice(0, -1));
  assert.equal(await page.getByRole('link', { name: 'Change industry', exact: true }).count(), 0);
  if (page.viewportSize().width === 320) {
    const primary = await firstScreen(download);
    const switcher = await firstScreen(change);
    const next = await firstScreen(jump);
    assert.ok(primary.top <= switcher.top && switcher.bottom <= next.top,
      'The download and borough switch must precede the next task');
  } else {
    await page.getByRole('link', { name: '‹ Home', exact: true }).focus();
    for (const control of [page.getByRole('button', { name: 'Download plan PDF', exact: true }), page.getByRole('button', { name: 'Track in Excel', exact: true }), download, page.getByRole('button', { name: 'Save plan' }),
      page.getByRole('button', { name: 'Copy public link' }), change, jump]) {
      await page.keyboard.press('Tab');
      assert.ok(await control.evaluate(node => node === document.activeElement), 'Expected keyboard focus on ' + await control.innerText());
    }
  }
  return { change, jump };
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

  let copiedPath;
  let savedState;
  let blankStaten;
  await withGuest(320, async page => {
    await page.goto(origin + mapOrigin, { waitUntil: 'domcontentloaded' });
    const openQueens = queensAtlasLink(page);
    await openQueens.waitFor();
    assert.equal(new URL(await openQueens.getAttribute('href'), page.url()).href, origin + queensPlan);
    await openQueens.tap();
    await expectQueensPlan(page, 0);
    await checkHandoff(page);
    const brief = await captureDownload(page, page.getByRole('link', { name: 'Queens brief (PDF)' }), 'flow-nyc-investing-market-brief-queens.pdf');
    assert.ok(brief.toString('latin1').includes('https://flowworkshop.vercel.app/nyc/investing/pilot/queens'));
    const book = await captureDownload(page, page.getByRole('link', { name: 'Compare all five (Excel)' }), 'flow-nyc-investing-market-evidence.xlsx');
    assert.equal(book.subarray(0, 2).toString(), 'PK');
    assert.deepEqual(await downloadPlan(page), blank);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

    await page.getByRole('button', { name: 'Save plan', exact: true }).click();
    const task = page.getByRole('checkbox', { name: firstTask, exact: true });
    const nextTask = page.getByRole('button', { name: /^View next task · By day 30 Test free screening against the \$5 option$/ });
    await nextTask.tap();
    assert.ok(await task.evaluate(control => control === document.activeElement));
    await task.tap();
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
    await page.waitForURL(origin + mapOrigin);
    await page.getByRole('button', { name: 'Muslim affiliation', pressed: true, exact: true }).waitFor();
    await queensAtlasLink(page).click();
    await expectQueensPlan(page, 1);

    const tracker = page.getByRole('region', { name: 'Your 90-day plan', exact: true });
    await tracker.getByRole('link', { name: 'Saved work', exact: true }).click();
    await page.getByRole('heading', { level: 1, name: 'Saved work', exact: true }).waitFor();
    const savedQueens = page.getByRole('link', { name: /Queens.*1 of 6 tasks complete/i });
    await savedQueens.click();
    await expectQueensPlan(page, 1);

    await page.getByRole('link', { name: 'Choose another borough', exact: true }).tap();
    await page.waitForURL(origin + launchPlans.slice(0, -1));
    const comparison = page.getByRole('table', { name: /Households with only a cellular/ });
    await comparison.waitFor();
    assert.equal(await comparison.getByRole('row').count(), 6);
    assert.ok(await comparison.getByText('18.7%', { exact: true }).isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.getByRole('navigation', { name: 'Borough launch plans' }).getByRole('link', { name: 'Staten Island', exact: true }).tap();
    await page.waitForURL(origin + statenPlan);
    await progress(page, 0);
    const { jump } = await checkHandoff(page);
    blankStaten = await downloadPlan(page, statenFilename);
    assert.match(blankStaten.toString(), /^Staten Island, New York City \/ Halal investing launch plan$/m);
    assert.match(blankStaten.toString(), /\n0 of 6 tasks complete\n/);
    await jump.tap();
    const statenTask = page.getByRole('checkbox', { name: firstTask, exact: true });
    assert.ok(await statenTask.evaluate(node => node === document.activeElement));
    await statenTask.tap();
    await progress(page, 1);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await progress(page, 1);
    const updatedStaten = (await downloadPlan(page, statenFilename)).toString();
    assert.match(updatedStaten, /\n1 of 6 tasks complete\n/);
    assert.ok(updatedStaten.includes('[x] ' + firstTask));
    assert.equal((updatedStaten.match(/^\[x\]/gm) ?? []).length, 1);
    savedState = await page.context().storageState();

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
    const { jump } = await checkHandoff(page);
    await page.keyboard.press('Enter');
    const task = page.getByRole('checkbox', { name: firstTask, exact: true });
    assert.ok(await task.evaluate(node => node === document.activeElement));
    assert.ok(await jump.isVisible());
    await page.getByRole('button', { name: 'Save plan', exact: true, pressed: false }).waitFor();
    assert.deepEqual(await downloadPlan(page), blank);
    await page.goto(origin + legacyQueensPlan, { waitUntil: 'domcontentloaded' });
    await expectQueensPlan(page, 0);
  });
  // Carry the two real saved checklists into a script-disabled visit. Both native files must stay blank.
  await withGuest(320, async page => {
    for (const [name, plan, file, expected] of [
      ['Queens', queensPlan, filename, blank], ['Staten Island', statenPlan, statenFilename, blankStaten],
    ]) {
      await page.goto(origin + plan, { waitUntil: 'domcontentloaded' });
      const main = page.getByRole('main');
      await main.getByRole('heading', { level: 1, name: name + ' halal investing launch plan', exact: true }).waitFor();
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://flowworkshop.vercel.app' + plan);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      const nativeDownload = main.getByRole('link', { name: 'Download the unfilled ' + name + ' plan', exact: true });
      assert.equal(await nativeDownload.getAttribute('href'), launchPlans + file);
      assert.equal(await nativeDownload.getAttribute('download'), file);
      await firstScreen(nativeDownload);
      const localLink = main.getByRole('link', { name: name + ' brief (PDF)', exact: true });
      assert.equal(await localLink.getAttribute('href'), '/nyc/investing/market-brief-' + plan.split('/').pop() + '.pdf');
      assert.equal(await main.getByRole('link', { name: 'Compare all five (Excel)' }).count(), 1);
      const contents = await captureDownload(page, nativeDownload, file);
      assert.deepEqual(contents, expected);
      const titles = [...contents.toString().matchAll(/^\[ \] (.+)$/gm)].map(match => match[1]);
      assert.equal(titles.length, 6);
      for (const title of titles) await main.getByText(title, { exact: true }).waitFor();
    }
  }, { javaScriptEnabled: false, storageState: savedState });
  console.log('First-screen and keyboard borough downloads, next-task focus, saved Queens and Staten Island progress, atlas layer return and native blank files passed.');
} finally {
  await browser.close();
}
