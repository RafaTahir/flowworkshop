import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ headless: true, ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }) });
const cityLinks = page => page.getByRole('navigation', { name: 'City guides', exact: true }).getByRole('link');
const link = (page, name) => page.getByRole('link', { name, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });

async function contextFor(mobile, noGraphics = false) {
  const context = await browser.newContext({
    viewport: { width: mobile ? 320 : 1280, height: 844 }, isMobile: mobile, hasTouch: mobile,
    reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  await context.addInitScript(disableAll => {
    const actual = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return disableAll || type.includes('webgl') ? null : actual.call(this, type, ...args);
    };
    window.SpeechRecognition = class {
      processLocally = false;
      static async available() { return 'available'; }
      start() {}
      stop() { this.onresult({ results: [[{ transcript: window.fixtureCity }]] }); this.onend(); }
      abort() {}
    };
  }, noGraphics);
  return context;
}
try {
  const mobile = await contextFor(true);
  try {
    const page = await mobile.newPage(); page.setDefaultTimeout(45_000);
    await page.goto(base, { waitUntil: 'commit' }); await page.getByRole('heading', { name: 'Choose a city', exact: true }).waitFor();
    // The static header is replaced during startup. Measure the interactive header after that swap.
    await page.locator('a.gl-pricing').waitFor();
    const pricing = link(page, 'Pricing');
    assert.equal(await pricing.getAttribute('href'), '/pricing#plans');
    const compare = link(page, 'Compare cities');
    assert.equal(await compare.getAttribute('href'), '/pricing');
    assert.ok(await compare.evaluate(el => el.offsetHeight >= 44 && el.getBoundingClientRect().right <= innerWidth));
    assert.equal(await pricing.evaluate(anchor => {
      const { x, y, width, height } = anchor.getBoundingClientRect();
      return x >= 0 && y >= 0 && x + width <= innerWidth && y + height <= innerHeight && height >= 44
        && document.elementFromPoint(x + width / 2, y + height / 2) === anchor;
    }), true);
    const marker = link(page, 'Explore New York City, United States');
    await page.locator('.canvas-globe a.globe-pin[data-show-label]').first().waitFor();
    const browse = page.locator('#gl-cities > summary');
    const beforeOpening = await browse.boundingBox();
    await browse.tap(); const regions = page.getByRole('group', { name: 'Show on globe' });
    const speak = button(page, 'Speak a city');
    await speak.waitFor();
    assert.equal((await browse.boundingBox()).y, beforeOpening.y, 'Browsing must not push the controls down');
    assert.equal(await speak.evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight && r.height >= 44 &&
        el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }), true, 'Voice is available without a scroll');
    const panel = page.locator('.gl-city-list');
    assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth));
    assert.deepEqual(await panel.locator('nav h2').allTextContents(), [...new Set(releasedCities.map(c => c.region))]);
    assert.ok(await cityLinks(page).evaluateAll(tiles => tiles.every(tile => tile.offsetHeight >= 44)));
    const region = name => regions.getByRole('button', { name, exact: true });
    const chooseRegion = async name => {
      await region(name).tap();
      await page.waitForFunction(() => !document.querySelector('#gl-cities').open && document.activeElement?.id === 'gl-world');
    };
    assert.equal(await region('World').getAttribute('aria-pressed'), 'true');
    await chooseRegion('Asia');
    await page.locator('.canvas-globe a[data-city="singapore"]').waitFor();
    assert.equal(await marker.isVisible(), false);
    const globeInView = await page.locator('#gl-world').evaluate(globe => {
      const { top, bottom } = globe.getBoundingClientRect();
      return top >= 0 && bottom <= innerHeight;
    });
    assert.equal(globeInView, true);
    await browse.tap();
    assert.equal(await region('Asia').getAttribute('aria-pressed'), 'true');
    await page.waitForFunction(() => {
      const group = document.querySelector('.gl-city-list [data-region="Asia"]');
      return group && Math.abs(group.getBoundingClientRect().top - group.parentElement.getBoundingClientRect().top) < 3;
    });
    assert.equal(await cityLinks(page).count(), releasedCities.length);
    assert.equal(new URL(page.url()).pathname, '/');
    await chooseRegion('Americas'); await marker.waitFor();
    await button(page, 'Night lights').tap(); await button(page, 'Zoom in').tap();
    await page.waitForFunction(() => document.querySelector('.canvas-globe > a[data-city="new-york"]')?.style.left);
    await page.evaluate(() => history.replaceState({ ...history.state, globeTest: 'preserve' }, ''));
    await marker.tap(); await page.waitForURL(base + cityHubPath('new-york'));
    await page.goBack(); await marker.waitFor();
    await page.waitForFunction(() => document.activeElement?.matches('a.globe-pin[data-city="new-york"]'));
    assert.equal(await button(page, 'Night lights').getAttribute('aria-pressed'), 'true');
    const saved = await page.evaluate(() => history.state);
    assert.equal(saved.globeTest, 'preserve'); assert.equal(saved.flowGlobe.opener.source, 'marker');
    await browse.tap(); assert.equal(await region('Americas').getAttribute('aria-pressed'), 'true');
    await button(page, 'Reset globe').tap(); assert.equal(await region('World').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await page.locator('.canvas-globe > a[data-city]').evaluateAll(pins => pins.map(pin => pin.dataset.city).sort()),
      releasedCities.map(city => city.id).sort());
    await chooseRegion('Europe');
    const paris = link(page, 'Explore Paris, France');
    await paris.waitFor();
    await marker.waitFor({ state: 'hidden' });
    const europeanCities = releasedCities.filter(city => city.region === 'Europe').map(city => city.id).sort();
    assert.deepEqual(await page.locator('#gl-world').getByRole('link').evaluateAll(pins => pins.map(pin => pin.dataset.city).sort()), europeanCities);
    await browse.tap();
    await cityLinks(page).first().waitFor();
    assert.deepEqual(await cityLinks(page).evaluateAll(links => links.map(city => city.dataset.city)), releasedCities.map(city => city.id));
    await browse.tap();
    await paris.locator('.globe-pin-dot').tap();
    await page.waitForURL(base + cityHubPath('paris'));
    await button(page, 'Save Paris to Saved work').tap();
    await page.locator('.city-save [aria-pressed=true]').waitFor();
    await page.goBack();
    await page.waitForFunction(() => document.activeElement?.matches('a.globe-pin[data-city="paris"]'));
    assert.equal(await link(page, 'Saved cities (1)').getAttribute('href'), '/#/saved');
    assert.equal(await compare.getAttribute('href'), '/pricing?city=paris&topic=demand#choose-city');
    assert.ok(await page.locator('.gl-header nav a').evaluateAll(links => {
      const rects = links.map(a => a.getBoundingClientRect());
      return rects.length === 3 && rects.every(({ x, y, width, height, right }, i) =>
        x >= (rects[i - 1]?.right ?? 0) && right <= innerWidth && height >= 44 &&
        links[i].contains(document.elementFromPoint(x + width / 2, y + height / 2)));
    }));
    await browse.tap();
    await page.locator('.gl-city-list a[data-city="paris"] span svg').waitFor();
    assert.equal(await page.locator('.gl-city-list a span svg').count(), 1);
    assert.equal(await region('Europe').getAttribute('aria-pressed'), 'true');
    const newYork = cityLinks(page).filter({ hasText: 'New York City' });
    assert.equal(await newYork.getAttribute('aria-describedby'), 'gl-country-new-york');
    assert.equal(await page.locator('#gl-country-new-york').innerText(), 'United States');
    await newYork.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#gl-cities').open && document.activeElement?.matches('#gl-cities > summary'));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const other = await mobile.newPage();
    await other.goto(base + cityHubPath('tokyo'));
    await button(other, 'Save Tokyo to Saved work').tap();
    await link(page, 'Saved cities (2)').waitFor();
    await other.close();
    assert.equal(await compare.getAttribute('href'), '/pricing?city=paris&compare=tokyo');
    await link(page, 'Saved cities (2)').tap();
    await link(page, 'Open Paris guide').waitFor();
    await link(page, 'Open Tokyo guide').waitFor();
    await page.goto(base + cityHubPath('dubai'));
    await button(page, 'Save Dubai to Saved work').tap();
    await page.locator('.city-save [aria-pressed=true]').waitFor();
    await page.goto(base);
    await link(page, 'Saved cities (3)').waitFor();
    await compare.tap();
    const dialog = page.getByRole('dialog', { name: 'Choose a city' });
    await dialog.getByRole('heading', { name: 'Saved cities', exact: true }).waitFor();
    assert.equal(await dialog.locator('.city-choices button').count(), 2);
    await button(dialog, 'Dubai').tap();
    await page.waitForURL(base + '/pricing?city=paris&compare=dubai&topic=demand');
    await button(page, 'Change Paris').waitFor();
    await button(page, 'Change Dubai').waitFor();
    console.log('320px Canvas, regional filtering, directory, Back focus, imagery, pricing and saved-city shortcuts passed.');
  } finally { await mobile.close(); }

  const desktop = await contextFor(false, true);
  try {
    const page = await desktop.newPage(); page.setDefaultTimeout(45_000);
    await page.goto(base, { waitUntil: 'commit' });
    await cityLinks(page).first().waitFor();
    assert.equal(await page.getByRole('group', { name: 'Show on globe' }).count(), 0);
    assert.deepEqual(await cityLinks(page).evaluateAll(links => links.map(item => item.getAttribute('href'))), releasedCities.map(city => cityHubPath(city.id)));
    await link(page, 'Singapore').press('Enter'); await page.waitForURL(base + cityHubPath('singapore')); await page.goBack();
    await page.waitForFunction(() => document.activeElement?.matches('nav a[data-city="singapore"]'));
    async function say(text, action = 'Use this answer') {
      await page.evaluate(words => { window.fixtureCity = words; }, text);
      await button(page, 'Speak a city').press('Enter'); await button(page, 'Finish speaking').press('Enter');
      const review = page.getByRole('textbox', { name: 'Review your spoken answer' });
      assert.equal(await review.inputValue(), text);
      assert.equal(new URL(page.url()).pathname, '/');
      await button(page, action).press('Enter');
    }
    await say('NYC', 'Cancel'); await say('Singapore or New York');
    assert.equal(new URL(page.url()).pathname, '/'); assert.equal(await cityLinks(page).count(), releasedCities.length);
    await say('K L', 'Use Kuala Lumpur'); await page.waitForURL(base + cityHubPath('kuala-lumpur'));
    await page.goto(base + '/#city-directory'); await cityLinks(page).first().waitFor();
    assert.equal(await page.locator('details#gl-cities').getAttribute('open'), '');
    console.log('Desktop no-graphics links, keyboard Back, reviewed/cancelled/ambiguous voice choices and directory alias passed.');
  } finally { await desktop.close(); }

  const native = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } });
  try {
    const page = await native.newPage();
    await page.goto(base);
    await page.getByRole('heading', { name: 'Choose a city', exact: true }).waitFor();
    const cities = page.getByRole('navigation', { name: 'Browse cities', exact: true }).getByRole('link');
    assert.ok(await link(page, 'Pricing').evaluate(el => el.offsetHeight >= 44));
    assert.equal(await link(page, 'Compare cities').getAttribute('href'), '/pricing');
    assert.deepEqual(await cities.evaluateAll(links => links.map(item => item.getAttribute('href'))), releasedCities.map(city => cityHubPath(city.id)));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await link(page, 'Pricing').press('Enter');
    await page.waitForURL(base + '/pricing#plans');
    await page.locator('#plans').waitFor();
    console.log('Native phone directory lists all city guides and its Pricing link works with JavaScript disabled.');
  } finally { await native.close(); }
} finally { await browser.close(); }
