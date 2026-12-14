/** Exercise the completed plan handoff and its copy fallback on a narrow phone. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:5173').origin;
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

try {
  const context = await browser.newContext({
    viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true,
    serviceWorkers: 'block', reducedMotion: 'reduce', acceptDownloads: true,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const button = name => page.getByRole('button', { name, exact: true });
  const finalTask = page.getByRole('checkbox', { name: 'Choose your next move', exact: true });
  const finish = button('Download completed checklist');
  const finishPdf = button('Download completed checklist PDF');
  const finishExcel = button('Download completed tracker (Excel)');
  const header = button('Download plan');
  const tracker = page.getByRole('region', { name: 'Your 90-day plan' });
  const fallback = page.getByRole('textbox', { name: 'Plan text for copying' });
  const expectFocus = control => control.evaluate(el => el === document.activeElement);
  async function expectSelectedText(text) {
    assert.equal(await fallback.inputValue(), text);
    assert.ok(await fallback.evaluate(el => el.readOnly && el.selectionStart === 0 && el.selectionEnd === el.value.length),
      'Every character in the read-only copy area should be selected');
  }
  async function download(control) {
    const [file] = await Promise.all([page.waitForEvent('download'), control.press('Enter')]);
    assert.equal(file.suggestedFilename(), 'flow-new-york-52-plan.txt');
    assert.equal(await file.failure(), null);
    return readFile(await file.path(), 'utf8');
  }

  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await page.locator('#gl-cities > summary').tap();
  await page.locator('#gl-cities a[data-city="new-york"]').tap();
  await page.getByRole('link', { name: 'Open the New York market-entry plan', exact: true }).tap();
  await page.getByRole('link', { name: 'Change industry', exact: true }).tap();
  await page.getByRole('link', { name: 'Finance and Insurance', exact: true }).tap();
  await header.waitFor();
  assert.equal(await finish.count(), 0);
  await button('Save plan').tap();
  const tasks = await page.getByRole('checkbox').all();
  assert.equal(tasks.length, 6);
  for (const task of tasks.slice(0, -1)) await task.tap();
  await finalTask.press('Space');
  await finish.waitFor();
  assert.ok(await expectFocus(finalTask), 'Completing the plan must preserve checkbox focus');
  const lastBounds = await finalTask.boundingBox();
  const nextBounds = await finishPdf.boundingBox();
  assert.ok(nextBounds.y >= lastBounds.y + lastBounds.height && nextBounds.y - (lastBounds.y + lastBounds.height) < 160);
  assert.ok(nextBounds.y >= 0 && nextBounds.y + nextBounds.height <= 844,
    `Download should fit on screen after the last task (top ${nextBounds.y}, height ${nextBounds.height})`);
  for (const control of [finishPdf, finishExcel, finish]) {
    await page.keyboard.press('Tab');
    assert.ok(await expectFocus(control), 'Expected focus on ' + await control.innerText());
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === 320));

  const text = await download(finish);
  assert.match(text, /New York City \/ Finance and Insurance/);
  assert.match(text, /6 of 6 tasks complete\nAll checklist tasks complete/);
  assert.equal(text.match(/^\[x\] /gm)?.length, 6);
  assert.match(text, /MARKET EVIDENCE[\s\S]+NAICS 52[\s\S]+https:\/\//);
  await tracker.getByRole('status').filter({ hasText: 'Download requested.' }).waitFor();
  assert.equal(await download(header), text);
  assert.equal(await tracker.getByText('Download requested.', { exact: true }).count(), 0);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await finish.waitFor();
  await button('Saved').waitFor();
  assert.equal(await page.getByText('Download requested.', { exact: true }).count(), 0);
  await page.evaluate(() => { URL.createObjectURL = () => { throw new Error('Synthetic download failure'); }; });
  await finish.press('Enter');
  await tracker.getByRole('textbox', { name: 'Plan text for copying' }).waitFor();
  assert.ok(await expectFocus(fallback));
  await expectSelectedText(text);
  await header.press('Enter');
  assert.equal(await fallback.count(), 1);
  assert.equal(await tracker.getByRole('textbox', { name: 'Plan text for copying' }).count(), 0);
  await expectSelectedText(text);

  await finalTask.press('Space');
  await finish.waitFor({ state: 'detached' });
  await fallback.waitFor({ state: 'detached' });
  assert.ok(await expectFocus(finalTask));
  await finalTask.press('Space');
  await finish.waitFor();
  assert.equal(await fallback.count(), 0);
  await finalTask.tap();
  await finish.waitFor({ state: 'detached' });
  await finalTask.tap();
  await finish.waitFor();
  const touchedBounds = await finishPdf.boundingBox();
  assert.ok(touchedBounds.y >= 0 && touchedBounds.y + touchedBounds.height <= 844,
    `Download should fit on screen after a final tap (top ${touchedBounds.y}, height ${touchedBounds.height})`);
  assert.deepEqual(errors, []);
  console.log('320px home-to-finance completion, keyboard handoff, identical downloads, selected copy fallback, reload, bookmark and reopening passed.');
} finally {
  await browser.close();
}
