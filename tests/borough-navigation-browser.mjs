/** Test borough shortcuts, shape hit areas, readable comparisons and selection-aware files. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { atlasPath, atlasLayers } from '../src/features/nyc/boroughAtlasRoute.ts';
import { atlasLayerLabels, atlasWorkbookFile, boroughNoteDownload } from '../src/features/nyc/atlasDownloads.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:5173').origin;
const browser = await chromium.launch({ headless: true, ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }) });

async function visibleFocus(element) {
  assert.equal(await element.evaluate(el => {
    const box = el.getBoundingClientRect();
    return el === document.activeElement && box.top >= 0 && box.bottom <= innerHeight &&
      el.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
  }), true, 'The focused destination should be in view and clear of the shortcut bar');
}

try {
  for (const width of [320, 390, 820, 1280]) {
    const touch = width <= 820;
    const page = await browser.newPage({
      viewport: { width, height: 844 }, isMobile: touch, hasTouch: touch,
      serviceWorkers: 'block', reducedMotion: 'reduce', acceptDownloads: true,
    });
    page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 30_000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const activate = locator => touch ? locator.tap() : locator.press('Enter');
    const jumps = page.getByRole('navigation', { name: 'Explore the boroughs' });
    const jump = name => activate(jumps.getByRole('button', { name, exact: true }));
    const region = name => page.getByRole('region', { name, exact: true });
    const map = region('Borough map');
    const profile = region('Selected borough details');
    const table = region('Compare the NYC boroughs');
    const files = region('Files for your selection');
    const path = layer => origin + atlasPath({ borough: 'queens', layer });
    await page.goto(path('households'), { waitUntil: 'domcontentloaded' });
    await jumps.waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.ok((await map.locator('.nyc-map-canvas').boundingBox()).y < 844, 'Map should start in the first screen');
    const historyLength = await page.evaluate(() => history.length);
    for (const layer of atlasLayers) {
      await jump('Map');
      await visibleFocus(map.locator('.nyc-map-tools button[aria-pressed=true]'));
      await activate(map.getByRole('button', { name: atlasLayerLabels[layer], exact: true }));
      await page.waitForURL(path(layer));
      await jump('Queens details');
      await visibleFocus(profile.getByRole('heading', { name: 'Queens', exact: true }));
      await jump('Compare boroughs');
      await visibleFocus(page.locator('.nyc-atlas-comparison h3').first());
      assert.equal(await table.getByRole('row').count(), 6);
      assert.ok(await table.evaluate(node => node.scrollWidth <= node.clientWidth + 1 &&
        [...node.querySelectorAll('td,th')].every(cell => {
          // Stacked rows show the column name on each cell and visually hide the table header.
          if (cell.closest('thead')?.clientWidth === 1) return true;
          return cell.scrollWidth <= cell.clientWidth + 1;
        })), 'All visible columns must fit at ' + width + 'px for ' + layer);
      await jump('Files for your selection');
      await visibleFocus(files.getByRole('heading', { name: 'Files for your selection' }));
      assert.equal(await files.getByRole('link').count(), 3);
      const pdf = files.getByRole('link', { name: 'Queens field notes (PDF)' });
      assert.equal(await pdf.getAttribute('href'), boroughNoteDownload('queens', layer).path.replace(/\.txt$/, '.pdf'));
      assert.equal(await files.getByRole('link', { name: /Download Excel/ }).getAttribute('href'), atlasWorkbookFile(layer).path);
      assert.equal(await files.getByRole('link', { name: /Download citywide/ }).getAttribute('href'), '/nyc/muslim-markets/flow-nyc-muslim-markets.pdf');
      if (layer === 'restaurants') {
        const [download] = await Promise.all([page.waitForEvent('download'), activate(pdf)]);
        assert.equal(download.suggestedFilename(), 'flow-nyc-queens-restaurants.pdf');
        assert.equal(await download.failure(), null);
      }
      assert.equal(page.url(), path(layer));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    }
    assert.equal(await page.evaluate(() => history.length), historyLength + atlasLayers.length, 'Only topic changes should add history');
    if (width > 560) {
      const here = page.locator('.nyc-nav a[aria-current=page]');
      assert.equal(await here.getAttribute('href'), atlasPath({ borough: 'queens', layer: 'population' }));
      await activate(here);
      await visibleFocus(map.getByRole('button', { name: 'Borough population', pressed: true }));
      assert.equal(page.url(), path('population'));
    }
    await jump('Map');
    const shape = map.locator('.nyc-map-canvas svg[role=img] path').nth(1);
    await shape.scrollIntoViewIfNeeded();
    const point = await shape.evaluate(el => {
      const box = el.getBoundingClientRect();
      for (let y = Math.ceil(box.top); y < box.bottom; y += 3) {
        for (let x = Math.ceil(box.left); x < box.right; x += 3) {
          if ([[0,0],[2,0],[-2,0],[0,2],[0,-2]].every(([dx,dy]) => document.elementFromPoint(x + dx, y + dy) === el)) return { x, y };
        }
      }
    });
    assert.ok(point, 'Brooklyn should offer an exposed land area');
    if (touch) await page.touchscreen.tap(point.x, point.y);
    else await page.mouse.click(point.x, point.y);
    await page.waitForURL(origin + atlasPath({ borough: 'brooklyn', layer: 'population' }));
    await jump('Brooklyn details');
    await visibleFocus(profile.getByRole('heading', { name: 'Brooklyn', exact: true }));
    await activate(table.getByRole('button', { name: 'Staten Island' }));
    await jump('Staten Island details');
    await visibleFocus(profile.getByRole('heading', { name: 'Staten Island', exact: true }));
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width + 'px shortcuts, readable tables, painted land selection, history and files passed.');
  }
} finally {
  await browser.close();
}
