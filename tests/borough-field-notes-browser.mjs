/** Verify borough URLs, selected PDF downloads and accessible text against a running Flow preview. */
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
const schoolCounts = { Bronx: 6, Brooklyn: 8, Manhattan: 6, Queens: 8, 'Staten Island': 2 };
const schoolRoster = 'https://pwsblobprd.schools.nyc/prd-pws/docs/default-source/school-menus/summer2024halal.pdf#page=1';
const summerProgram = 'https://www.schools.nyc.gov/school-life/summer-101';
const schoolPeriod = 'June 29–September 4, 2026';
const queensSchoolDate = 'One Queens location was listed only through August 21, 2026.';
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

async function readReport(page, button, filename, activate) {
  const [download] = await Promise.all([page.waitForEvent('download'), activate(button)]);
  assert.equal(download.suggestedFilename(), filename);
  assert.equal(await download.failure(), null);
  const bytes = await readFile(await download.path());
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  const pdf = bytes.toString('latin1');
  const citywide = filename === 'flow-nyc-muslim-markets.pdf';
  if (citywide) assert.match(pdf, /\/Type \/Outlines/);
  else assert.ok((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length <= 2);
  const url = new URL(await button.getAttribute('href'), page.url());
  assert.equal(url.pathname.split('/').at(-1), filename);
  url.pathname = url.pathname.replace(/\.pdf$/, '.txt');
  const text = await page.request.get(url.href);
  assert.equal(text.status(), 200);
  const brief = (await text.text()).replaceAll('\r\n', '\n');
  for (const link of new Set(brief.match(/https?:\/\/\S+/g))) {
    const literal = link.replace(/[()\\]/g, character => '\\' + character);
    assert.ok(pdf.includes('/URI (' + literal + ')'), link);
  }
  return brief;
}

async function checkSchoolCounts(page, table) {
  await table.waitFor();
  assert.ok((await table.locator('caption').innerText()).includes(schoolPeriod));
  for (const [borough, count] of Object.entries(schoolCounts)) {
    const row = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: borough, exact: true }) });
    assert.equal(await row.getByRole('cell').first().innerText(), String(count));
  }
}

async function checkLiveSchoolCounts(page) {
  const table = page.getByRole('region', { name: 'Compare the NYC boroughs', exact: true }).getByRole('table');
  await table.getByRole('columnheader', { name: 'Summer halal meal sites', exact: true }).waitFor();
  await table.getByRole('columnheader', { name: 'School-year menu example', exact: true }).waitFor();
  await checkSchoolCounts(page, table);
  for (const [borough, count] of Object.entries(schoolCounts)) {
    const label = map(page).getByRole('button', { name: `${borough}, ${count} listed summer halal meal locations`, exact: true });
    await label.waitFor();
    assert.match(await label.innerText(), new RegExp(`\\b${count} sites\\b`));
  }
}

function checkSchoolNote(text, borough) {
  assert.ok(text.includes(`${schoolCounts[borough]} listed summer halal meal locations`));
  assert.ok(text.includes(schoolPeriod));
  assert.ok(text.includes(schoolRoster) && text.includes(summerProgram));
  assert.match(text, /roster describes historical service locations/i);
  assert.match(text, /meal uptake, order sizes and participants’ religious affiliation require separate evidence/i);
  assert.equal(text.includes(queensSchoolDate), borough === 'Queens');
  for (const [name, code] of Object.entries(boroughCodes)) assert.equal(text.includes(`(${code})`), name === borough);
  const slug = borough.toLowerCase().replaceAll(' ', '-');
  assert.ok(text.includes(canonical + `?borough=${slug}&layer=schools`));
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
    page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 15_000);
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
  let queensSchoolText;
  await withPage({ viewport: { width: 1440, height: 960 } }, async page => {
    await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    await expectSelection(page, 'Manhattan', 'finance', '');
    await expectMapCenters(page, 'finance', 'click');

    const citywide = page.getByRole('link', { name: 'Download citywide brief (PDF)', exact: true });
    const citywideBefore = await readReport(page, citywide, 'flow-nyc-muslim-markets.pdf', button => button.press('Enter'));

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

    const note = profile(page).getByRole('link', { name: 'Download Queens notes (PDF)', exact: true });
    queensText = await readReport(page, note, 'flow-nyc-queens-households.pdf', button => button.press('Enter'));
    assert.equal(await note.getAttribute('href'), path + '/field-notes/flow-nyc-queens-households.pdf');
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
    assert.ok(citywideBefore.includes(schoolRoster));
    const citywideAfter = await readReport(page, citywide, 'flow-nyc-muslim-markets.pdf', button => button.press('Enter'));
    assert.equal(citywideAfter, citywideBefore);

    await layerButton(page, 'schools').press('Enter');
    await expectSelection(page, 'Queens', 'schools', '?borough=queens&layer=schools');
    assert.equal(await textBox.count(), 0);
    assert.equal(await note.getAttribute('href'), path + '/field-notes/flow-nyc-queens-schools.pdf');
    await checkLiveSchoolCounts(page);
    await profile(page).getByText(queensSchoolDate, { exact: true }).waitFor();
    queensSchoolText = await readReport(page, note, 'flow-nyc-queens-schools.pdf', button => button.press('Enter'));
    checkSchoolNote(queensSchoolText, 'Queens');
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
    const note = profile(page).getByRole('link', { name: 'Download Queens notes (PDF)', exact: true });
    assert.equal(await readReport(page, note, 'flow-nyc-queens-households.pdf', button => button.tap()), queensText);

    await layerButton(page, 'schools').tap();
    await expectSelection(page, 'Queens', 'schools', '?borough=queens&layer=schools');
    await checkLiveSchoolCounts(page);
    await expectMapCenters(page, 'schools', 'tap');
    await hitCenter(mapBorough(page, 'Bronx'), 'tap');
    await expectSelection(page, 'Bronx', 'schools', '?borough=bronx&layer=schools');
    await profile(page).getByText('6 listed summer halal meal locations', { exact: true }).waitFor();
    await hitCenter(schoolPin(page, 'Brooklyn'), 'tap');
    await expectSelection(page, 'Brooklyn', 'schools', '?borough=brooklyn&layer=schools');
    const schoolMenu = profile(page).getByRole('link', { name: /^Ralph A\. Fabrizio School meal/ });
    assert.equal(await schoolMenu.getAttribute('href'), 'https://www.schools.nyc.gov/schools/K170');
    await profile(page).getByText('8 listed summer halal meal locations', { exact: true }).waitFor();
    assert.equal(await profile(page).getByText(queensSchoolDate, { exact: true }).count(), 0);
    assert.equal(await profile(page).getByRole('link', { name: 'Explore City buyers', exact: true }).getAttribute('href'), '/nyc/city-buyers');
    const brooklynNotes = profile(page).getByRole('link', { name: 'Download Brooklyn notes (PDF)', exact: true });
    const brooklynSchoolText = await readReport(page, brooklynNotes, 'flow-nyc-brooklyn-schools.pdf', button => button.tap());
    checkSchoolNote(brooklynSchoolText, 'Brooklyn');
    assert.match(brooklynSchoolText, /Kings County \(36047\)/);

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
    const financeDownload = profile(page).getByRole('link', { name: 'Download Queens notes (PDF)', exact: true });
    const financeText = await readReport(page, financeDownload, 'flow-nyc-queens-finance.pdf', button => button.tap());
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

  await withPage({ viewport: { width: 320, height: 844 }, javaScriptEnabled: false }, async page => {
    const response = await page.goto(origin + path + '?layer=schools#summer-halal-meal-locations', { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    assert.doesNotMatch(await response.text(), /\/@vite\/client/, 'Use the optimized preview for native coverage');
    const summary = page.locator('summary#summer-halal-meal-locations');
    const meals = summary.locator('..');
    assert.equal(await meals.getAttribute('open'), null);
    await summary.press('Enter');
    const table = meals.getByRole('table');
    await table.getByRole('columnheader', { name: 'Listed locations', exact: true }).waitFor();
    await checkSchoolCounts(page, table);
    assert.equal(await table.locator('tfoot').getByRole('cell').innerText(), '30');
    await meals.getByText(queensSchoolDate, { exact: true }).waitFor();
    for (const source of [schoolRoster, summerProgram]) await meals.locator(`a[href="${source}"]`).waitFor();
    assert.equal(await meals.getByRole('link', { name: 'Explore City buyers', exact: true }).getAttribute('href'), '/nyc/city-buyers');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 321));

    const downloads = page.locator('details#borough-field-notes');
    await downloads.locator(':scope > summary').press('Enter');
    const queens = downloads.locator('summary').filter({ hasText: /^Queens$/ });
    await queens.press('Enter');
    const note = queens.locator('..').getByRole('link', { name: 'Halal school meals (PDF)', exact: true });
    const nativeNote = await readReport(page, note, 'flow-nyc-queens-schools.pdf', button => button.press('Enter'));
    assert.equal(nativeNote, queensSchoolText);
  });
  console.log('320px JavaScript-free borough table, scopes, sources and native school notes matched the interactive download.');
} finally {
  await browser.close();
}
