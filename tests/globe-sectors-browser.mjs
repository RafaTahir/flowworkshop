// Browser checks for the lightweight directory. Speech transcripts are synthetic.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { releasedCities, cityHubPath } from '../src/data/cityReleases.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { businessLabel } from '../src/features/cities/businessCatalog.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });

async function check(width, height) {
  const mobile = width === 320;
  const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile,
    reducedMotion: 'reduce', serviceWorkers: 'block' });
  page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 30000));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes('webgl') ? null : get.call(this, type, ...args);
    };
    window.SpeechRecognition = class {
      processLocally = true;
      static async available() { return 'available'; }
      start() {}
      abort() {}
      stop() { this.onresult({ results: [[{ transcript: window.testSentence }]] }); this.onend(); }
    };
  });
  const activate = control => mobile ? control.tap() : control.press('Enter');
  const list = page.locator('.gl-city-list');
  const toggle = list.locator('.gl-sector-toggle');
  const city = id => nav.locator('a[data-city="' + id + '"]');
  const button = name => list.getByRole('button', { name, exact: true });
  const nav = list.getByRole('navigation', { name: 'City guides' });
  const speak = async (words, label) => {
    await page.evaluate(text => { window.testSentence = text; }, words);
    await activate(button('Speak a city'));
    await activate(button('Finish speaking'));
    await button('Use ' + label).waitFor();
    assert.equal(new URL(page.url()).pathname, '/');
    await activate(button('Use ' + label));
  };
  const back = async id => {
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await city(id).and(page.locator(':focus')).waitFor();
    assert.ok(await city(id).evaluate(link => {
      const bounds = link.getBoundingClientRect();
      return link.contains(document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2));
    }), 'Focused city must be visible');
  };
  async function choose(label) {
    await activate(toggle);
    const item = list.getByRole('group', { name: 'Choose a sector' }).getByRole('button', { name: new RegExp('^' + label) });
    await item.waitFor();
    assert.ok(await list.evaluate(el => el.scrollWidth <= el.clientWidth &&
      [...el.querySelectorAll('.gl-sectors button')].every(button => button.offsetHeight >= 44)));
    await activate(item);
    await nav.waitFor();
    await toggle.and(page.locator(':focus')).waitFor();
  }
  try {
    await page.route('**/cities/flyovers/san-francisco-mobile.webp', route => route.abort('failed'));
    await page.goto(origin + '/#city-directory', { waitUntil: 'domcontentloaded' });
    await nav.waitFor();
    for (const sector of ['food-service', 'digital-services', 'finance', 'retail']) {
      await choose(businessLabel(sector));
      const targets = releasedCities.flatMap(({ id }) => {
        const item = cityHubContent[id].priorities.find(test => test.id === sector);
        return item ? [{ id, href: cityHubPath(id) + '#business-' + sector, title: item.title }] : [];
      });
      await nav.getByText(targets.at(-1).title, { exact: true }).first().waitFor();
      assert.deepEqual(await nav.locator('a').evaluateAll(links => links.map(link => ({
        id: link.dataset.city, href: link.getAttribute('href'), title: link.querySelector('small').textContent,
      }))), targets);
      assert.ok(await list.evaluate(el => el.scrollWidth <= el.clientWidth && el.querySelector('nav').scrollWidth <= el.querySelector('nav').clientWidth));
      if (sector === 'digital-services') {
        await city('san-francisco').locator('img[hidden]').waitFor({ state: 'attached' });
        assert.ok(await city('san-francisco').getByText('San Francisco').isVisible());
      }
      if (sector === 'finance') {
        assert.ok(await city('new-york').evaluate(async link => {
          const image = link.querySelector('img');
          await image.decode();
          return image.getBoundingClientRect().height >= link.clientHeight - 1;
        }), 'The skyline should reach both edges of the card');
        assert.equal(await list.getByRole('group', { name: 'Show on globe' }).count(), 0);
        const finance = list.getByRole('group', { name: 'New York halal investing' });
        const links = [
          ['Market research', '/nyc/investing'], ['Borough map', '/nyc/muslim-markets'],
          ['Compare prices', '/cities/new-york#business-finance-costs'], ['Try the interview', '/nyc/investing/pilot'],
        ];
        assert.deepEqual(await finance.locator('a').evaluateAll(items => items.map(a => [a.textContent, a.getAttribute('href')])), links);
        for (const [name, href] of links) {
          const entry = finance.getByRole('link', { name, exact: true });
          await activate(entry);
          await page.waitForURL(origin + href, { waitUntil: 'domcontentloaded' });
          await page.locator('h1').first().waitFor();
          await page.goBack({ waitUntil: 'domcontentloaded' });
          await entry.and(page.locator(':focus')).waitFor();
          assert.equal(await nav.getAttribute('data-sector'), 'finance');
        }
        await activate(city('new-york'));
        await page.waitForURL(origin + '/cities/new-york#business-finance');
        await page.locator('#business-finance .city-business-test').waitFor();
        await back('new-york');
        assert.equal(await nav.getAttribute('data-sector'), 'finance');
      }
    }
    await speak('London', 'Retail in London');
    await page.waitForURL(origin + '/cities/london#business-retail');
    await page.locator('#business-retail-demand').waitFor();
    await back('london');
    await activate(button('All city guides'));
    assert.equal(await nav.locator('a').count(), releasedCities.length);
    await speak('NYC annual screening prices', 'Annual screening prices in New York City');
    await page.waitForURL(origin + '/cities/new-york#business-finance-costs');
    await page.getByRole('button', { name: 'Say a price', exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log(width + 'px all 72 title and route pairs, focus on Back, voice review and annual price landing passed.');
  } finally { await page.close(); }
}

try {
  await check(320, 740);
  await check(1280, 840);
} finally { await browser.close(); }
