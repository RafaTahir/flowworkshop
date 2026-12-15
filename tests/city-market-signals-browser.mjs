import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { releasedCities, cityHubPath, cityHubBriefPath } from '../src/data/cityReleases.ts';
import { marketNumber, marketSignals, marketSignalsText } from '../src/features/cities/marketSignals/index.ts';
import { screeningBenchmark } from '../src/features/cities/marketSignals/newYorkInvesting.ts';
import { budgetAmount, budgetBasis, budgetShareLabel, householdBudgets } from '../src/features/cities/marketSignals/householdBudgets.ts';
import ExcelJS from 'exceljs';
import { cityPilotMeasures } from '../src/features/cities/cityPilotMeasures.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL, headless: true });
try {
  const native = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 844 }, reducedMotion: 'reduce' });
  const page = await native.newPage();
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 30_000);
  let observations = 0;
  let rivals = 0;
  let charts = 0;
  for (const { id } of releasedCities) {
    const research = marketSignals[id];
    await page.goto(origin + cityHubPath(id) + '#city-local-market', { waitUntil: 'domcontentloaded' });
    const market = page.getByRole('region', { name: 'The local market', exact: true });
    const budget = householdBudgets[id];
    const panel = market.getByRole('article', { name: 'Household budgets', exact: true });
    assert.ok(await panel.isVisible(), id);
    assert.equal(await panel.locator('.mb-budget-total').textContent(), budget.currency + ' ' + budgetAmount(budget), id);
    assert.equal(await panel.locator('.mb-budget-basis').textContent(), 'Average ' + budgetBasis(budget), id);
    assert.equal(await panel.getByRole('link').getAttribute('href'), budget.source.url, id);
    assert.deepEqual(await panel.locator('tbody tr').evaluateAll(rows => rows.map(row => Array.from(row.cells, c => c.textContent))),
      budget.items.map(({ label, value }) => [label, ...budget.sharesOnly ? [] : [budgetAmount(budget, value)], budgetShareLabel(budget, value)]), id);
    for (const width of [320, 820, 1360]) {
      await page.setViewportSize({ width, height: 844 });
      assert.ok(await panel.evaluate(el => [el, ...el.querySelectorAll('header, p, th, td, .mb-budget-body')].every(part =>
        part.clientWidth >= part.scrollWidth - 1 && part.getBoundingClientRect().right <= innerWidth + 1)), id + ' budgets at ' + width);
    }
    await page.setViewportSize({ width: 320, height: 844 });
    assert.ok(await market.locator('.mb-rivals').evaluate(rivals =>
      rivals.querySelector('.mb-benchmark').getBoundingClientRect().bottom <= rivals.querySelector('.mb-comparison').getBoundingClientRect().top), id);
    for (const topic of ['demand', 'spending']) {
      const { insight } = research[topic];
      const card = market.locator('.mb-' + topic);
      const reading = card.locator('.mb-reading');
      const summary = reading.locator('summary');
      assert.equal(await summary.locator('strong').textContent(), insight.display);
      assert.equal(await summary.locator('span').textContent(), insight.label);
      await summary.click();
      assert.equal(await reading.locator('.mb-expression').isVisible(), true);
      assert.ok((await reading.locator('.mb-expression').textContent()).includes(['difference', 'points'].includes(insight.kind) ? '−' : '÷'));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), id);
      await summary.press('Enter');
      assert.equal(await reading.locator('.mb-expression').isVisible(), false);
      for (const width of [801, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await summary.press('Enter');
        assert.ok(await card.evaluate(card => {
          const bounds = selector => card.querySelector(selector).getBoundingClientRect();
          return bounds('.mb-reading').bottom <= bounds('.mb-note').top
            && bounds('.mb-note').bottom <= bounds('.mb-chart-links').top
            && bounds('.mb-chart-links').bottom <= card.getBoundingClientRect().bottom + 1;
        }), id + ' keeps the expanded calculation, note and sources apart at ' + width);
        await summary.press('Enter');
      }
      await page.setViewportSize({ width: 320, height: 844 });
    }
    const seriesList = [research.demand, research.spending];
    if (research.competition) seriesList.push(research.competition);
    if (id === 'new-york') {
      await market.getByRole('link', { name: 'Screening prices', exact: true }).click();
      await market.locator('.mb-specialty[open] #market-screening').waitFor();
      const prices = market.locator('.mb-screening-files');
      for (const ext of ['pdf', 'xlsx']) {
        const item = prices.locator('a[href="/nyc/investing/monthly-prices.' + ext + '"]');
        assert.equal(await item.getAttribute('download'), 'flow-nyc-monthly-screening-prices.' + ext);
        assert.ok(await item.isVisible());
      }
      seriesList.push(screeningBenchmark);
    }
    for (const series of seriesList) {
      const table = market.getByRole('table', { name: series.title, exact: true });
      assert.deepEqual(await table.locator('tbody th').allTextContents(), series.points.map(p => p.label), id);
      assert.deepEqual(await table.locator('tbody td').allTextContents(), series.points.map(p => marketNumber.format(p.value)), id);
      assert.ok(await table.isVisible());
      const article = market.getByRole('article', { name: series.title, exact: true });
      for (const source of series.sources) assert.equal(await article.getByRole('link', { name: source.title, exact: true }).getAttribute('href'), source.url);
      observations += series.points.length;
      charts++;
    }
    for (const rival of research.rivals) {
      const link = market.getByRole('link', { name: rival.name, exact: true });
      assert.ok(await link.isVisible(), id);
      assert.equal(await link.getAttribute('href'), rival.source.url);
      rivals++;
    }
    assert.ok(await market.getByText(research.opportunity.test, { exact: true }).isVisible());
    assert.deepEqual(await market.locator('.mb-pilot-options dd').allTextContents(), cityPilotMeasures[id].setup);
    assert.ok(await market.locator('.mb-pilot-options dd').evaluateAll(parts =>
      parts.every(part => part.scrollWidth <= part.clientWidth + 1)), id + ' test names fit the guide');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id + ' mobile width');
    const file = await native.request.get(origin + cityHubBriefPath(id));
    assert.equal(file.status(), 200);
    assert.ok((await file.text()).replaceAll('\r\n','\n').includes(marketSignalsText(id).join('\n')), id + ' download');
    const [pdf, xlsx] = await Promise.all(['/guide.pdf', '/data.xlsx'].map(suffix => native.request.get(origin + cityHubPath(id) + suffix)));
    assert.equal(pdf.status(), 200, id);
    assert.equal((await pdf.body()).subarray(0, 5).toString(), '%PDF-', id);
    assert.equal(xlsx.status(), 200, id);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await xlsx.body());
    assert.ok(book.getWorksheet('Household budget')?.conditionalFormattings.length, id);
    assert.deepEqual(['B6','B7'].map(address => book.getWorksheet('Opportunity').getCell(address).text),
      cityPilotMeasures[id].setup, id + ' exported options agree with the page');
    for (const sheet of ['Population', 'Density', 'Climate']) {
      assert.equal(typeof book.getWorksheet(sheet).getCell('B6').value, 'number', id + ' ' + sheet);
    }
    for (const [name, metric] of [['Demand', research.demand], ['Spending', research.spending], ['Benchmark', research.competition]]) {
      const sheet = book.getWorksheet(name);
      assert.deepEqual(metric.points.map((_,i) => sheet.getCell(i + 6, 2).value), metric.points.map(p => p.value), id + ' ' + name);
      assert.ok(sheet.conditionalFormattings.length, id + ' ' + name + ' visual scale');
    }
  }
  await native.close();
  const client = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await client.goto(origin + '/cities/new-york#market-spending');
  await client.waitForFunction(() => document.activeElement?.id === 'market-spending');
  const jump = client.getByRole('navigation', { name: 'Jump within local market research' });
  await jump.getByRole('link', { name: 'Competition' }).click();
  await client.waitForFunction(() => document.activeElement?.id === 'market-competition');
  await client.goBack();
  await client.waitForFunction(() => document.activeElement?.id === 'market-spending');
  await client.emulateMedia({ media:'print' });
  const paper = client.locator('.market-briefing');
  assert.ok(await paper.locator('.mb-hypothesis').isVisible());
  assert.ok(await paper.locator('tbody tr').evaluateAll(rows => rows.length > 0 && rows.every(r => r.checkVisibility())));
  console.log(JSON.stringify({ cities:releasedCities.length, charts, observations, rivalOffers:rivals, householdBudgets:Object.keys(householdBudgets).length, downloadableGuides:releasedCities.length, hydratedLinksAndPrint:true }));
} finally {
  await browser.close();
}
