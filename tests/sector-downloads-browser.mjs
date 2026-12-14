// Run against a built preview. No microphone, personal notes, purchases or real pilot data.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { unzipSync } from 'fflate';
import ExcelJS from 'exceljs';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const host = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL, headless: true });

async function check(width, height) {
  const mobile = width === 320;
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile,
    serviceWorkers: 'block', acceptDownloads: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 30000));
  const errors = [];
  let downloads = 0;
  page.on('download', () => { downloads++; });
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('flow-global-city-shortlist-v1', JSON.stringify(['tokyo', 'new-york', 'london']));
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes('webgl') ? null : get.call(this, type, ...args);
    };
    window.SpeechRecognition = class {
      processLocally = true;
      static async available() { return 'available'; }
      start() {}
      abort() {}
      stop() { this.onresult({ results: [[{ transcript: window.voiceTranscript }]] }); this.onend(); }
    };
  });
  const activate = control => mobile ? control.tap() : control.press('Enter');
  const list = page.locator('.gl-city-list');
  const open = list.getByRole('button', { name: 'Downloads', exact: true, disabled: false });
  const dialog = page.getByRole('dialog');
  const action = name => dialog.getByRole('button', { name, exact: true });
  const choose = name => activate(action(name));
  const selected = () => dialog.locator('.sector-cities button[aria-pressed=true]').allTextContents();
  const checkFit = async () => assert.equal(await dialog.evaluate(el => {
    const { left, right, top, bottom } = el.getBoundingClientRect();
    const footer = el.querySelector('footer');
    const intro = el.querySelector('.sector-body p');
    if (getComputedStyle(intro).color !== 'rgb(51, 73, 62)') return false;
    return left >= -1 && right <= innerWidth + 1 && top >= -1 && bottom <= innerHeight + 1 &&
      footer.getBoundingClientRect().bottom <= innerHeight && el.scrollWidth <= el.clientWidth &&
      el.querySelector('.sector-body').scrollWidth <= el.querySelector('.sector-body').clientWidth &&
      [...el.querySelectorAll('button')].every(button => button.offsetHeight >= 44);
  }), true, 'dialog and footer should fit the viewport');
  const group = async name => {
    await activate(list.locator('.gl-sector-toggle'));
    await activate(list.locator('.gl-sectors button').filter({ hasText: name }));
    await list.locator('.gl-sector-toggle:focus').waitFor();
    await activate(open);
    await dialog.waitFor();
    await checkFit();
  };
  async function speak(words, label) {
    await page.evaluate(value => { window.voiceTranscript = value; }, words);
    await choose('Say cities');
    await choose('Finish speaking');
    await action(label).waitFor();
    assert.ok(await action('Both (ZIP)').isDisabled());
    await choose(label);
  }
  async function download(control, expected) {
    const [file] = await Promise.all([page.waitForEvent('download'), activate(control)]);
    assert.equal(file.suggestedFilename(), expected);
    assert.equal(await file.failure(), null);
    return readFile(await file.path());
  }
  async function close() {
    if (mobile) await choose('Close downloads');
    else await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await open.and(page.locator(':focus')).waitFor();
  }

  try {
    await page.goto(host + '/#city-directory', { waitUntil: 'domcontentloaded' });
    await group('Retail');
    assert.equal((await selected()).length, 24);
    await choose('Only Europe');
    assert.deepEqual(await selected(), ['London', 'Paris', 'Berlin']);
    await choose('Paris');
    assert.deepEqual(await selected(), ['London', 'Berlin']);
    await choose('Clear');
    assert.ok(await action('Excel').isDisabled());
    await choose('Seoul');
    await speak('Seoul and Madrid', 'Use this answer');
    assert.deepEqual(await selected(), ['Seoul']);
    await speak('Seoul and London', 'Use Seoul, London');
    assert.deepEqual(await selected(), ['London', 'Seoul']);
    const stem = 'flow-retail-seoul-london';
    const zip = await download(action('Both (ZIP)'), stem + '.zip');
    const files = unzipSync(zip);
    assert.equal(Buffer.from(files[stem + '.pdf']).toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, 3);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(files[stem + '.xlsx']);
    assert.deepEqual(book.getWorksheet('Opportunities').getColumn(1).values.slice(6), ['Seoul', 'London']);
    const retry = dialog.getByRole('link', { name: 'Save again' });
    assert.deepEqual(await download(retry, stem + '.zip'), zip);
    await choose('Only Europe');
    assert.equal(await retry.count(), 0);
    await checkFit();
    const region = await download(action('PDF'), 'flow-retail-europe.pdf');
    assert.equal(region.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, 4);
    await close();
    await group('Finance');
    assert.equal(await dialog.getByRole('button', { name: 'Say cities' }).count(), 0);
    const finance = new ExcelJS.Workbook();
    await finance.xlsx.load(await download(action('Excel'), 'flow-new-york-finance.xlsx'));
    assert.equal(finance.getWorksheet('Screening prices').getCell('A6').value, 5);
    await close();
    const before = downloads;
    await page.evaluate(() => { window.voiceTranscript = 'Digital services Excel for saved cities'; });
    const voiceButton = name => page.getByRole('button', { name, exact: true });
    if (!mobile) await activate(page.locator('#gl-cities > summary'));
    await activate(voiceButton(mobile ? 'Speak a city' : 'Say a city'));
    await activate(voiceButton('Finish speaking'));
    await activate(voiceButton('Use Digital services Excel for Saved cities (2 of 3)'));
    await dialog.waitFor();
    assert.match(await dialog.innerText(), /New York City has no digital services guide/);
    assert.equal(await action('Excel').getAttribute('data-requested'), 'true');
    assert.deepEqual(await selected(), ['London', 'Tokyo']);
    assert.equal(downloads, before);
    const saved = new ExcelJS.Workbook();
    await saved.xlsx.load(await download(action('Excel'), 'flow-digital-services-tokyo-london.xlsx'));
    assert.deepEqual(saved.getWorksheet('Opportunities').getColumn(1).values.slice(6), ['Tokyo', 'London']);
    await close();
    assert.deepEqual(errors, []);
    console.log(width + 'px custom sector PDF, Excel, ZIP, retry, selective voice, city and regional choices passed.');
  } finally { await page.close(); }
}
try { await check(320, 740); await check(1280, 850); } finally { await browser.close(); }
