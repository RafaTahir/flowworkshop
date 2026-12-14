// Use a production build. Test speech never requests the device microphone.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import ExcelJS from 'exceljs';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const path = origin + '/cities/new-york#business-finance-costs';
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });

async function check(width) {
  const mobile = width === 320;
  const page = await browser.newPage({
    viewport: { width, height: 860 }, hasTouch: mobile, isMobile: mobile,
    reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: true,
  });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 30000));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    window.cancelledSessions = 0;
    window.SpeechRecognition = class {
      processLocally = true;
      static async available() { return 'available'; }
      start() {}
      abort() { window.cancelledSessions++; }
      stop() {
        this.onresult({ results: [[{ transcript: window.sentence }]] });
        this.onend();
      }
    };
  });
  const card = page.locator('details[data-business="finance"]');
  const panel = card.locator('.city-screening-billing');
  const button = name => panel.getByRole('button', { name, exact: true });
  const activate = target => mobile ? target.tap() : target.press('Enter');
  const topic = name => {
    const choice = card.getByRole('radio', { name, exact: true });
    return mobile ? choice.tap() : choice.press('Space');
  };
  const select = name => activate(button(name));
  const selected = async price => {
    await panel.locator('[aria-pressed=true]').filter({ hasText: '$' + price }).waitFor();
    assert.match(await panel.locator('.city-price-total').innerText(), new RegExp('\\$' + price * 12 + '\\s*/ year'));
    assert.equal(await panel.evaluate(el => document.body.scrollWidth <= innerWidth &&
      [...el.querySelectorAll('button, table, td, a')].every(item => item.getBoundingClientRect().right <= innerWidth)), true);
  };
  async function speak(transcript, confirm) {
    await page.evaluate(text => { window.sentence = text; }, transcript);
    await select('Say a price');
    await select('Finish speaking');
    await button(confirm).waitFor();
    assert.ok(await button('Save PDF').isDisabled());
    await select(confirm);
  }
  async function download(name, ext, price) {
    const [file] = await Promise.all([page.waitForEvent('download'), select(name)]);
    assert.equal(file.suggestedFilename(), 'flow-nyc-screening-' + price + '-usd-monthly.' + ext);
    assert.equal(await file.failure(), null);
    return readFile(await file.path());
  }
  try {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await selected(5);
    await select('$3');
    await selected(3);
    await speak('five or seven', 'Use this answer');
    await selected(3);
    assert.match(await panel.innerText(), /price is unchanged/);
    await speak('seven dollars a month', 'Use $7');
    await selected(7);
    const quotes = panel.locator('tbody tr');
    assert.equal(await quotes.nth(2).locator('td small').first().textContent(), 'Same');
    assert.equal(await quotes.nth(1).locator('td small').first().textContent(), '−$0.01');
    await select('Say a price');
    await button('Finish speaking').waitFor();
    await topic('Demand');
    await page.waitForFunction(() => window.cancelledSessions === 1);
    await topic('Costs');
    await selected(7);
    await select('Say a price');
    await button('Finish speaking').waitFor();
    await activate(card.locator('summary'));
    await page.waitForFunction(() => window.cancelledSessions === 2);
    await activate(card.locator('summary'));
    await select('$10');
    await selected(10);
    assert.equal(page.url(), path);
    assert.equal(await quotes.nth(3).locator('td small').last().textContent(), '−$0.01');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await selected(10);
    const price = mobile ? 7 : 10;
    await select('$' + price);
    const pdf = (await download('Save PDF', 'pdf', price)).toString('latin1');
    assert.equal(pdf.match(/\/Type\s*\/Page\b/g)?.length, 1);
    assert.ok(pdf.includes('/URI (' + path.replace(origin, 'https://flowworkshop.vercel.app') + ')'));
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await download('Edit in Excel', 'xlsx', price));
    const sheet = book.getWorksheet('Screening prices');
    assert.equal(sheet.getCell('A6').value, price);
    assert.equal(sheet.getCell('E6').result, price * 12);
    assert.equal(sheet.getCell('G10').result, mobile ? 35.99 : -0.01);
    assert.deepEqual(errors, []);
    console.log(width + 'px price tiles, speech review, microphone cancellation, reload, PDF and editable Excel passed.');
  } finally { await page.close(); }
}
try { await check(320); await check(1280); } finally { await browser.close(); }
