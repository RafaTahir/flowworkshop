// Run against Vite preview, or set FLOW_TEST_URL and FLOW_FIELD_LIVE=1 for production.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import ExcelJS from 'exceljs';
import { fieldLink } from '../src/features/cities/localMarkets/fieldData.ts';
import { markets } from '../src/features/cities/localMarkets/data.ts';

const api = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const webkit = process.env.FLOW_ENGINE === 'webkit';
const live = process.env.FLOW_FIELD_LIVE === '1';
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await (webkit ? api.webkit.launch() : api.chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL }));
const errors = [];
const day = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
const city = 'new-york';
const ny = { city, first: 2, second: 0 };
const path = fieldLink(ny).replace('&field=1', '');
const phone = { width: webkit ? 320 : 375, height: webkit ? 690 : 812 };
let page;
try {
  page = await browser.newPage({
    viewport: phone, hasTouch: true, isMobile: true, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 45000));
  page.on('pageerror', err => errors.push(err.message));
  const dialog = page.locator('dialog.ft-dialog[open]');
  const button = name => dialog.getByRole('button', { name, exact: true });
  const tap = async name => button(name).tap();
  const screen = async name => {
    if (process.env.FLOW_FIELD_SCREEN) await page.screenshot({ path: process.env.FLOW_FIELD_SCREEN + '-' + name + '.png' });
  };
  const fits = async () => {
    const overflow = await dialog.evaluate(el => {
      const nodes = [el, ...el.querySelectorAll('.ft-body,button,.ft-line,.ft-cols,.ft-tiles,.ft-sites,.ft-keypad,.ft-site-link')];
      return nodes.filter(node => node.scrollWidth > node.clientWidth + 1 ||
        (node.matches('button,.ft-site-link') && node.getBoundingClientRect().height < 43.99)).map(node => node.outerHTML.slice(0, 120));
    });
    assert.deepEqual(overflow, []);
  };
  const apiCalls = [];
  page.on('request', req => {
    const url = new URL(req.url());
    if (url.origin === origin && url.pathname.startsWith('/api/')) apiCalls.push([req.method(), url.pathname + url.search]);
  });
  let tries = 0;
  if (!live) {
    await page.route('**/api/city-observations', route => route.fulfill({ json: { observations: {} } }));
    await page.route('**/api/nyc-entries', route => {
      if (!tries++) return route.fulfill({ status: 503, json: {} });
      return route.fulfill({ json: {
        day, sites: markets[city].places.map(([name, lat, lon], i) => ({
          name: i === 2 ? 'Prince St' : i === 0 ? 'Brooklyn Bridge–City Hall / Chambers St' : name, lat, lon, count: 10700 + i,
        })).reverse(),
      } });
    });
    await page.route('**/api/auckland-footfall', route => route.fulfill({ json: {
      asOf: new Date(Date.now() - 3600000).toISOString(), sites: [
        { name: 'Queen St', count: 77, lat: -36.848899, lon: 174.76541 },
        { name: 'Unknown location', count: 0 },
      ],
    } }));
    await page.route('**/api/sf-meter-payments', route => route.fulfill({ json: {
      day, sites: [{ name: '600 block, Valencia Street', count: 37, amount: 152.65, lat: 37.762441, lon: -122.421647 }],
    } }));
  }
  await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
  const launch = page.locator('.nm-field-open');
  await launch.waitFor();
  assert.ok(!apiCalls.some(([, p]) => p.includes('nyc-entries')));
  await screen('map');
  await launch.tap();
  await button('Start SoHo').waitFor();
  if (!live) await tap('Retry');
  await dialog.locator('.ft-reading').first().waitFor();
  assert.match(await dialog.locator('.ft-reading').first().innerText(), /Prince St/);
  const siteLinks = dialog.locator('.ft-site-link');
  assert.equal(await siteLinks.count(), 2);
  assert.match(await siteLinks.first().getAttribute('aria-label'), /^Prince St, view map/);
  await fits();
  await screen('start');
  await tap('Change SoHo');
  await tap('East Village');
  assert.match(page.url(), /east-village--chinatown/);
  await tap('Change East Village');
  await tap('SoHo');
  assert.equal(page.url(), origin + path);
  await tap('Start SoHo');
  assert.ok(await button('Add one buyer').isDisabled());
  for (let i = 0; i < 5; i++) await tap('Add one person');
  await tap('Undo person');
  await tap('Add one buyer');
  await tap('Undo sale');
  await tap('Add one buyer');
  assert.match(await dialog.locator('.ft-rate').innerText(), /^25%/);
  await fits();
  await screen('count');
  await tap('Pause timer');
  const elapsed = await dialog.locator('.ft-clock').innerText();
  assert.ok(await button('Add one person').isDisabled());
  assert.ok(await button('Undo sale').isDisabled());
  await fits();
  await screen('paused');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await launch.tap();
  await button('Resume timer').waitFor();
  assert.equal(await dialog.locator('.ft-visitors b').innerText(), '4');
  assert.ok(await button('Add one buyer').isDisabled());
  await page.waitForTimeout(1250);
  assert.equal(await dialog.locator('.ft-clock').innerText(), elapsed);
  await tap('Resume timer');
  assert.ok(await button('Add one person').isEnabled());
  await tap('Finish count');
  await tap('Resume count');
  await tap('Finish count');
  for (const digit of ['1', '2', '.', '6', 'Delete digit', '5', '0']) await tap(digit);
  assert.equal(await dialog.locator('output').innerText(), 'USD 12.50');
  await fits();
  await screen('sales');
  await tap('Save test');
  await tap('Start Chinatown');
  await tap('Add one person');
  await tap('Add one buyer');
  await tap('Finish count');
  await tap('Save test');
  const results = dialog.locator('.ft-measure strong');
  assert.deepEqual(await results.allTextContents(), ['25%', '100%', '4', '1', '1', '1', 'USD 12.50', 'Incomplete']);
  await tap('Per hour');
  assert.equal(await button('Per hour').getAttribute('aria-pressed'), 'true');
  assert.deepEqual((await results.allTextContents()).slice(0, 2), ['25%', '100%']);
  const hourly = dialog.getByRole('group', { name: 'Foot traffic / hr', exact: true });
  assert.match(await hourly.locator('strong').first().innerText(), /\d/);
  assert.equal(await results.last().innerText(), 'Incomplete');
  assert.ok(await dialog.getByRole('group', { name: 'Conversion', exact: true }).locator('i').first().evaluate(
    el => el.style.width === '25%',
  ));
  await fits();
  await screen('hourly');
  await tap('Totals');
  assert.equal(await results.nth(2).innerText(), '4');
  await tap('Add sales total');
  await tap('8');
  await tap('Update total');
  for (const choice of ['Today', '7 days', 'All']) {
    await tap(choice);
    assert.equal(await results.last().innerText(), 'USD 8.00');
  }
  await screen('results');
  for (const width of [320, 375, 768, 1280]) {
    await page.setViewportSize({ width, height: 810 });
    await fits();
  }
  await page.setViewportSize(phone);
  const [file] = await Promise.all([page.waitForEvent('download'), tap('Export results to Excel')]);
  assert.equal(file.suggestedFilename(), 'flow-new-york-soho--chinatown-field-tests.xlsx');
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await readFile(await file.path()));
  const hours = book.getWorksheet('Per hour');
  assert.ok(hours.getCell('D6').result > 0);
  assert.match(hours.getCell('F6').formula, /Results!H6/);
  const log = book.getWorksheet('Sessions');
  assert.equal(log.getCell('J5').value, 'Paused minutes');
  assert.ok(log.getCell('J6').value > 1000 / 60000);
  const sessions = log.getSheetValues().filter(row => ['SoHo', 'Chinatown'].includes(row?.[1]));
  assert.deepEqual(sessions.map(r => [r[1], r[5], r[6], r[7].result, r[8]]), [['SoHo', 4, 1, 0.25, 12.5], ['Chinatown', 1, 1, 1, 8]]);
  assert.ok(!apiCalls.some(([method, p]) => method !== 'GET' || p.includes('?')), JSON.stringify(apiCalls));
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(page.url(), origin + path);
  await page.goto(origin + '/#/saved', { waitUntil: 'domcontentloaded' });
  const saved = page.locator('.fe-field-tests a');
  await saved.waitFor();
  assert.equal(await saved.count(), 1);
  assert.ok([fieldLink(ny), fieldLink({ ...ny, first: 0, second: 2 })].includes(await saved.getAttribute('href')));
  await saved.tap();
  await dialog.locator('.ft-results').waitFor();
  await tap('Delete SoHo test');
  await tap('Keep test');
  await tap('Delete SoHo test');
  await tap('Delete permanently');
  assert.equal(await dialog.locator('.ft-history li').count(), 1);
  await tap('Close field test');
  assert.ok(!page.url().includes('field='));
  for (const market of ['auckland', 'san-francisco', 'berlin', 'tokyo']) {
    if (!live && market === 'berlin') await page.route('**/api/berlin-footfall', route => route.fulfill({ json: {
      asOf: new Date(Date.now() - 24 * 3600000).toISOString(), sites: [
        { name: 'Berlin sensor', count: 88, lat: 52.503082, lon: 13.36568 },
      ],
    } }));
    await page.goto(origin + fieldLink({ city: market, first: 0, second: 1 }), { waitUntil: 'domcontentloaded' });
    await dialog.waitFor();
    if (market !== 'tokyo') {
      await dialog.locator('.ft-reading').first().waitFor();
      const context = await dialog.locator('.ft-public').innerText();
      if (market === 'san-francisco') {
        assert.match(context, live ? /paid/ : /\$152.65 paid/);
        assert.equal(await siteLinks.count(), 0);
      } else {
        assert.match(context, /CC BY 4.0/);
        assert.equal(await siteLinks.count(), live ? 3 : 1);
        if (!live) {
          const coords = market === 'auckland' ? '-36.848899&mlon=174.76541' : '52.503082&mlon=13.36568';
          assert.equal(new URL(await siteLinks.first().getAttribute('href')).search, '?mlat=' + coords);
        }
      }
      if (live) console.log(market, context.split('\n').slice(0, 6).join(' '));
      await fits();
      continue;
    }
    assert.equal(await dialog.locator('.ft-public').count(), 0);
    await dialog.locator('.ft-sites button').nth(1).tap();
    await tap('Add one person');
    await tap('Add one buyer');
    await tap('Finish count');
    await tap('00');
    await tap('9');
    assert.equal(await dialog.locator('output').innerText(), 'JPY 9');
    await tap('Resume count');
    await tap('Discard');
    await tap('Delete permanently');
    await dialog.locator('.ft-sites').waitFor();
  }
  if (!live) {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('Simulated storage failure'); } });
    });
    await page.goto(origin + fieldLink(ny), { waitUntil: 'domcontentloaded' });
    await tap('Start SoHo');
    await tap('Add one person');
    await tap('Finish count');
    await tap('Save test');
    assert.match(await dialog.locator('.ft-alert').innerText(), /can’t save/);
    assert.equal(await results.first().innerText(), '0%');
  }
  assert.deepEqual(errors, []);
  console.log('Field tests passed with touch, resume, undo, edit, compare, Excel, privacy, Saved work, delete and public activity.');
} catch (error) {
  console.error('Page:', page?.url(), 'Errors:', errors, 'Dialog:', await page?.locator('.ft-dialog').allTextContents());
  throw error;
} finally { await browser.close(); }
