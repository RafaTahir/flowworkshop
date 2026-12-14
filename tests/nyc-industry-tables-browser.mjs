/** Check the borough table, observation bars and Excel link for each NYC industry measure. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { getNYCSectorBrief, NYC_SECTOR_CODES } from '../src/features/nyc/index.ts';
import { industryMeasures } from '../src/features/nyc/sectorNames.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL('/nyc/industries/', process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').href;
const slugs = {
  employers: 'payroll-employers', jobsTrend: 'job-change',
  nonemployers: 'nonemployers', openings: 'openings-and-closings',
};
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

// Compare the exact row, column and printed value with the published records, including zeroes.
function expectedBars(brief, measure) {
  const rows = {
    employers: brief.rows.map(row => [row.establishments]),
    jobsTrend: brief.jobsTrend.rows.map(({ prior, current }) =>
      [null, null, typeof prior === 'number' && typeof current === 'number' ? current - prior : null]),
    nonemployers: brief.nonemployer.rows.map(row => [row.establishments]),
    openings: brief.businessDynamics.rows.map(row => [row.openings, row.closings]),
  }[measure];
  return rows.flatMap((values, row) => values.flatMap((value, column) =>
    typeof value === 'number' ? [[row, column + 1, value, value < 0 ? 'loss' : value > 0 ? 'gain' : 'zero']] : []));
}

async function inspect(page, width, brief, measure) {
  const code = brief.code;
  const label = width + 'px · NAICS ' + code + ' · ' + measure;
  const result = await page.locator('.nyc-evidence').evaluate(panel => {
    const wrappers = [...panel.querySelectorAll('.nyc-table-wrap')];
    const overflow = [...wrappers, ...panel.querySelectorAll('caption, th, td')].filter(node => {
      // On narrow screens the first header may be clipped to one pixel for screen readers.
      if (node.closest('thead') && node.getBoundingClientRect().width <= 1) return false;
      return node.scrollWidth > node.clientWidth + 1;
    }).map(node => [node.className || node.textContent, node.scrollWidth, node.clientWidth]);
    return {
      width: innerWidth, pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      overflow, wrappers: wrappers.length, tables: panel.querySelectorAll('table').length,
      rows: panel.querySelectorAll('.nyc-table-wrap tbody tr').length,
      workbooks: [...panel.querySelectorAll('a[href$=".xlsx"], a[download$=".xlsx"], a[aria-label^="Download Excel"]')]
        .map(a => [a.getAttribute('href'), a.download]),
      bars: [...panel.querySelectorAll('.nyc-activity-bar')].map(bar => {
        const cell = bar.closest('tbody td');
        if (!cell) return 'Outside a borough value';
        if (!bar.clientWidth || !bar.clientHeight) return 'Hidden bar';
        const printed = cell.innerText.trim().split(/\s/)[0].replaceAll(',', '').replace('−', '-');
        return [cell.parentElement.sectionRowIndex, cell.cellIndex, Number.parseInt(printed, 10), bar.dataset.direction];
      }),
    };
  });
  assert.equal(result.width, width, label);
  assert.ok(result.pageOverflow <= 1, label + ' page overflow ' + result.pageOverflow);
  assert.deepEqual(result.overflow, [], label + ' overflowing tables or cells');
  const excluded = (measure === 'nonemployers' && ['55', '92'].includes(code)) || (measure === 'openings' && code === '92');
  const name = 'flow-nyc-industry-' + code + '-' + slugs[measure] + '.xlsx';
  assert.deepEqual([result.wrappers, result.tables, result.rows], excluded ? [0, 0, 0] : [1, 1, 5], label);
  assert.deepEqual(result.workbooks, excluded ? [] : [['/nyc/industries/' + code + '/' + name, name]], label + ' Excel');
  assert.deepEqual(result.bars, excluded ? [] : expectedBars(brief, measure), label + ' bars');
}

async function exercise(mobile, widths) {
  const page = await browser.newPage({
    viewport: { width: widths[0], height: 844 }, isMobile: mobile, hasTouch: mobile,
    serviceWorkers: 'block', reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const press = control => mobile ? control.tap() : control.click();
  const tiles = page.locator('.nyc-industry-tiles button');
  const modes = page.locator('.nyc-table-modes');
  try {
    await page.goto(base + '52', { waitUntil: 'commit', timeout: 60_000 });
    await modes.waitFor({ timeout: 90_000 });
    assert.equal(await tiles.count(), 20);
    assert.equal(await modes.getByRole('button').count(), 4);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(async () => { await document.fonts.ready; });
      for (const code of width === 320 ? NYC_SECTOR_CODES : ['52', '21', '92']) {
        const picker = page.locator('.nyc-sector-picker > details');
        if (!await picker.evaluate(node => node.open)) await press(picker.locator('summary'));
        const tile = tiles.filter({ has: page.getByText('NAICS ' + code, { exact: true }) });
        await press(tile);
        await page.locator('.nyc-industry-tiles button[aria-pressed="true"]')
          .getByText('NAICS ' + code, { exact: true }).waitFor({ state: 'attached' });
        const brief = getNYCSectorBrief(code);
        for (const [measure, name] of Object.entries(industryMeasures)) {
          await press(modes.getByRole('button', { name, exact: true }));
          await page.waitForURL(base + code + (measure === 'employers' ? '' : '?measure=' + measure));
          await modes.getByRole('button', { name, exact: true, pressed: true }).waitFor();
          await inspect(page, width, brief, measure);
        }
      }
      console.log(width + 'px industry tables, published bars and Excel links passed.');
    }
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

try {
  assert.equal(NYC_SECTOR_CODES.length, 20);
  await exercise(true, [320, 375, 600]);
  await exercise(false, [1366]);
} finally { await browser.close(); }
