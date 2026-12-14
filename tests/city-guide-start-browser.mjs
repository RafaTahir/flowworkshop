/** Check guide entry points against a preview with the generated HTML and PDFs. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
const link = (scope, name) => scope.getByRole('link', { name, exact: true });

async function checkGuide(id, name, touch, javaScriptEnabled = true) {
  const context = await browser.newContext({
    viewport: touch ? { width: 320, height: 844 } : { width: 1280, height: 900 },
    isMobile: touch, hasTouch: touch, javaScriptEnabled, acceptDownloads: true,
    reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 20_000);
    page.on('pageerror', error => errors.push(error.message));
    await context.route('**/*', route => {
      const request = route.request();
      if (!['GET', 'HEAD'].includes(request.method())) errors.push(request.method() + ' ' + request.url());
      else if (new URL(request.url()).origin === origin) return route.continue();
      return route.abort();
    });
    const activate = control => touch ? control.tap() : control.press('Enter');
    const checkWidth = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), page.url());
    const path = '/cities/' + id;
    await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    const actions = page.locator('.city-hub-hero-actions');
    const research = link(actions, 'View research');
    const plan = link(actions, '90-day plan for ' + name);
    const tools = page.locator('.city-report-tools');
    const pdf = link(tools, 'Download PDF');
    const excel = link(tools, 'Download Excel');
    const customize = tools.getByRole('button', { name: 'Customize PDF or Excel', exact: true });
    if (javaScriptEnabled) await customize.waitFor();
    else {
      assert.equal(await customize.count(), 0);
      assert.equal(await excel.getAttribute('href'), path + '/data.xlsx');
    }
    assert.equal(await link(page, 'Download Excel').count(), javaScriptEnabled ? 0 : 1);
    await research.waitFor();
    assert.equal(await actions.getByRole('link').count(), 2);
    assert.equal(await research.getAttribute('href'), '#city-local-market');
    assert.equal(await plan.getAttribute('href'), '/#/entry/' + id);
    assert.equal((await plan.innerText()).trim(), '90-day plan');
    assert.equal(await pdf.getAttribute('href'), path + '/guide.pdf');
    const investing = page.locator('.city-hub-investing').getByRole('link');
    assert.deepEqual(await investing.evaluateAll(links => links.map(a => a.getAttribute('href'))),
      id === 'new-york' ? ['/nyc/investing', '/nyc/investing/launch-plans'] : []);

    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const targets = [research, plan, pdf, javaScriptEnabled ? customize : excel, ...await investing.all()];
    const boxes = await Promise.all(targets.map(target => target.boundingBox()));
    for (const box of boxes) {
      assert.ok(box && box.width >= 44 && box.height >= 44, 'Every guide action should be at least 44px square');
      assert.ok(box.x >= -1 && box.x + box.width <= page.viewportSize().width + 1);
    }
    const [read, start, download, options] = boxes;
    const sameRow = (a, b) => Math.abs(a.y - b.y) <= 1 && a.x + a.width <= b.x + 1;
    assert.ok(sameRow(read, start), 'Research and plan should share the first row');
    assert.ok(download.y >= Math.max(read.y + read.height, start.y + start.height) - 1);
    assert.ok(sameRow(download, options), 'PDF and Excel options should share the second row');
    await checkWidth();

    async function checkDownload(control, suffix, signature) {
      const [file] = await Promise.all([page.waitForEvent('download'), activate(control)]);
      assert.equal(file.suggestedFilename(), 'flow-' + id + '-market-' + suffix);
      assert.equal(await file.failure(), null);
      assert.equal((await readFile(await file.path())).subarray(0, signature.length).toString(), signature);
    }
    await checkDownload(pdf, 'guide.pdf', '%PDF-');
    if (!javaScriptEnabled) await checkDownload(excel, 'data.xlsx', 'PK\x03\x04');
    if (javaScriptEnabled) {
      await activate(customize);
      const dialog = page.getByRole('dialog', { name: 'Customize PDF or Excel', exact: true });
      await dialog.waitFor();
      await checkWidth();
      if (touch) await dialog.getByRole('button', { name: 'Close download options' }).tap();
      else await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await customize.and(page.locator(':focus')).waitFor();
    }

    await activate(research);
    await page.waitForURL(origin + path + '#city-local-market');
    const heading = page.getByRole('heading', { name: 'The local market', level: 2, exact: true });
    await heading.and(page.locator('#city-local-market:focus')).waitFor();
    assert.ok(await heading.evaluate(el => {
      const rect = el.getBoundingClientRect();
      const bar = document.querySelector('.city-guide-bar');
      return rect.top >= (bar?.getBoundingClientRect().bottom ?? 0) - 1 && rect.bottom <= innerHeight + 1;
    }), 'The local market heading should be in view below the guide navigation');
    await checkWidth();
    if (!touch) {
      await activate(plan);
      await page.waitForURL(origin + '/#/entry/' + id);
      await page.getByRole('region', { name: 'Your 90-day plan', exact: true }).waitFor();
      await checkWidth();
    }
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}

try {
  await checkGuide('new-york', 'New York City', true);
  await checkGuide('london', 'London', false);
  await checkGuide('new-york', 'New York City', true, false);
  console.log('City guide actions, local market focus, NYC shortcuts, PDF and Excel downloads and London plan passed on touch, keyboard and native HTML.');
} finally { await browser.close(); }
