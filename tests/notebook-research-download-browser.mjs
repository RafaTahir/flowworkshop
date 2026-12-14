import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import ExcelJS from 'exceljs';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const pdfDir = process.env.FLOW_NOTEBOOK_PDF_DIR;
const profile = {
  segment: 'sme', phase: 'expanding', industry: 'professional-services',
  businessDescription: 'Synthetic browser fixture only. No real business.', runwayMonths: 9,
};
const profileContext = JSON.stringify([profile.segment, profile.phase, profile.industry, profile.businessDescription]);
const notes = {
  jakarta: 'JKT17 confidential synthetic Jakarta note.',
  manila: 'MNL29 confidential synthetic Manila note.',
};
const cities = Object.keys(notes);
const factors = ['demand', 'competition', 'regulation', 'costs', 'talent'];
const observedOn = new Date().toISOString().slice(0, 10);
const evidence = Object.fromEntries(cities.map(city => [city, Object.fromEntries(factors.map(factor => [factor, {
  rating: city === 'jakarta' ? 1 : 3, note: notes[city], sourceUrl: 'https://example.org/synthetic/' + city,
  observedOn, profileContext,
}]))]));
const scopes = { 'Both cities': cities, Jakarta: ['jakarta'], Manila: ['manila'] };
const button = (root, name) => root.getByRole('button', { name, exact: true });

function checkNotes(content, selected) {
  for (const city of cities) assert.equal(content.includes(notes[city]), selected.includes(city), city + ' note visibility');
}

async function checkExcel(bytes, selected) {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  const sheet = book.getWorksheet('Evidence');
  assert.ok(sheet, 'Missing Evidence sheet');
  const rows = [];
  sheet.eachRow(row => {
    const city = row.getCell(1).text.toLowerCase();
    if (cities.includes(city)) rows.push([city, row.getCell(5).text]);
  });
  assert.deepEqual(rows, selected.flatMap(city => factors.map(() => [city, notes[city]])));
  checkNotes(JSON.stringify(book.worksheets.map(tab => tab.getSheetValues())), selected);
}

function checkJSON(bytes, selected) {
  const { workspace } = JSON.parse(bytes.toString());
  assert.deepEqual(Object.keys(workspace.evidence).sort(), selected);
  for (const city of selected) {
    for (const factor of factors) assert.equal(workspace.evidence[city][factor].note, notes[city]);
  }
  checkNotes(bytes.toString(), selected);
}

async function checkControl(control) {
  await control.waitFor();
  const ready = await control.evaluate(el => {
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    return r.left >= -1 && r.right <= innerWidth + 1 && r.width >= 24 && r.height >= 24 &&
      el.scrollWidth <= el.clientWidth + 1 && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  });
  assert.ok(ready, 'Clipped or obstructed control ' + String(control));
}

const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
try {
  for (const mobile of [true, false]) {
    const context = await browser.newContext({
      viewport: { width: mobile ? 320 : 1280, height: 844 }, isMobile: mobile, hasTouch: mobile,
      acceptDownloads: true, reducedMotion: 'reduce', serviceWorkers: 'block',
    });
    context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 45000));
    await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    await context.addInitScript(({ base, fixture }) => {
      if (location.origin === base) localStorage.setItem('flow-entry-planner-v1', JSON.stringify(fixture));
      window.SpeechRecognition = class {
        processLocally = false;
        static async available() { return 'available'; }
        start() { if (!this.processLocally) throw Error('Expected private, on-device recognition'); }
        stop() { this.onresult({ results: [[{ transcript: window.spokenScope }]] }); this.onend(); }
        abort() {}
      };
    }, { base, fixture: { version: 1, profile, evidence } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '/#/plan/notebook');
    const group = page.getByRole('group', { name: 'Cities to download', exact: true });
    await group.waitFor();
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const activate = async control => {
      await checkControl(control);
      if (mobile) return control.tap();
      await control.focus();
      assert.ok(await control.evaluate(el => el === document.activeElement && el.tabIndex >= 0));
      await page.keyboard.press('Enter');
    };
    await checkControl(button(group, 'Both cities'));
    for (const [name, selected] of Object.entries(scopes)) {
      if (name !== 'Both cities') await activate(button(group, name));
      for (const label of Object.keys(scopes))
        assert.equal(await button(group, label).getAttribute('aria-pressed'), String(label === name), label);
      const stem = 'flow-entry-research' + (selected.length === 1 ? '-' + selected[0] : '');
      for (const [ext, label] of [['pdf', 'Download notebook PDF'], ['xlsx', 'Download Excel workbook'], ['json', 'Export research']]) {
        const [file] = await Promise.all([page.waitForEvent('download'), activate(button(page, label))]);
        assert.equal(file.suggestedFilename(), stem + '.' + ext);
        assert.equal(await file.failure(), null);
        const bytes = await readFile(await file.path());
        if (ext === 'xlsx') await checkExcel(bytes, selected);
        else if (ext === 'json') checkJSON(bytes, selected);
        else {
          assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
          assert.ok(bytes.includes('%%EOF'));
          if (pdfDir) {
            await mkdir(pdfDir, { recursive: true });
            await file.saveAs(join(pdfDir, file.suggestedFilename()));
          }
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), stem + ' page overflow');
      }
    }
    await activate(button(group, 'Both cities'));
    assert.equal(await button(group, 'Both cities').getAttribute('aria-pressed'), 'true');
    const files = page.getByRole('region', { name: 'Download saved research' });
    const readScope = async (words, confirm) => {
      await page.evaluate(value => { window.spokenScope = value; }, words);
      await activate(button(files, 'Say cities'));
      await activate(button(files, 'Finish speaking'));
      const use = button(files, confirm);
      await use.waitFor();
      for (const name of ['Download notebook PDF', 'Download Excel workbook', 'Export research'])
        assert.ok(await button(files, name).isDisabled());
      assert.ok(await button(group, 'Both cities').isDisabled());
      return use;
    };
    const sayManila = await readScope('Manila only please', 'Use Manila');
    assert.equal(await button(group, 'Both cities').getAttribute('aria-pressed'), 'true');
    await activate(sayManila);
    assert.equal(await button(group, 'Manila').getAttribute('aria-pressed'), 'true');
    await readScope('all cities', 'Use Both cities');
    if (mobile) await activate(button(files, 'Cancel'));
    else await page.keyboard.press('Escape');
    await button(files, 'Say cities').waitFor();
    assert.equal(await button(group, 'Manila').getAttribute('aria-pressed'), 'true');
    await activate(await readScope('Manila or Jakarta', 'Use this answer'));
    await files.getByText('Selection unchanged.', { exact: false }).waitFor();
    assert.ok(await button(files, 'Export research').isDisabled());
    await activate(button(group, 'Manila'));
    assert.ok(await button(files, 'Export research').isEnabled());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('Notebook PDF, Excel and JSON downloads passed for both cities and each individual city at 320px and 1280px.');
} finally {
  await browser.close();
}
