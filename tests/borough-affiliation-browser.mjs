/** Verify the displayed affiliation benchmark and shareable borough notes in Chromium. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { NYC_MAP_BOROUGHS } from '../src/features/nyc/mapGeometry.ts';
import { queensLanguageAccess } from '../src/features/nyc/queensLanguageAccess.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:5173').origin;
const path = '/nyc/muslim-markets';
const canonical = 'https://flowworkshop.vercel.app' + path;
const article = 'https://prri.org/spotlight/mapping-new-york-citys-religious-landscape-after-a-historic-mayoral-race/';
const publisherMap = 'https://datawrapper.dwcdn.net/MvP8j/1/';
const boroughs = [
  { name: 'Bronx', id: 'bronx', fips: '36005', result: 'Below' },
  { name: 'Brooklyn', id: 'brooklyn', fips: '36047', result: 'Above' },
  { name: 'Manhattan', id: 'manhattan', fips: '36061', result: 'Below' },
  { name: 'Queens', id: 'queens', fips: '36081', result: 'Above' },
  { name: 'Staten Island', id: 'staten-island', fips: '36085', result: 'Below' },
];
const queens = boroughs[3];
const bronx = boroughs[0];
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

const address = (borough, layer = 'affiliation') => `${origin}${path}?borough=${borough.id}&layer=${layer}`;
const map = page => page.getByRole('region', { name: 'Borough map', exact: true });
const profile = page => page.getByRole('region', { name: 'Selected borough details', exact: true });
const table = page => page.getByRole('region', { name: 'Compare the NYC boroughs', exact: true });
const mapLabel = (page, borough, pressed) => map(page).getByRole('button', {
  name: new RegExp(`^${borough.name}\\s*${borough.result} 3%$`), pressed,
});

async function expectSelection(page, borough) {
  await page.waitForURL(address(borough));
  await map(page).getByRole('button', { name: 'Muslim affiliation', exact: true, pressed: true }).waitFor();
  await mapLabel(page, borough, true).waitFor();
  await table(page).getByRole('button', { name: borough.name, exact: true, pressed: true }).waitFor();
  await profile(page).getByRole('heading', { name: borough.name, exact: true, level: 2 }).waitFor();
  await profile(page).getByRole('status').filter({ hasText: `${borough.name} · Muslim affiliation` }).waitFor();
  const note = await profile(page).innerText();
  assert.match(note, new RegExp(`${borough.name} was ${borough.result.toLowerCase()} the citywide estimate of 3%`));
  assert.match(note, /surveys from 2014 through 2023/i);
  assert.match(note, /uncertaint/i);
  assert.match(note, /requires a separate customer test/i);
  assert.doesNotMatch(note, /NAICS|Halal school menus|Household income and broadband|General employment/i);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), canonical);
}

async function expectRelatedViews(page, borough) {
  const legend = await map(page).locator('.nyc-map-note').innerText();
  assert.match(legend, /PRRI.*3%.*NYC adults.*2023/i);
  assert.match(legend, /above or below the city figure/i);
  assert.doesNotMatch(legend, /finance programs|income|restaurants|all ages/i);
  await table(page).getByRole('columnheader', { name: 'Compared with 3% citywide', exact: true }).waitFor();
  assert.equal(await table(page).getByRole('row').count(), 6);

  const land = map(page).getByRole('img', { name: 'Land boundaries for the five New York City boroughs' });
  await land.scrollIntoViewIfNeeded();
  const paths = await land.locator('path').evaluateAll(nodes => nodes.map(node => ({
    path: node.getAttribute('d'), shade: node.dataset.shade, selected: node.dataset.selected, fill: getComputedStyle(node).fill,
  })));
  assert.equal(paths.length, boroughs.length);
  const fills = new Map();
  for (const item of boroughs) {
    const shape = paths.find(candidate => candidate.path === NYC_MAP_BOROUGHS[item.fips].path);
    assert.ok(shape, 'Missing mapped boundary for ' + item.name);
    assert.equal(shape.shade, item.result === 'Above' ? '4' : '1', item.name + ' shade');
    assert.equal(shape.selected, String(item.id === borough.id));
    if (fills.has(item.result)) assert.equal(shape.fill, fills.get(item.result));
    fills.set(item.result, shape.fill);
    const row = table(page).getByRole('row').filter({ has: page.getByRole('button', { name: item.name, exact: true }) });
    await row.getByRole('cell', { name: item.result, exact: true }).waitFor();
    const label = mapLabel(page, item, item.id === borough.id);
    await label.waitFor();
    assert.equal(await label.evaluate(el => {
      const bounds = el.getBoundingClientRect();
      const map = el.closest('.nyc-map-canvas').getBoundingClientRect();
      const center = document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
      return bounds.left >= map.left - 1 && bounds.right <= map.right + 1 &&
        bounds.top >= map.top - 1 && bounds.bottom <= map.bottom + 1 && el.contains(center);
    }), true, item.name + ' map label must be visible and reachable');
  }
  assert.notEqual(fills.get('Above'), fills.get('Below'), 'The benchmark categories must render distinct fills');
}

try {
  for (const width of [320, 1440]) {
    const mobile = width === 320;
    const context = await browser.newContext({
      viewport: { width, height: 844 }, isMobile: mobile, hasTouch: mobile, acceptDownloads: true,
      serviceWorkers: 'block', reducedMotion: 'reduce',
    });
    try {
      await context.route('**/*', route => {
        const request = route.request();
        return new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort();
      });
      const page = await context.newPage();
      const errors = [];
      page.setDefaultTimeout(30_000);
      page.setDefaultNavigationTimeout(45_000);
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(address(queens), { waitUntil: 'domcontentloaded' });
      await expectSelection(page, queens);
      await expectRelatedViews(page, queens);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expectSelection(page, queens);
      assert.ok(await page.evaluate(viewport => document.documentElement.scrollWidth <= viewport + 1, width), 'Atlas must fit the viewport');

      const original = profile(page).getByRole('link', { name: 'PRRI’s NYC religious-landscape estimates', exact: true });
      const originalMap = profile(page).getByRole('link', { name: 'PRRI’s Muslim affiliation map', exact: true });
      assert.equal(await original.getAttribute('href'), article);
      assert.equal(await originalMap.getAttribute('href'), publisherMap);
      const disclosure = profile(page).locator('details').filter({ has: page.getByText(queensLanguageAccess.title, { exact: true }) });
      const surveyToggle = disclosure.locator('summary');
      assert.equal(await disclosure.getAttribute('open'), null);
      assert.ok(await profile(page).getByRole('link', { name: 'Run the one-question screening test' }).isVisible());
      if (mobile) await surveyToggle.tap(); else await surveyToggle.press('Enter');
      await disclosure.getByText(queensLanguageAccess.finding, { exact: true }).waitFor();
      for (const source of queensLanguageAccess.sources) {
        assert.equal(await disclosure.getByRole('link', { name: source.title }).getAttribute('href'), source.url);
      }
      assert.ok(await page.evaluate(viewport => document.documentElement.scrollWidth <= viewport + 1, width));
      const noteButton = profile(page).getByRole('link', { name: 'Download Queens notes (PDF)', exact: true });
      const [download] = await Promise.all([page.waitForEvent('download'), mobile ? noteButton.tap() : noteButton.press('Enter')]);
      assert.equal(download.suggestedFilename(), 'flow-nyc-queens-affiliation.pdf');
      const pdf = (await readFile(await download.path())).toString('latin1');
      assert.ok(pdf.startsWith('%PDF-'));
      for (const url of [article, publisherMap, canonical + '?borough=queens&layer=affiliation']) {
        assert.ok(pdf.includes('/URI (' + url + ')'));
      }
      await profile(page).locator('summary').filter({ hasText: 'Read or copy text' }).click();
      const text = await profile(page).getByRole('textbox', { name: 'Queens notes text' }).inputValue();
      assert.match(text, /Queens County \(36081\)[\s\S]*Queens was above the citywide estimate of 3%/);
      assert.match(text, /surveys from 2014 through 2023[\s\S]*uncertainty/i);
      assert.ok(text.includes(article) && text.includes(publisherMap));
      for (const field of [queensLanguageAccess.period, queensLanguageAccess.finding, ...queensLanguageAccess.sources.map(source => source.url)]) {
        assert.ok(text.includes(field));
      }
      assert.ok(text.includes(canonical + '?borough=queens&layer=affiliation'));

      const change = mapLabel(page, bronx);
      await change.press('Enter');
      await expectSelection(page, bronx);
      assert.equal(await surveyToggle.count(), 0);
      assert.equal(await change.evaluate(el => el === document.activeElement), true);
      await page.goBack();
      await expectSelection(page, queens);
      await page.goForward();
      await expectSelection(page, bronx);
      await expectRelatedViews(page, bronx);
      assert.deepEqual(errors, []);
      console.log(`${width}px affiliation labels, map fills, live status, source links, notes download, keyboard and history passed.`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
