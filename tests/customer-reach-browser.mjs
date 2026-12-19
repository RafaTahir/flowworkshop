// Run against a production build. Use FLOW_ENGINE=webkit for the phone layout check.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import ExcelJS from 'exceljs';
import { releasedCities } from '../src/data/cityReleases.ts';
import { customerReach, reachAmount, reachPercent } from '../src/features/cities/marketSignals/customerReach.ts';

const api = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const webkit = process.env.FLOW_ENGINE === 'webkit';
const browser = await (webkit ? api.webkit.launch() : api.chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL }));
const timeout = Number(process.env.FLOW_BROWSER_TIMEOUT || 35000);
const errors = [];

async function fits(page, city) {
  const issues = await page.evaluate(() => {
    const targets = document.querySelectorAll('.customer-reach, .cr-test, .cr-digital, .cr-digital th, .cr-year, .mb-heading a, .cr-method');
    return [...targets].filter(el => {
      const b = el.getBoundingClientRect();
      return b.width && (b.left < -1 || b.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 1);
    }).map(el => el.outerHTML.slice(0, 120));
  });
  assert.deepEqual(issues, [], city + ' at ' + page.viewportSize().width + ' px');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), city);
}

async function checkStatic() {
  const page = await browser.newPage({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  page.setDefaultTimeout(timeout);
  for (const { id } of releasedCities) {
    await page.goto(origin + '/cities/' + id + '#market-reach', { waitUntil: 'domcontentloaded' });
    const data = customerReach(id);
    const section = page.locator('.customer-reach');
    assert.equal(await section.locator('button').count(), 0);
    assert.equal(await section.locator('.cr-year').count(), 5);
    assert.equal(await section.locator('.cr-digital tbody tr').count(), data.digital.length);
    const actual = await section.locator('.cr-digital tbody tr').evaluateAll(rows => rows.map(row => [
      ...[...row.cells].map(cell => cell.textContent),
      row.querySelector('.cr-scale i')?.style.width ?? null, row.querySelector('.cr-scale b').style.left,
    ]));
    for (const [index, { label, urban, national }] of data.digital.entries()) {
      const [name, left, right, width, marker] = actual[index];
      assert.equal(name, label);
      assert.equal(left, urban === null ? '—' : reachPercent(urban));
      assert.equal(right, reachPercent(national));
      assert.equal(width === null ? null : parseFloat(width), urban === null ? null : parseFloat(left));
      assert.equal(parseFloat(marker), parseFloat(right));
    }
    await section.locator('summary').click();
    assert.ok(await section.locator('.cr-method').isVisible());
    for (const width of [320, 375, 768, 801, 1280]) {
      await page.setViewportSize({ width, height: 820 });
      await fits(page, id);
    }
  }
  await page.close();
}

async function interact(city, touch) {
  const page = await browser.newPage({
    viewport: { width: touch ? 320 : 1280, height: 820 },
    hasTouch: touch, isMobile: touch, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(timeout);
  page.on('pageerror', err => errors.push(err.message));
  page.on('request', r => {
    if (r.url().startsWith('http') && new URL(r.url()).origin !== origin) errors.push(r.url());
  });
  await page.goto(origin + '/cities/' + city, { waitUntil: 'domcontentloaded' });
  const section = page.locator('.customer-reach');
  await section.locator('button.cr-year').first().waitFor();
  const press = locator => touch ? locator.tap() : locator.press('Enter');
  await press(page.locator('.mb-heading a[href="#market-reach"]'));
  await page.waitForFunction(() => document.activeElement?.id === 'market-reach');
  assert.ok(await section.locator('h3').evaluate(el =>
    el.getBoundingClientRect().top >= document.querySelector('.city-guide-bar').getBoundingClientRect().bottom - 1));
  const data = customerReach(city);
  const ticks = section.locator('button.cr-year');
  assert.ok(await ticks.evaluateAll(items => items.every((el, i) => {
    const r = el.getBoundingClientRect();
    return r.width >= 40 && r.height >= 40 && (i === 0 || r.left >= items[i - 1].getBoundingClientRect().right - 1);
  })));
  for (const [i, row] of data.history.entries()) {
    await press(ticks.nth(i));
    assert.equal(await ticks.nth(i).getAttribute('aria-pressed'), 'true');
    assert.equal(await section.locator('button.cr-year[aria-pressed=true]').count(), 1);
    assert.equal(await section.locator('.cr-total strong').innerText(), reachAmount.format(row.total) + ' km²');
    assert.equal(await section.locator('.cr-legend strong').last().textContent(), reachPercent(row.nonResidential / row.total));
    assert.equal((await section.locator('.cr-footprint p').last().textContent()).includes('projection'), row.year === 2025);
    await fits(page, city);
  }
  await press(section.locator('summary'));
  assert.equal(await section.locator('.cr-history dt').count(), 5);
  await fits(page, city);
  await press(section.getByRole('button', { name: 'Export customer reach' }));
  const dialog = page.getByRole('dialog', { name: 'Customize PDF or Excel' });
  await dialog.waitFor();
  const tiles = dialog.getByRole('group', { name: 'Report sections' });
  assert.deepEqual(await tiles.getByRole('button', { pressed: true }).allTextContents(), ['Customer reach']);
  if (!webkit) {
    for (const label of ['PDF', 'Excel']) {
      const [file] = await Promise.all([
        page.waitForEvent('download'), press(dialog.getByRole('button', { name: 'Download ' + label })),
      ]);
      const bytes = await readFile(await file.path());
      if (label === 'PDF') {
        assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
        assert.equal(bytes.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, 1);
      } else {
        const book = new ExcelJS.Workbook();
        await book.xlsx.load(bytes);
        assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Digital reach', 'Building footprint', 'Sources']);
      }
    }
  }
  await page.close();
}

try {
  if (!webkit) await checkStatic();
  await interact('manila', true);
  await interact('new-york', false);
  assert.deepEqual(errors, []);
  console.log(webkit ? 'WebKit keyboard and touch passed.' :
    'All 24 offline views, 5 widths, keyboard, touch and selected PDF and Excel exports passed.');
} finally { await browser.close(); }
