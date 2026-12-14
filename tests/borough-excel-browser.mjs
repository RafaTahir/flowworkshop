import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import ExcelJS from 'exceljs';
import { atlasLayers, atlasPath } from '../src/features/nyc/boroughAtlasRoute.ts';
import { atlasLayerLabels, atlasWorkbookFile } from '../src/features/nyc/atlasDownloads.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL });
const selected = layer => atlasPath({ borough: 'queens', layer });

async function checkDownload(page, link, layer, touch) {
  const file = atlasWorkbookFile(layer);
  assert.equal(await link.getAttribute('href'), file.path);
  const [download] = await Promise.all([page.waitForEvent('download'), touch ? link.tap() : link.press('Enter')]);
  assert.equal(download.suggestedFilename(), file.filename);
  assert.equal(await download.failure(), null);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await readFile(await download.path()));
  assert.ok(book.title.endsWith(atlasLayerLabels[layer]));
  assert.equal(book.getWorksheet('Boroughs').rowCount, 10);
  const local = book.getWorksheet('Local checks');
  assert.equal(local.getCell('A9').hyperlink, 'https://flowworkshop.vercel.app' + selected(layer));
  assert.equal(local.getCell('E9').fill.fgColor.argb, 'FFFFF1CC');
  assert.ok(book.getWorksheet('Sources').getCell('A6').hyperlink.startsWith('https://'));
}

try {
  for (const [width, script] of [[320, true], [1280, true], [320, false]]) {
    const touch = width === 320;
    const page = await browser.newPage({ viewport: { width, height: 864 }, javaScriptEnabled: script, hasTouch: touch,
      isMobile: touch, serviceWorkers: 'block', acceptDownloads: true, reducedMotion: 'reduce' });
    page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 30000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + selected('finance'), { waitUntil: 'domcontentloaded' });
    if (!script) await page.locator('#borough-workbooks > summary').tap();
    for (const layer of atlasLayers) {
      const label = atlasLayerLabels[layer];
      if (script) {
        const button = page.getByRole('group', { name: 'Map layer' }).getByRole('button', { name: label, exact: true });
        if (touch) await button.tap();
        else await button.press('Enter');
        await page.waitForURL(origin + selected(layer));
        const link = page.getByRole('link', { name: 'Download Excel · ' + label + ' for all five boroughs', exact: true });
        await link.waitFor();
        assert.equal(await page.locator('.nyc-workbook').count(), 1);
        await checkDownload(page, link, layer, touch);
      } else {
        const link = page.locator('#borough-workbooks').getByRole('link', { name: label + ' (Excel)', exact: true });
        await checkDownload(page, link, layer, touch);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), label);
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width + 'px, scripts ' + script + ', all seven borough Excel downloads passed.');
  }
} finally {
  await browser.close();
}
