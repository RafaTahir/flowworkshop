import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import ExcelJS from 'exceljs';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const pdfDir = process.env.FLOW_COUNTRY_PDF_DIR;
const countries = ['malaysia', 'vietnam'];
const notes = {
  malaysia: 'Synthetic plan MY01. Interview three potential partners.',
  vietnam: 'Synthetic plan VN02. Compare two local supplier quotes.',
  thailand: 'PRIVATE-TH03 unselected synthetic note.',
};
const reports = [
  ['/#/research/compare', 'flow-market-shortlist', 'Download country comparison PDF', 'Export shortlist'],
  ['/#/plan', 'flow-market-plan', 'Download market plan PDF', 'Export market plan'],
];

async function checkLayout(controls) {
  const boxes = [];
  for (const control of controls) {
    await control.waitFor();
    assert.ok(await control.isEnabled(), String(control));
    const box = await control.evaluate(el => {
      const { left, right, top, bottom, width, height } = el.getBoundingClientRect();
      return { left, right, top: top + scrollY, bottom: bottom + scrollY, width, height,
        viewport: innerWidth, clipped: el.scrollWidth > el.clientWidth + 1 };
    });
    assert.ok(box.left >= -1 && box.right <= box.viewport + 1 && box.width >= 24 && box.height >= 24 && !box.clipped,
      'Off-screen or clipped download control ' + JSON.stringify(box));
    for (const prev of boxes) {
      assert.ok(prev.right <= box.left || box.right <= prev.left || prev.bottom <= box.top || box.bottom <= prev.top,
        'Overlapping download controls ' + JSON.stringify([prev, box]));
    }
    boxes.push(box);
  }
}

async function download(page, mobile, control, filename) {
  await control.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  if (!mobile) {
    await control.focus();
    assert.ok(await control.evaluate(el => el === document.activeElement && el.tabIndex >= 0), filename);
  }
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    mobile ? control.tap() : page.keyboard.press('Enter'),
  ]);
  assert.equal(file.suggestedFilename(), filename);
  assert.equal(await file.failure(), null);
  const bytes = await readFile(await file.path());
  if (filename.endsWith('.pdf')) {
    assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
    assert.ok(bytes.includes('%%EOF'));
    if (pdfDir) {
      await mkdir(pdfDir, { recursive: true });
      await file.saveAs(join(pdfDir, file.suggestedFilename()));
    }
  } else if (filename.endsWith('.xlsx')) {
    assert.equal(bytes.subarray(0, 4).toString('latin1'), 'PK\x03\x04');
    assert.ok(bytes.includes('xl/workbook.xml'));
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes);
    const values = workbook.worksheets.flatMap(sheet => sheet.getSheetValues().flat());
    assert.equal(values.includes(notes.thailand), false);
    for (const id of countries) assert.equal(values.includes(notes[id]), filename === 'flow-market-plan.xlsx');
    assert.ok(values.includes('Malaysia') && values.includes('Vietnam') && !values.includes('Thailand'));
  } else {
    const { markets } = JSON.parse(bytes.toString());
    assert.deepEqual(markets.map(market => market.id).sort(), countries);
    assert.ok(!bytes.includes(notes.thailand));
    for (const market of markets) {
      if (filename === 'flow-market-plan.json') assert.equal(market.userNextStep, notes[market.id]);
      else assert.ok(!bytes.includes(notes[market.id]));
    }
  }
}

const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
try {
  for (const mobile of [true, false]) {
    const context = await browser.newContext({
      viewport: { width: mobile ? 320 : 1280, height: 844 }, hasTouch: mobile, isMobile: mobile,
      acceptDownloads: true, reducedMotion: 'reduce', serviceWorkers: 'block',
    });
    context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 45000));
    await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    await context.addInitScript(({ base, countries, notes }) => {
      if (location.origin !== base) return;
      if (!localStorage.getItem('flow-market-shortlist-v1'))
        localStorage.setItem('flow-market-shortlist-v1', JSON.stringify({ version: 1, countries }));
      if (!localStorage.getItem('flow-market-plans-v1'))
        localStorage.setItem('flow-market-plans-v1', JSON.stringify({
          version: 1, notes: Object.fromEntries(Object.entries(notes).map(([id, nextStep]) =>
            [id, { nextStep, updatedAt: '2026-04-20T12:00:00.000Z' }])),
        }));
    }, { base, countries, notes });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const [route, stem, pdfName, jsonName] of reports) {
      await page.goto(base + route);
      const controls = [pdfName, 'Download Excel workbook', jsonName].map(name =>
        page.getByRole('button', { name, exact: true }));
      await controls[0].waitFor();
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await checkLayout(controls);
      for (const [i, extension] of ['pdf', 'xlsx', 'json'].entries()) {
        await download(page, mobile, controls[i], stem + '.' + extension);
      }
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('Country comparison and market plan downloads passed at 320px touch and 1280px keyboard.');
} finally {
  await browser.close();
}
