import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { unzipSync } from 'fflate';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';
import { marketRegionPath, marketRegions } from '../src/data/marketRegions.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const formats = { pdf: 'PDF', xlsx: 'Excel', zip: 'ZIP' };
const expected = marketRegions.flatMap(region => Object.entries(formats).map(([format, label]) => {
  const path = marketRegionPath(region, format);
  return [path, path.split('/').at(-1), 'Download ' + region.name + ' research (' + label + ')'];
}));
const reports = root => root.locator('a[download][href^="/markets/"]');
const button = (root, name) => root.getByRole('button', { name, exact: true });
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });

async function checkLinks(page, root) {
  const links = reports(root);
  await links.first().waitFor();
  assert.equal(await links.count(), expected.length);
  assert.deepEqual(await links.evaluateAll(items => items.map(a =>
    [a.getAttribute('href'), a.download, a.getAttribute('aria-label')])), expected);
  assert.ok(await links.evaluateAll(items => items.every(a => {
    const box = a.getBoundingClientRect();
    return a.tabIndex >= 0 && box.height >= 44 && box.width >= 44 && box.left >= -1 && box.right <= innerWidth + 1 &&
      a.scrollWidth <= a.clientWidth + 1;
  })), 'Every regional file must be keyboard accessible and fit the viewport');
  const rows = root.locator('.gl-report-row');
  assert.deepEqual(await rows.locator('strong').allTextContents(), marketRegions.map(region => region.name));
  assert.ok(await rows.evaluateAll(items => items.every(row => {
    const buttons = [...row.querySelectorAll('a')].map(link => link.getBoundingClientRect());
    const labels = row.querySelectorAll('div > strong, div > span');
    return buttons.length === 3 && labels.length >= 2 && [...labels].every(label => {
      const range = document.createRange();
      range.selectNodeContents(label);
      const rects = [...range.getClientRects()];
      return rects.length > 0 && rects.every(rect => rect.left >= -1 && rect.right <= innerWidth + 1 &&
        buttons.every(box => rect.right <= box.left + 1 || rect.left >= box.right - 1 ||
          rect.bottom <= box.top + 1 || rect.top >= box.bottom - 1));
    });
  })), 'Region labels and city counts must fit without overlapping the file controls');
  assert.ok(await root.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
}

function checkArchive(bytes, region) {
  const files = unzipSync(bytes);
  const folders = releasedCities.filter(city => city.region === region).map(city => city.name + '/');
  const cityFiles = ['01 City guide.pdf', '02 City data.xlsx', '03 Test an offer.pdf',
    '04 Test results.xlsx', '05 Launch plan.pdf', '06 Launch tracker.xlsx'];
  const names = ['00 Start here.pdf', '01 Market brief.pdf', '02 Market tracker.xlsx',
    ...folders.flatMap(folder => [
      ...cityFiles.map(name => folder + name),
      ...[folder === 'New York City/' ? 'Finance' : 'Digital services', 'Retail', 'Food service']
        .flatMap(type => [' brief.pdf', ' tracker.xlsx'].map(suffix => folder + 'Opportunities/' + type + suffix)),
    ])];
  const paths = Object.keys(files);
  assert.deepEqual(paths.filter(path => !path.endsWith('/')).sort(), names.sort());
  assert.ok(paths.filter(path => path.endsWith('/')).every(path => folders.includes(path)));
  for (const name of names) {
    const signature = name.endsWith('.pdf') ? '%PDF-' : 'PK\x03\x04';
    assert.equal(Buffer.from(files[name].subarray(0, signature.length)).toString('latin1'), signature, name);
  }
  assert.ok(unzipSync(files['02 Market tracker.xlsx'])['xl/workbook.xml']);
}

async function checkDownload(page, root, activate, region, format) {
  const path = marketRegionPath(marketRegions.find(item => item.name === region), format);
  const link = root.locator('a[download][href="' + path + '"]');
  const [file] = await Promise.all([page.waitForEvent('download'), activate(link)]);
  assert.equal(file.suggestedFilename(), path.split('/').at(-1));
  assert.equal(await file.failure(), null);
  const bytes = await readFile(await file.path());
  const signature = format === 'pdf' ? '%PDF-' : 'PK\x03\x04';
  assert.equal(bytes.subarray(0, signature.length).toString('latin1'), signature);
  if (format === 'zip') checkArchive(bytes, region);
}

async function checkGlobe(mobile) {
  const context = await browser.newContext({
    viewport: { width: mobile ? 320 : 1280, height: 844 }, isMobile: mobile, hasTouch: mobile,
    reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: true,
  });
  try {
    context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 45000));
    await context.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.includes('webgl') ? null : get.call(this, type, ...args);
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const activate = el => mobile ? el.tap() : el.press('Enter');
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.locator('.canvas-globe a.globe-pin[data-show-label]').first().waitFor();
    const directory = page.locator('#gl-cities');
    const cities = directory.getByRole('navigation', { name: 'City guides', exact: true });
    const open = button(directory, 'Download research');
    const back = button(directory, 'Back to cities');
    async function restored() {
      await open.waitFor();
      await cities.waitFor();
      assert.equal(await cities.getByRole('link').count(), releasedCities.length);
      assert.equal(await reports(directory).first().isVisible(), false);
    }
    await activate(page.locator('#gl-cities > summary'));
    await restored();
    await activate(open);
    await back.waitFor();
    assert.equal(await cities.isVisible(), false);
    await checkLinks(page, directory.getByRole('group', { name: 'Market research by region', exact: true }));
    await checkDownload(page, directory, activate, 'World', 'pdf');
    await checkDownload(page, directory, activate, 'Asia', 'xlsx');
    await checkDownload(page, directory, activate, 'Africa', 'zip');
    await activate(back);
    await restored();
    await activate(open);
    await reports(directory).first().press('Escape');
    await restored();
    assert.equal(new URL(page.url()).pathname, '/');
    const guide = cityHubPath(mobile ? 'new-york' : 'tokyo');
    await activate(cities.locator('a[href="' + guide + '"]'));
    await page.waitForURL(base + guide);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}

try {
  await checkGlobe(true);
  await checkGlobe(false);
  const native = await browser.newContext({ javaScriptEnabled: false, acceptDownloads: true, viewport: { width: 320, height: 844 } });
  try {
    const page = await native.newPage();
    page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 45000));
    await page.goto(base);
    const cities = page.getByRole('navigation', { name: 'Browse cities', exact: true }).getByRole('link');
    assert.equal(await cities.count(), releasedCities.length);
    const summary = page.locator('details > summary').filter({ hasText: /^\s*Download research\s*$/ });
    await summary.waitFor();
    const last = await cities.last().boundingBox();
    assert.ok((await summary.boundingBox()).y >= last.y + last.height - 1);
    const jump = page.getByRole('link', { name: 'Skip to regional downloads', exact: true });
    assert.ok(await jump.evaluate(el => {
      const box = el.getBoundingClientRect();
      return box.top >= 0 && box.bottom <= innerHeight && box.height >= 44 && box.left >= 0 && box.right <= innerWidth;
    }), 'The native jump should be reachable before scrolling through city guides');
    await jump.press('Enter');
    await summary.and(page.locator(':focus')).waitFor();
    assert.equal(new URL(page.url()).hash, '#gl-research-downloads');
    const panel = summary.locator('..');
    if (!await panel.evaluate(el => el.open)) await page.keyboard.press('Enter');
    const files = panel.getByRole('group', { name: 'Market research by region', exact: true });
    await checkLinks(page, files);
    await page.keyboard.press('Tab');
    await files.getByRole('link', { name: 'Download World research (PDF)', exact: true }).and(page.locator(':focus')).waitFor();
    await checkDownload(page, files, () => page.keyboard.press('Enter'), 'World', 'pdf');
  } finally { await native.close(); }
  console.log('Globe regional files, World PDF, Asia Excel, Africa ZIP, Back, Escape, city routing and native downloads passed.');
} finally { await browser.close(); }
