import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { releasedCities } from '../src/data/cityReleases.ts';
import { marketWorkbookPricingPath } from '../src/features/commerce/offer.ts';
import { featuredBusiness } from '../src/features/commerce/relatedMarkets.ts';
import { marketSignals } from '../src/features/cities/marketSignals/index.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL || 'chrome' });
const pickerName = 'Find cities by business';
const initial = origin + marketWorkbookPricingPath({ first: 'new-york', second: 'london' })
  + '&topic=spending&include=demand%2Ccompetitors';
const cityNames = new RegExp('^(' + releasedCities.map(city => city.name).join('|') + ')$');

async function check(mobile) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 320, height: 844 } : { width: 1280, height: 900 },
    hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  try {
    context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 35_000);
    await context.addInitScript(() => {
      window.SpeechRecognition = class {
        processLocally = false;
        static async available() { return 'available'; }
        start() {}
        stop() { this.onresult({ results: [[{ transcript: window.fixtureChoice }]] }); this.onend(); }
        abort() {}
      };
    });
    const errors = [];
    await context.route('**/api/market-workbook**', route => {
      const request = route.request();
      if (request.method() !== 'GET' || new URL(request.url()).searchParams.get('action') !== 'status') {
        errors.push('Unexpected workbook request ' + request.method());
      }
      return route.fulfill({ json: { available: true, mode: 'test' } });
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const activate = control => mobile ? control.tap() : control.press('Enter');
    const opener = page.getByRole('button', { name: pickerName, exact: true });
    const dialog = page.getByRole('dialog', { name: pickerName, exact: true });
    const button = name => dialog.getByRole('button', { name, exact: true });
    const compare = button('Compare cities');
    const selection = () => dialog.getByRole('button', { name: cityNames, pressed: true });
    const pairShown = () => page.locator('#preview-title a').evaluateAll(links => links.map(a => a.hash));
    const fits = async () => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      if (await dialog.isVisible()) assert.ok(await dialog.evaluate(el => {
        const box = el.getBoundingClientRect();
        return box.left >= -1 && box.right <= innerWidth + 1 && box.top >= -1 && box.bottom <= innerHeight + 1
          && [el, ...el.querySelectorAll('button')].every(item => item.scrollWidth <= item.clientWidth + 1);
      }), 'The picker and its controls must fit the viewport');
    };
    async function checkBusiness(label) {
      await button('Change business').waitFor();
      const choices = releasedCities.filter(city => featuredBusiness[city.id] === label);
      for (const city of choices) await button(city.name).waitFor();
      assert.equal(await dialog.getByRole('button', { name: cityNames }).count(), choices.length);
      assert.equal(await selection().count(), 0);
      assert.ok(await compare.isDisabled());
      await fits();
    }
    async function review(words, label) {
      await page.evaluate(value => { window.fixtureChoice = value; }, words);
      await activate(button('Speak a choice'));
      await activate(button('Finish speaking'));
      await button('Use ' + label).waitFor();
      assert.equal(await dialog.getByRole('textbox', { name: 'Review your spoken answer' }).inputValue(), words);
      assert.equal(await selection().count(), 0);
      assert.equal(page.url(), initial);
      await fits();
    }

    const start = initial + (mobile ? '#by-business-food-pickup' : '#city-pair');
    await page.goto(start, { waitUntil: 'domcontentloaded' });
    if (!mobile) {
      await activate(opener);
      await activate(button('Food pickup'));
    }
    await checkBusiness('Food pickup');
    await activate(button('Nairobi'));
    assert.equal(page.url(), start);
    if (mobile) await activate(button('Close business picker'));
    else await page.keyboard.press('Escape');
    await opener.and(page.locator(':focus')).waitFor();
    const unchanged = mobile ? initial : start;
    assert.equal(page.url(), unchanged);
    assert.deepEqual(await pairShown(), ['#findings-new-york', '#findings-london']);

    await activate(opener);
    for (const label of new Set(Object.values(featuredBusiness))) await button(label).waitFor();
    await fits();
    if (mobile) {
      await review('grocery pickup', 'Food pickup');
      assert.ok(await button('Food pickup').isVisible());
      await activate(button('Use Food pickup'));
      await checkBusiness('Food pickup');
      await review('Lagos', 'Lagos');
      assert.equal(await button('Lagos').getAttribute('aria-pressed'), 'false');
      await activate(button('Use Lagos'));
    } else {
      await activate(button('Visitor retail'));
      await checkBusiness('Visitor retail');
      await activate(button('Tokyo'));
      await activate(button('Change business'));
      await activate(button('Hotels'));
      await checkBusiness('Hotels');
      await activate(button('Sydney'));
    }
    const [first, second] = mobile ? ['lagos', 'nairobi'] : ['sydney', 'jakarta'];
    const [a, b] = [first, second].map(id => button(releasedCities.find(city => city.id === id).name));
    assert.equal(await a.getAttribute('aria-pressed'), 'true');
    assert.ok(await compare.isDisabled());
    await activate(b);
    assert.equal(await selection().count(), 2);
    assert.ok(await compare.isEnabled());
    assert.ok(await button(mobile ? 'Mumbai' : 'Cape Town').isDisabled());
    await activate(b);
    assert.equal(await b.getAttribute('aria-pressed'), 'false');
    assert.ok(await compare.isDisabled());
    await activate(b);
    await fits();
    assert.equal(page.url(), unchanged);
    assert.deepEqual(await pairShown(), ['#findings-new-york', '#findings-london']);

    await activate(compare);
    await page.locator('#preview-title:focus').waitFor();
    assert.equal(await dialog.isVisible(), false);
    const url = new URL(page.url());
    assert.equal(url.pathname, '/pricing');
    assert.equal(url.hash, '');
    assert.deepEqual(Object.fromEntries(url.searchParams), { city: first, compare: second, topic: 'spending', include: 'demand,competitors' });
    assert.deepEqual(await pairShown(), ['#findings-' + first, '#findings-' + second]);
    await page.getByRole('group', { name: 'Comparison topic' }).getByRole('button', { name: 'Spending', pressed: true }).waitFor();
    assert.deepEqual(await page.locator('.export-topics [aria-pressed="true"]').allTextContents(), ['Local demand', 'Competitors']);
    for (const id of [first, second]) {
      await page.locator('#findings-' + id).getByRole('table', { name: marketSignals[id].spending.title, exact: true }).waitFor();
    }
    await page.getByRole('button', { name: 'Try test checkout' }).waitFor();
    await fits();
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}

try {
  await check(true);
  await check(false);
  console.log('Business picker, reviewed speech, explicit pair selection, cancellation and topic retention passed on touch and keyboard.');
} finally { await browser.close(); }
