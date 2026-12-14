import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { CITY_SHORTLIST_KEY } from '../src/lib/citySessions.ts';
import { DECISION_STORAGE_KEY } from '../src/lib/decisionPlan.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL || 'chrome' });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const saved = ['new-york', 'tokyo', 'ho-chi-minh-city', 'kuala-lumpur', 'nairobi', 'mexico-city'];
const read = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), CITY_SHORTLIST_KEY);
const fits = async page => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
const wouldWarn = page => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })));

try {
  for (const width of [320, 1280]) {
    const mobile = width === 320;
    const context = await browser.newContext({ viewport: { width, height: 822 }, hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce' });
    context.setDefaultTimeout(35_000);
    await context.addInitScript(() => {
      window.SpeechRecognition = class {
        processLocally = false;
        static async available() { return 'available'; }
        start() {}
        stop() { this.onresult({ results: [[{ transcript: 'Mexico City and Nairobi' }]] }); this.onend(); }
        abort() {}
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const activate = item => mobile ? item.tap() : item.press('Enter');
    await page.goto(origin + '/#/saved', { waitUntil: 'domcontentloaded' });
    await page.evaluate(([key, ids]) => localStorage.setItem(key, JSON.stringify(ids)), [CITY_SHORTLIST_KEY, saved]);
    await page.goto(origin + '/#/decide');
    const choose = button(page, 'Change cities');
    await choose.waitFor();
    const displayed = () => page.locator('.dc-cards a').evaluateAll(anchors => anchors.map(a => a.pathname.split('/').pop()));
    const modal = page.getByRole('dialog', { name: 'Choose up to four cities' });
    assert.deepEqual(await displayed(), saved.slice(0, 4));
    assert.equal(await wouldWarn(page), false);
    await fits(page);
    await activate(choose);
    await activate(button(modal, 'Nairobi'));
    await modal.getByText(/make room for Nairobi/).waitFor();
    await activate(button(modal, 'Tokyo'));
    await activate(button(modal, 'Nairobi'));
    await page.keyboard.press('Escape');
    await modal.waitFor({ state: 'hidden' });
    assert.deepEqual(await displayed(), saved.slice(0, 4));
    assert.deepEqual(await read(page), saved);
    for (let i = 0; i < 3; i++) {
      await activate(choose);
      await modal.waitFor();
      await page.keyboard.press('Escape');
      await modal.waitFor({ state: 'hidden' });
      assert.ok(await choose.evaluate(el => document.activeElement === el));
    }
    await activate(choose);
    await activate(button(modal, 'Say city names'));
    await activate(button(modal, 'Finish speaking'));
    await activate(button(modal, 'Use this answer'));
    await activate(button(modal, 'Compare (2)'));
    await modal.waitFor({ state: 'hidden' });
    assert.deepEqual(await displayed(), saved.slice(-2));
    assert.deepEqual(await read(page), saved);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await choose.waitFor();
    assert.deepEqual(await displayed(), saved.slice(-2));
    const [download] = await Promise.all([page.waitForEvent('download'), activate(button(page, 'Download decision memo (PDF)'))]);
    assert.equal(download.suggestedFilename(), 'flow-location-decision-memo.pdf');
    const bytes = await readFile(await download.path());
    assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
    assert.ok(bytes.includes(Buffer.from('Nairobi and Mexico City')));
    await activate(page.getByRole('link', { name: 'Open Nairobi guide' }));
    await page.waitForURL(origin + '/cities/nairobi');
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await choose.waitFor();
    assert.deepEqual(await displayed(), saved.slice(-2));
    await activate(choose);
    await activate(button(modal, 'London'));
    await activate(button(modal, 'Save and compare (3)'));
    await modal.waitFor({ state: 'hidden' });
    assert.deepEqual(await displayed(), [...saved.slice(-2), 'london']);
    assert.deepEqual(await read(page), [...saved, 'london']);
    await fits(page);
    await page.goto(origin + '/#/city/london');
    await activate(page.getByRole('link', { name: 'Evaluate this city' }));
    await choose.waitFor();
    assert.ok((await displayed()).includes('london'));
    // A failed edit should survive in-app navigation and warn on external navigation.
    await page.evaluate(key => {
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, value) {
        if (k === key) throw new DOMException('Full', 'QuotaExceededError');
        write.call(this, k, value);
      };
    }, DECISION_STORAGE_KEY);
    await page.locator('.dc-brief > summary').click();
    await activate(button(page, 'Project name'));
    await activate(button(page, 'New venture'));
    await page.waitForFunction(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })));
    await page.goto(origin + '/#/saved');
    await page.locator('.fe-saved-cities').waitFor();
    assert.equal(await wouldWarn(page), true);
    assert.deepEqual(errors, []);
    await context.close();
    console.log(width + 'px, edit and cancel, spoken pair, preserved saves, selected PDF, reload, Back, seventh city and draft guard passed.');
  }
} finally { await browser.close(); }
