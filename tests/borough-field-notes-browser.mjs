/** Verify borough URLs and text downloads against a running Flow preview. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const path = '/nyc/muslim-markets';
const canonical = 'https://flowworkshop.vercel.app' + path;
const layerNames = {
  finance: 'Islamic finance programs',
  households: 'Household context',
  schools: 'Halal school meals',
};
const boroughCodes = {
  Bronx: '36005',
  Brooklyn: '36047',
  Manhattan: '36061',
  Queens: '36081',
  'Staten Island': '36085',
};
const habibiSource = 'https://www.aisdg.com/initiatives/habibi-tech';
const museumTitle = 'Investing workshop at Bilalian Night';
const museumSources = [
  'https://queensmuseum.org/event/bilalian-night-at-the-museum/',
  'https://nsengaknight.com/2023/09/30/bilalian-night-at-the-museum/',
];
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

function map(page) {
  return page.getByRole('region', { name: 'Borough map', exact: true });
}

function profile(page) {
  return page.getByRole('region', { name: 'Selected borough details', exact: true });
}

function layerButton(page, layer, pressed) {
  return map(page).getByRole('group', { name: 'Map layer', exact: true })
    .getByRole('button', { name: layerNames[layer], exact: true, pressed });
}

function mapBorough(page, borough, pressed) {
  return map(page).getByRole('button', { name: new RegExp('^' + borough + '\\b'), pressed });
}

function schoolPin(page, borough) {
  return map(page).getByRole('button', { name: new RegExp(', halal school meal example in ' + borough + '$') });
}

function museumPin(page) {
  return map(page).getByRole('button', { name: museumTitle + ', September 23, 2023', exact: true });
}

async function hitCenter(control, action, trial = false) {
  const box = await control.boundingBox();
  assert.ok(box, 'A map control needs a visible hit target');
  await control[action]({ position: { x: box.width / 2, y: box.height / 2 }, trial });
}

async function expectMapCenters(page, layer, action) {
  for (const borough of Object.keys(boroughCodes)) {
    await hitCenter(mapBorough(page, borough), action, true);
    if (layer === 'schools') await hitCenter(schoolPin(page, borough), action, true);
  }
  if (layer === 'finance') {
    const pin = museumPin(page);
    await hitCenter(pin, action, true);
    const geometry = await pin.evaluate(button => {
      const box = button.getBoundingClientRect();
      const map = button.closest('.nyc-map-canvas');
      const canvas = map.getBoundingClientRect();
      const overlaps = [...map.querySelectorAll('button')].filter(other => {
        if (other === button) return false;
        const peer = other.getBoundingClientRect();
        return box.left < peer.right && box.right > peer.left && box.top < peer.bottom && box.bottom > peer.top;
      }).map(other => other.getAttribute('aria-label') || other.textContent);
      const inside = box.left >= canvas.left && box.right <= canvas.right && box.top >= canvas.top && box.bottom <= canvas.bottom;
      return { width: box.width, height: box.height, inside, overlaps };
    });
    assert.deepEqual(geometry, { width: 44, height: 44, inside: true, overlaps: [] });
  }
}

async function expectSelection(page, borough, layer, search) {
  await page.waitForURL(origin + path + search);
  await mapBorough(page, borough, true).waitFor();
  await layerButton(page, layer, true).waitFor();
  await profile(page).getByRole('heading', { name: borough, exact: true, level: 2 }).waitFor();
  await page.getByRole('region', { name: 'Compare the NYC boroughs', exact: true })
    .getByRole('button', { name: borough, exact: true, pressed: true }).waitFor();
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), canonical);
  assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), canonical);
}

async function downloadText(page, button, filename, activate) {
  const [download] = await Promise.all([page.waitForEvent('download'), activate(button)]);
  assert.equal(download.suggestedFilename(), filename);
  assert.equal(await download.failure(), null);
  return readFile(await download.path(), 'utf8');
}

async function withPage(options, exercise) {
  const context = await browser.newContext({ ...options, acceptDownloads: true, serviceWorkers: 'block' });
  try {
    await context.route('**/*', route => {
      const request = route.request();
      return new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(15_000);
    page.setDefaultNavigationTimeout(45_000);
    await exercise(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

try {
  let recipientUrl;
  let queensText;
  await withPage({ viewport: { width: 1440, height: 960 } }, async page => {
    await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    await expectSelection(page, 'Manhattan', 'finance', '');
    await expectMapCenters(page, 'finance', 'click');

    const citywide = page.getByRole('link', { name: 'Download citywide brief', exact: true });
    const citywideBefore = await downloadText(page, citywide, 'flow-nyc-muslim-markets.txt', button => button.press('Enter'));

    const queens = mapBorough(page, 'Queens');
    await queens.press('Enter');
    await expectSelection(page, 'Queens', 'finance', '?borough=queens');
    assert.equal(await queens.evaluate(el => el === document.activeElement), true);

    const households = layerButton(page, 'households');
    await households.press('Space');
    await expectSelection(page, 'Queens', 'households', '?borough=queens&layer=households');
    assert.equal(await households.evaluate(el => el === document.activeElement), true);
    recipientUrl = page.url();

    await page.goBack();
    await expectSelection(page, 'Queens', 'finance', '?borough=queens');
    await page.goBack();
    await expectSelection(page, 'Manhattan', 'finance', '');
    await page.goForward();
    await expectSelection(page, 'Queens', 'finance', '?borough=queens');
    await page.goForward();
    await expectSelection(page, 'Queens', 'households', '?borough=queens&layer=households');

    const note = profile(page).getByRole('link', { name: 'Download Queens notes', exact: true });
    queensText = await downloadText(page, note, 'flow-nyc-queens-households.txt', button => button.press('Enter'));
    assert.equal(await note.getAttribute('href'), path + '/field-notes/flow-nyc-queens-households.txt');
    const read = profile(page).locator('summary').filter({ hasText: 'Read or copy text' });
    await read.press('Enter');
    const textBox = profile(page).getByRole('textbox', { name: 'Queens notes text', exact: true });
    await textBox.focus();
    assert.equal(await textBox.inputValue(), queensText);
    assert.ok(await textBox.evaluate(el => el.readOnly && el.selectionStart === 0 && el.selectionEnd === el.value.length));
    assert.match(queensText, /Queens/);
    assert.match(queensText, /household income/i);
    assert.match(queensText, /broadband/i);
    assert.match(queensText, /(?:all|total) households/i);
    assert.match(queensText, /2025 ACS 1-year/i);
    assert.match(queensText, /90% margins? of error/i);
    assert.match(queensText, /Queens County \(36081\)/);
    assert.match(queensText, /https:\/\/www2\.census\.gov\/[^\s]*b19013\.dat/i);
    assert.match(queensText, /https:\/\/www2\.census\.gov\/[^\s]*b28002\.dat/i);
    assert.ok(queensText.includes(canonical + '?borough=queens&layer=households'), 'Borough notes should include the matching public view');
    for (const [borough, code] of Object.entries(boroughCodes)) {
      assert.ok(citywideBefore.includes(`${borough} (${code})`), 'Citywide brief must include ' + borough);
      if (borough !== 'Queens') assert.ok(!queensText.includes(`(${code})`), 'Queens notes must exclude other borough rows');
    }
    assert.match(citywideBefore, /Housing finance at the Habibi Tech Summit/);
    assert.ok(citywideBefore.includes(habibiSource));
    const citywideAfter = await downloadText(page, citywide, 'flow-nyc-muslim-markets.txt', button => button.press('Enter'));
    assert.equal(citywideAfter, citywideBefore);

    await layerButton(page, 'schools').press('Enter');
    await expectSelection(page, 'Queens', 'schools', '?borough=queens&layer=schools');
    assert.equal(await textBox.count(), 0);
    assert.equal(await note.getAttribute('href'), path + '/field-notes/flow-nyc-queens-schools.txt');
    await expectMapCenters(page, 'schools', 'click');
  });
  console.log('Desktop keyboard selection, history, and actual selected and citywide downloads passed.');

  const width = Number(process.env.FLOW_MOBILE_WIDTH || 390);
  await withPage({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, async page => {
    await page.goto(recipientUrl, { waitUntil: 'domcontentloaded' });
    await expectSelection(page, 'Queens', 'households', '?borough=queens&layer=households');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectSelection(page, 'Queens', 'households', '?borough=queens&layer=households');
    assert.ok(await page.evaluate(viewport => document.documentElement.scrollWidth <= viewport + 1, width), 'Mobile view must fit its viewport');
    await map(page).getByRole('button', { name: 'Read Queens details', exact: true }).tap();
    assert.equal(await profile(page).getByRole('heading', { name: 'Queens', exact: true }).evaluate(el => el === document.activeElement), true);
    await profile(page).getByRole('heading', { name: 'Household income and broadband', exact: true }).waitFor();
    const note = profile(page).getByRole('link', { name: 'Download Queens notes', exact: true });
    assert.equal(await downloadText(page, note, 'flow-nyc-queens-households.txt', button => button.tap()), queensText);

    await layerButton(page, 'schools').tap();
    await expectSelection(page, 'Queens', 'schools', '?borough=queens&layer=schools');
    await expectMapCenters(page, 'schools', 'tap');
    await hitCenter(mapBorough(page, 'Bronx'), 'tap');
    await expectSelection(page, 'Bronx', 'schools', '?borough=bronx&layer=schools');
    await hitCenter(schoolPin(page, 'Brooklyn'), 'tap');
    await expectSelection(page, 'Brooklyn', 'schools', '?borough=brooklyn&layer=schools');
    const schoolMenu = profile(page).getByRole('link', { name: /^Ralph A\. Fabrizio School meal/ });
    assert.equal(await schoolMenu.getAttribute('href'), 'https://www.schools.nyc.gov/schools/K170');

    await layerButton(page, 'finance').tap();
    await expectSelection(page, 'Brooklyn', 'finance', '?borough=brooklyn');
    await expectMapCenters(page, 'finance', 'tap');
    await profile(page).getByRole('heading', { name: 'Housing finance at the Habibi Tech Summit', exact: true }).waitFor();
    assert.equal(await profile(page).getByRole('link', { name: /Habibi Tech Summit 2025 proceedings recap/ }).getAttribute('href'), habibiSource);

    const ifn = map(page).getByRole('button', { name: /^IFN Investor Americas Forum, / });
    const ifnHeading = profile(page).getByRole('heading', { name: 'IFN Investor Americas Forum', exact: true });
    const baruchHeading = profile(page).getByRole('heading', { name: 'Baruch Islamic Finance Conference', exact: true });
    await hitCenter(ifn, 'tap');
    await expectSelection(page, 'Manhattan', 'finance', '');
    await page.waitForFunction(() => document.activeElement?.textContent.trim() === 'IFN Investor Americas Forum');
    await hitCenter(map(page).getByRole('button', { name: /^Baruch Islamic Finance Conference, / }), 'tap');
    await expectSelection(page, 'Manhattan', 'finance', '');
    await page.waitForFunction(() => document.activeElement?.textContent.trim() === 'Baruch Islamic Finance Conference');
    await layerButton(page, 'households').tap();
    await expectSelection(page, 'Manhattan', 'households', '?layer=households');
    await ifn.waitFor({ state: 'detached' });
    await ifnHeading.waitFor({ state: 'detached' });
    await baruchHeading.waitFor({ state: 'detached' });
    await layerButton(page, 'finance').tap();
    await expectSelection(page, 'Manhattan', 'finance', '');
    assert.equal(await baruchHeading.evaluate(el => el === document.activeElement), false);

    await hitCenter(museumPin(page), 'tap');
    await expectSelection(page, 'Queens', 'finance', '?borough=queens');
    await page.waitForFunction(title => document.activeElement?.textContent.trim() === title, museumTitle);
    const museumCard = profile(page).getByRole('heading', { name: museumTitle, exact: true }).locator('..');
    const financeDownload = profile(page).getByRole('link', { name: 'Download Queens notes', exact: true });
    const financeText = await downloadText(page, financeDownload, 'flow-nyc-queens-finance.txt', button => button.tap());
    assert.match(financeText, /2 documented programs in this atlas/);
    for (const source of museumSources) {
      assert.equal(await museumCard.locator('a[href="' + source + '"]').count(), 1);
      assert.ok(financeText.includes(source));
    }

    for (const [input, borough, layer, output] of [
      ['?borough=unknown&layer=missing', 'Manhattan', 'finance', ''],
      ['?borough=queens&layer=missing', 'Queens', 'finance', '?borough=queens'],
      ['?borough=unknown&layer=households', 'Manhattan', 'households', '?layer=households'],
    ]) {
      await page.goto(origin + path + input, { waitUntil: 'domcontentloaded' });
      await expectSelection(page, borough, layer, output);
    }
  });
  console.log(`Mobile (${width}px) recipient URL, reload, touch controls and venue pins, source, and invalid query defaults passed.`);
} finally {
  await browser.close();
}
