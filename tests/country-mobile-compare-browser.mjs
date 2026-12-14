import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { MARKETS } from '../src/data/marketCatalog.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const button = (root, name) => root.getByRole('button', { name, exact: true });
const last = MARKETS.length - 1;

async function checkCountry(region, index, previous, next) {
  const market = MARKETS[index];
  const rows = await region.evaluate(async (panel, index) => {
    // Let the browser apply the scroll and notify any scroll observers before measuring.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const bounds = panel.getBoundingClientRect();
    return [...panel.querySelectorAll('tr')].map(row => {
      const lens = row.cells[0];
      const cell = row.cells[index + 1];
      const label = lens.getBoundingClientRect();
      const rect = cell.getBoundingClientRect();
      const link = cell.querySelector('a');
      const range = document.createRange();
      range.selectNodeContents(cell);
      return {
        lens: lens.textContent.trim(), text: cell.textContent.trim(), href: link?.getAttribute('href'),
        sticky: getComputedStyle(lens).position === 'sticky' && Math.abs(label.left - bounds.left) <= 2,
        fits: bounds.left >= -1 && bounds.right <= innerWidth + 1 && rect.left >= label.right - 1 &&
          rect.right <= bounds.right + 1 && rect.width > 0 && cell.scrollWidth <= cell.clientWidth + 1 &&
          [...range.getClientRects()].every(r => r.left >= rect.left - 1 && r.right <= rect.right + 1 &&
            r.top >= rect.top - 1 && r.bottom <= rect.bottom + 1),
      };
    });
  }, index);
  assert.equal(rows.length, 7);
  assert.equal(rows[0].lens, 'Research lens');
  assert.ok(rows[0].text.endsWith(market.name), market.name + ' heading');
  assert.match(rows[1].text, /\d/);
  assert.match(rows[2].text, /\d/);
  assert.equal(rows[3].text, market.city);
  assert.deepEqual(rows.slice(4).map(row => [row.text, row.href]),
    [market.setup, market.statistics, market.cityPortal].map(source => [source.name, source.url]));
  for (const row of rows) {
    assert.ok(row.sticky && row.fits, market.name + ' ' + JSON.stringify(row));
  }
  assert.equal(await previous.isDisabled(), index === 0, market.name + ' previous');
  assert.equal(await next.isDisabled(), index === last, market.name + ' next');
}

async function checkChart(chart, metric) {
  const toggle = button(chart, metric);
  await toggle.tap();
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
  const ticks = await chart.locator('.mf-axis > div > span').evaluateAll(labels => labels.map(label => {
    const { left, right, width } = label.getBoundingClientRect();
    return { left, right, width, value: Number(label.textContent.replaceAll(',', '')) };
  }).filter(tick => tick.width > 0));
  assert.ok(ticks.length >= 2 && ticks[0].value === 0, metric + ' scale');
  for (const [i, tick] of ticks.entries()) {
    assert.ok(Number.isFinite(tick.value) && tick.left >= 0 && tick.right <= 320, metric + ' tick ' + tick.value);
    if (i) assert.ok(tick.value > ticks[i - 1].value && tick.left >= ticks[i - 1].right,
      metric + ' ticks overlap ' + JSON.stringify(ticks));
  }
  const rows = await chart.locator('.mf-row').evaluateAll(items => items.map(row => {
    const track = row.querySelector('.mf-track').getBoundingClientRect();
    const bar = row.querySelector('.mf-bar').getBoundingClientRect();
    return {
      id: row.dataset.market, name: row.querySelector('.mf-country strong').textContent,
      fits: track.left >= 0 && track.right <= innerWidth && bar.left >= track.left - 1 &&
        bar.right <= track.right + 1 && bar.width > 0 && bar.height > 0,
    };
  }));
  assert.deepEqual(rows, MARKETS.map(({ id, name }) => ({ id, name, fits: true })), metric + ' bars');
}

const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
try {
  const context = await browser.newContext({
    viewport: { width: 320, height: 820 }, hasTouch: true, isMobile: true,
    reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 45000));
  await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  await context.addInitScript(({ base, countries }) => {
    if (location.origin === base)
      localStorage.setItem('flow-market-shortlist-v1', JSON.stringify({ version: 1, countries }));
  }, { base, countries: MARKETS.map(market => market.id) });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + '/#/research/compare');
  const region = page.locator('.explorer-comparison-scroll');
  const previous = button(page, 'Previous country');
  const next = button(page, 'Next country');
  await previous.waitFor();
  await next.waitFor();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  assert.equal(await region.locator('thead th').count(), 7);
  for (let index = 0; index <= last; index++) {
    if (index) await next.tap();
    await checkCountry(region, index, previous, next);
  }
  await previous.tap();
  await checkCountry(region, last - 1, previous, next);
  await region.press('ArrowRight');
  await checkCountry(region, last, previous, next);
  for (const metric of ['GDP', 'Population']) await checkChart(page.locator('.market-fundamentals'), metric);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  assert.deepEqual(errors, []);
  await context.close();
  console.log('All six country columns, source links and both charts fit at 320px.');
} finally {
  await browser.close();
}
