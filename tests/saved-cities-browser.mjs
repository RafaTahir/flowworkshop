import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { unzipSync } from 'fflate';
import { CITY_SHORTLIST_KEY } from '../src/lib/citySessions.ts';
import { releasedCities } from '../src/data/cityReleases.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL || 'chrome' });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const link = (page, name) => page.getByRole('link', { name, exact: true });
const state = page => page.evaluate(key => localStorage.getItem(key), CITY_SHORTLIST_KEY);
const fits = async page => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
try {
  for (const width of [320, 1280]) {
    const mobile = width === 320;
    const context = await browser.newContext({ viewport: { width, height: 840 }, hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce' });
    context.setDefaultTimeout(25000);
    await context.addInitScript(() => {
      window.SpeechRecognition = class {
        processLocally = false;
        static async available() { return 'available'; }
        start() {}
        stop() { this.onresult({ results: [[{ transcript: 'Tokyo and Nairobi' }]] }); this.onend(); }
        abort() {}
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const activate = item => mobile ? item.tap() : item.press('Enter');
    await page.goto(origin + '/cities/nairobi', { waitUntil: 'domcontentloaded' });
    const save = button(page, 'Save Nairobi to Saved work');
    await save.waitFor();
    assert.equal(await state(page), null);
    await activate(save);
    await page.locator('.city-save [aria-pressed=true]').waitFor();
    assert.deepEqual(JSON.parse(await state(page)), ['nairobi']);
    await fits(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('.city-save [aria-pressed=true]').waitFor();
    await activate(link(page.getByRole('navigation', { name: 'Main navigation' }), 'Saved work'));
    const list = page.getByRole('region', { name: 'Saved cities' });
    await link(list, 'Open Nairobi guide').waitFor();
    assert.equal(await link(list, 'Compare with another city').getAttribute('href'), '/pricing?city=nairobi&topic=demand#choose-city');
    const second = await context.newPage();
    await second.goto(origin + '/cities/tokyo', { waitUntil: 'domcontentloaded' });
    const tokyo = button(second, 'Save Tokyo to Saved work');
    await activate(tokyo);
    const pair = link(list, 'Compare both cities');
    await pair.waitFor();
    assert.equal(await pair.getAttribute('href'), '/pricing?city=nairobi&compare=tokyo');
    await activate(tokyo);
    await pair.waitFor({ state: 'hidden' });
    await activate(tokyo);
    await pair.waitFor();
    await second.goto(origin + '/cities/mexico-city', { waitUntil: 'domcontentloaded' });
    await activate(button(second, 'Save Mexico City to Saved work'));
    await link(list, 'Open Mexico City guide').waitFor();
    await second.close();
    await activate(button(list, 'Compare Tokyo'));
    await activate(button(list, 'Cancel comparison with Tokyo'));
    await activate(button(list, 'Compare Mexico City'));
    await activate(link(list, 'Compare Mexico City and Nairobi'));
    await page.waitForURL(url => url.pathname.replace(/\/$/,'') === '/pricing' && url.search === '?city=mexico-city&compare=nairobi');
    await button(page, 'Change Mexico City').waitFor();
    await button(page, 'Change Nairobi').waitFor();
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await activate(button(list, 'Remove Tokyo from saved cities'));
    await link(list, 'Open Tokyo guide').waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.activeElement?.textContent === 'Undo');
    await activate(button(list, 'Undo'));
    await link(list, 'Open Tokyo guide').waitFor();
    await page.waitForFunction(() => document.activeElement?.dataset.savedCity === 'tokyo');
    assert.deepEqual(JSON.parse(await state(page)), ['nairobi', 'tokyo', 'mexico-city']);
    await fits(page);
    const opener = button(list, 'Download');
    await activate(opener);
    const modal = page.getByRole('dialog', { name: 'Your shortlist' });
    const both = button(modal, 'Download Both files as ZIP');
    const pdf = button(modal, 'Download Market brief as PDF');
    const excel = button(modal, 'Download Editable tracker as Excel');
    const download = async (trigger, file) => {
      const [item] = await Promise.all([page.waitForEvent('download'), activate(trigger)]);
      assert.equal(item.suggestedFilename(), 'flow-shortlist-' + file);
      return readFile(await item.path());
    };
    await activate(button(modal, 'Clear selection'));
    assert.ok(await both.isDisabled());
    await activate(button(modal, 'Tokyo'));
    const single = await download(pdf, 'tokyo.pdf');
    assert.equal(single.subarray(0, 5).toString(), '%PDF-');
    assert.deepEqual(await download(link(modal, 'Save again'), 'tokyo.pdf'), single);
    await activate(button(modal, 'Say city names'));
    await activate(button(modal, 'Finish speaking'));
    assert.ok(await excel.isDisabled());
    await activate(button(modal, 'Use this answer'));
    await modal.getByText('2 of 3 cities').waitFor();
    assert.equal(await button(modal, 'Mexico City').getAttribute('aria-pressed'), 'false');
    assert.equal(await link(modal, 'Save again').count(), 0);
    const file = await download(both, 'nairobi-tokyo.zip');
    const files = unzipSync(file);
    assert.deepEqual(Object.keys(files), ['flow-shortlist-nairobi-tokyo.pdf', 'flow-shortlist-nairobi-tokyo.xlsx']);
    assert.equal(Buffer.from(Object.values(files)[0].subarray(0, 5)).toString(), '%PDF-');
    const strings = Buffer.from(unzipSync(Object.values(files)[1])['xl/sharedStrings.xml']).toString();
    assert.ok(strings.includes('Nairobi') && strings.includes('Tokyo') && !strings.includes('Mexico City'));
    await activate(button(modal, 'Select all'));
    assert.ok(unzipSync(await download(excel, 'nairobi-tokyo-mexico-city.xlsx'))['xl/worksheets/sheet5.xml']);
    await activate(button(modal, 'Close downloads'));
    await modal.waitFor({ state: 'hidden' });
    assert.deepEqual(JSON.parse(await state(page)), ['nairobi', 'tokyo', 'mexico-city']);
    const workspace = link(page, 'Shortlisted cities & decisions');
    assert.equal(await workspace.getAttribute('href'), '#/decide');
    if (!mobile) {
      await activate(workspace);
      await page.locator('.decision-shortlist').getByText(/3 of 4/).waitFor();
      await page.goBack({ waitUntil: 'domcontentloaded' });
      await list.waitFor();
    }
    // Use an isolated browser profile with the existing workspace record format.
    await page.evaluate(({ ids, key }) => localStorage.setItem(key, JSON.stringify(ids)), { key: CITY_SHORTLIST_KEY, ids: releasedCities.map(city => city.id) });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await list.waitFor();
    assert.equal(await list.getByRole('listitem').count(), 24);
    await activate(opener);
    await modal.getByText('24 of 24 cities').waitFor();
    assert.ok(await modal.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth));
    await page.keyboard.press('Escape');
    await modal.waitFor({ state: 'hidden' });
    await fits(page);
    for (const { id, name } of releasedCities) assert.equal(await link(list, 'Open ' + name + ' guide').getAttribute('href'), '/cities/' + id);
    await page.evaluate(key => localStorage.setItem(key, '{invalid'), CITY_SHORTLIST_KEY);
    await page.goto(origin + '/cities/paris', { waitUntil: 'domcontentloaded' });
    await activate(button(page, 'Save Paris to Saved work'));
    await page.locator('.city-save [role=status]').filter({ hasText: /read|untouched/ }).waitFor();
    assert.equal(await state(page), '{invalid');
    await fits(page);
    assert.deepEqual(errors, []);
    await context.close();
    console.log(width + 'px, save, undo, comparison, tap and voice selection, PDF, Excel, ZIP, all guides and malformed data passed.');
  }
} finally { await browser.close(); }
