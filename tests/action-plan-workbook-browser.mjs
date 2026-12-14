import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import ExcelJS from 'exceljs';
import { boroughInvestingFilename } from '../src/features/entry/boroughInvestingRoute.ts';
import { actionPlanFilename } from '../src/features/entry/planMetadata.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const plans = [
  { path: '/nyc/investing/launch-plans/queens', filename: boroughInvestingFilename('queens'), touch: true },
  { path: '/#/entry/new-york?industry=52', filename: actionPlanFilename('new-york', '52') },
  { path: '/#/entry/london', filename: actionPlanFilename('london', 'all') },
];
const browser = await chromium.launch({
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});
const tracker = page => page.getByRole('region', { name: 'Your 90-day plan', exact: true });
const tasks = page => tracker(page).getByRole('checkbox');
const completed = page => tracker(page).getByRole('button', { name: 'Download completed tracker (Excel)', exact: true });

async function progress(page, count) {
  await tracker(page).getByText(count + ' of 6 tasks complete', { exact: true }).waitFor();
  assert.equal(await tasks(page).count(), 6);
  assert.equal(await tracker(page).getByRole('checkbox', { checked: true }).count(), count);
  assert.equal(await completed(page).count(), count === 6 ? 1 : 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), page.url());
}

async function verifyDownload(page, plan, count) {
  await progress(page, count);
  const button = count === 6 ? completed(page) : page.getByRole('button', { name: 'Track in Excel', exact: true });
  const [file] = await Promise.all([page.waitForEvent('download'), plan.touch ? button.tap() : button.press('Enter')]);
  assert.equal(file.suggestedFilename(), plan.filename.replace(/\.txt$/, '.xlsx'));
  assert.equal(await file.failure(), null);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await readFile(await file.path()));
  assert.deepEqual(workbook.worksheets.map(sheet => sheet.name), ['Milestones', 'Tasks', 'Evidence', 'Sources']);
  const sheet = workbook.getWorksheet('Tasks');
  const titles = await tasks(page).locator('strong').allTextContents();
  for (let i = 0; i < 6; i++) {
    assert.equal(sheet.getCell('B' + (6 + i)).value, titles[i]);
    assert.equal(sheet.getCell('F' + (6 + i)).value, i < count ? 'Done' : 'Not started');
  }
  const milestones = workbook.getWorksheet('Milestones');
  for (const [ref, expected] of Object.entries({
    E6: Math.min(count / 2, 1), E7: count === 6 ? 1 : 0, E8: count === 6 ? 1 : 0, E10: count / 6,
  })) {
    const cell = milestones.getCell(ref);
    assert.match(cell.numFmt, /%/);
    assert.equal(typeof cell.result, 'number', ref);
    assert.ok(Math.abs(cell.result - expected) < 1e-9, plan.path + ' ' + ref + ' at ' + count + ' tasks');
  }
  const publicUrl = 'https://flowworkshop.vercel.app' + plan.path;
  assert.equal(milestones.getCell('F10').hyperlink, publicUrl);
  assert.equal(workbook.getWorksheet('Sources').getCell('B6').hyperlink, publicUrl);
  if (plan.path.endsWith('/queens')) {
    const sources = workbook.getWorksheet('Sources').getColumn('B').values.map(cell => cell?.hyperlink);
    assert.ok(sources.includes('https://flowworkshop.vercel.app/nyc/muslim-markets?borough=queens'));
    assert.equal(sources.filter(url => url?.includes('field-card-queens') && url.endsWith('.pdf')).length, 3);
  }
  assert.ok(workbook.getWorksheet('Evidence').getCell('B6').text);
}

try {
  let storageState;
  let previous;
  for (const plan of plans) {
    const mobile = !!plan.touch;
    const context = await browser.newContext({
      storageState, serviceWorkers: 'block', reducedMotion: 'reduce', acceptDownloads: true,
      viewport: { width: mobile ? 320 : 1280, height: 844 }, isMobile: mobile, hasTouch: mobile,
    });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 30_000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const toggle = i => mobile ? tasks(page).nth(i).tap() : tasks(page).nth(i).press('Space');
      await page.goto(origin + plan.path, { waitUntil: 'domcontentloaded' });
      await verifyDownload(page, plan, 0);
      await toggle(0);
      await verifyDownload(page, plan, 1);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await verifyDownload(page, plan, 1);
      if (previous) {
        await page.goto(origin + previous.path, { waitUntil: 'domcontentloaded' });
        await progress(page, 6);
        await page.goto(origin + plan.path, { waitUntil: 'domcontentloaded' });
        await progress(page, 1);
      }
      for (let i = 1; i < 6; i++) await toggle(i);
      await verifyDownload(page, plan, 6);
      // Keep the same saved progress when switching from touch to desktop keyboard.
      storageState = await context.storageState();
      previous = plan;
      assert.deepEqual(errors, []);
      console.log(plan.path + ' passed initial, partial, reloaded and completed Excel downloads.');
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
