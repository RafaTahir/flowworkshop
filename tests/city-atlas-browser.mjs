/** Run against an optimized preview whose city pages and text guides were generated together. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { cityHubBriefFilename, cityHubBriefPath, releasedCities } from '../src/data/cityReleases.ts';
import { atlasClimate, atlasClimateInfo, atlasClimateMonths } from '../src/features/cities/atlasClimate.ts';
import { atlasDensitySource, atlasPopulationByCity, atlasPopulationSource, populationYears } from '../src/features/cities/atlasPopulation.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL, headless: true });
const phone = width => ({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const measures = { population: 'Population', density: 'Density', climate: 'Climate' };

function expectedRows(id, measure) {
  if (measure === 'climate') {
    const data = atlasClimate[id];
    return atlasClimateMonths.map((month, i) =>
      [month, number.format(data.precipitationMmPerDay[i]), number.format(data.temperatureC[i])]);
  }
  return populationYears.map((year, i) => [
    String(year), number.format(atlasPopulationByCity[id][measure][i]),
    year <= atlasPopulationSource.estimateThrough ? 'Estimate' : 'Projection',
  ]);
}

async function downloadGuide(page, id) {
  const link = page.getByRole('link', { name: 'Download city guide', exact: true });
  assert.equal(await link.getAttribute('href'), cityHubBriefPath(id));
  const [file] = await Promise.all([page.waitForEvent('download'), link.click()]);
  assert.equal(file.suggestedFilename(), cityHubBriefFilename(id));
  assert.equal(await file.failure(), null);
  return (await readFile(await file.path(), 'utf8')).replace(/\r\n/g, '\n');
}

async function checkPanel(page, id, measure, download) {
  const panel = page.locator('#ca-panel-' + measure);
  assert.equal(await panel.isVisible(), true, id + ' ' + measure);
  assert.equal(await page.locator('.ca-panel:visible').count(), 1);
  const charts = panel.getByRole('img');
  assert.equal(await charts.count(), measure === 'climate' ? 2 : 1);
  for (const chart of await charts.all()) {
    assert.ok((await chart.getAttribute('aria-label'))?.length > 20, 'Chart has a spoken reading');
    assert.ok((await chart.boundingBox()).width >= 180, 'There is room to read each chart');
  }
  const tableToggle = panel.locator('summary').filter({ hasText: 'Data table' });
  await tableToggle.click();
  const table = panel.getByRole('table');
  const expected = expectedRows(id, measure);
  const actual = await table.locator('tbody tr').evaluateAll(rows =>
    rows.map(row => Array.from(row.cells, cell => cell.textContent)));
  assert.deepEqual(actual, expected, id + ' published ' + measure + ' data');
  assert.equal(await table.getByRole('rowheader').count(), expected.length);
  assert.equal(await table.getByRole('columnheader').count(), 3);
  const caption = await table.locator('caption').innerText();
  const headers = await table.getByRole('columnheader').allTextContents();
  assert.ok(download.includes(caption), 'The export names the series and its geographic or time scope');
  assert.ok(download.includes([headers.join(' | '), ...actual.map(row => row.join(' | '))].join('\n')),
    id + ' download reproduces the displayed ' + measure + ' table, including units');
  await panel.locator('summary').filter({ hasText: 'Sources and method' }).click();
  const source = measure === 'population' ? atlasPopulationSource : atlasDensitySource;
  const namedLinks = measure === 'climate'
    ? [['City grid data', atlasClimate[id].sourceUrl], ['Method', atlasClimateInfo.methodologyUrl], ['CC BY 4.0', atlasClimateInfo.licenseUrl]]
    : [['Source workbook', source.dataUrl], ['UN data tables', source.url], ['Method', source.methodologyUrl], [source.license, source.licenseUrl]];
  for (const [name, url] of namedLinks) {
    assert.equal(await panel.getByRole('link', { name, exact: true }).getAttribute('href'), url);
    assert.ok(download.includes(url), 'Download credits ' + url);
  }
  const overflow = await panel.evaluate(el => {
    const bounds = el.getBoundingClientRect();
    const items = el.querySelectorAll('th, td, figcaption, .ca-xlabel, .ca-rule span, .ca-source a');
    return [...items].filter(item => {
      const rect = item.getBoundingClientRect();
      return rect.left < bounds.left - 1 || rect.right > bounds.right + 1;
    }).map(item => item.textContent);
  });
  assert.deepEqual(overflow, [], id + ' ' + measure + ' fits the panel without clipped labels');
}

async function checkNativeCities() {
  const context = await browser.newContext({ ...phone(320), javaScriptEnabled: false, acceptDownloads: true });
  try {
    const page = await context.newPage();
    for (const { id } of releasedCities) {
      const response = await page.goto(origin + '/cities/' + id, { waitUntil: 'commit' });
      assert.ok(response.ok(), id);
      const guide = await downloadGuide(page, id);
      await page.getByRole('link', { name: 'City data', exact: true }).click();
      assert.equal(new URL(page.url()).hash, '#city-data');
      const controls = page.getByRole('group', { name: 'Choose a city indicator' });
      for (const [key, label] of Object.entries(measures)) {
        const target = controls.getByText(label, { exact: true });
        assert.ok((await target.boundingBox()).height >= 44, label + ' touch target');
        await target.tap();
        assert.ok(await controls.getByRole('radio', { name: label, exact: true }).isChecked());
        await checkPanel(page, id, key, guide);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id + ' mobile width');
    }
  } finally { await context.close(); }
}

async function checkHydratedKeyboard() {
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 }, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto(origin + '/cities/new-york#city-data');
    await page.getByRole('button', { name: 'Play flyover' }).waitFor();
    await page.waitForFunction(() => document.activeElement?.id === 'city-data');
    await page.keyboard.press('Tab');
    const focusedChoice = () => page.evaluate(() => document.activeElement?.value);
    assert.equal(await focusedChoice(), 'population');
    await page.keyboard.press('ArrowRight');
    assert.equal(await focusedChoice(), 'density');
    await page.keyboard.press('ArrowRight');
    assert.equal(await focusedChoice(), 'climate');
    const panel = page.locator('#ca-panel-climate');
    await page.keyboard.press('Tab');
    if (await panel.locator('.ca-observation a:focus').count()) {
      assert.match(await page.locator(':focus').getAttribute('href'), /^https:\/\/aviationweather\.gov\//);
      await page.keyboard.press('Tab');
    }
    assert.match(await page.locator(':focus').innerText(), /Data table/);
    await page.keyboard.press('Enter');
    assert.equal(await panel.getByRole('table').isVisible(), true);
    await page.keyboard.press('Tab');
    assert.match(await page.locator(':focus').innerText(), /Sources and method/);
    await page.keyboard.press('Space');
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').getAttribute('href'), atlasClimate['new-york'].sourceUrl);
  } finally { await context.close(); }
}

function verifyPdf(pdf) {
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  if (!process.env.FLOW_PDF_PYTHON) return;
  const extract = 'import io,sys; from pypdf import PdfReader; ' +
    'sys.stdout.buffer.write(" ".join(" ".join(p.extract_text() for p in PdfReader(io.BytesIO(sys.stdin.buffer.read())).pages).split()).encode("utf-8"))';
  const result = spawnSync(process.env.FLOW_PDF_PYTHON, ['-c', extract], { input: pdf });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr.toString());
  const printed = result.stdout.toString();
  for (const label of ['People/km²', 'Projection', '1991–2020', 'mm/day', 'Dec', 'NASA Langley']) {
    assert.ok(printed.includes(label), 'Printed tables and attribution contain ' + label);
  }
}

async function checkPhonePrint() {
  const context = await browser.newContext(phone(390));
  try {
    const page = await context.newPage();
    await page.goto(origin + '/cities/singapore#city-data');
    await page.getByRole('button', { name: 'Play flyover' }).waitFor();
    await page.waitForFunction(() => document.activeElement?.id === 'city-data');
    const atlas = page.getByRole('region', { name: 'City in numbers' });
    await atlas.getByText('Climate', { exact: true }).tap();
    for (const partial of [false, true]) {
      if (partial) await page.locator('#ca-panel-climate summary').filter({ hasText: 'Data table' }).tap();
      await page.emulateMedia({ media: 'print' });
      const rows = atlas.locator('table tbody tr');
      const expected = populationYears.length * 2 + atlasClimateMonths.length;
      assert.equal(await rows.count(), expected);
      assert.ok(await rows.evaluateAll(tr => tr.every(row => row.checkVisibility())), 'All data rows print from closed disclosures');
      assert.ok(await atlas.locator('.ca-source a').evaluateAll(links => links.every(link => link.checkVisibility())));
      verifyPdf(await page.pdf({ format: 'A4' }));
      await page.emulateMedia({ media: 'screen' });
      assert.ok(await atlas.getByRole('radio', { name: 'Climate' }).isChecked());
      assert.equal(await atlas.locator('details[open]').count(), Number(partial), 'Printing preserves original state');
      assert.equal(await atlas.locator('#ca-panel-climate table').isVisible(), partial);
    }
    const jump = atlas.getByRole('link', { name: /^Local demand/i });
    await jump.tap();
    await page.waitForFunction(() => document.activeElement?.matches('[data-topic="demand"][open] > summary'));
    await page.goBack();
    await page.waitForFunction(() => document.activeElement?.id === 'city-data');
  } finally { await context.close(); }
}

try {
  const mode = process.argv[2];
  assert.ok(!mode || ['--native', '--interactive'].includes(mode), 'Expected --native, --interactive or no flag');
  if (mode !== '--interactive') {
    await checkNativeCities();
    console.log('All ' + releasedCities.length + ' city guides passed without JavaScript at 320 px: controls, chart text, source links, source values and native download parity.');
  }
  if (mode !== '--native') {
    await checkHydratedKeyboard();
    await checkPhonePrint();
    console.log('Hydrated fragment, keyboard selection, 390 px touch, demand handoff/Back and print passed.');
  }
} finally { await browser.close(); }
