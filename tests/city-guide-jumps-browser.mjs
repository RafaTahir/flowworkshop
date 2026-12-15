/** Exercise guide navigation in Chromium with a local-only synthetic speech recognizer. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const guide = new URL('/cities/new-york', process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173');
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });

async function checkGuide(touch) {
  const context = await browser.newContext({
    viewport: touch ? { width: 320, height: 844 } : { width: 1280, height: 900 },
    isMobile: touch, hasTouch: touch, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  const errors = [];
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 20_000);
    page.on('pageerror', error => errors.push(error.message));
    await context.route('**/*', route => {
      const request = route.request();
      if (!['GET', 'HEAD'].includes(request.method())) errors.push(request.method() + ' ' + request.url());
      else if (new URL(request.url()).origin === guide.origin) return route.continue();
      return route.abort();
    });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'mediaDevices', { value: undefined });
      window.SpeechRecognition = class {
        processLocally = false;
        static async available(options) { return options.processLocally ? 'available' : 'unavailable'; }
        start() { if (!this.processLocally) throw new Error('Expected local recognition'); }
        stop() { this.onresult({ results: [[{ transcript: window.guidePhrase }]] }); this.onend(); }
        abort() {}
      };
    });

    const bar = page.locator('.city-guide-bar');
    const nav = page.getByRole('navigation', { name: 'In this city guide', exact: true });
    const trigger = page.getByRole('button', { name: 'Jump to', exact: true });
    const dialog = page.getByRole('dialog', { name: 'Jump to a section', exact: true });
    const button = name => dialog.getByRole('button', { name, exact: true });
    const activate = control => touch ? control.tap() : control.press('Enter');
    const noOverflow = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    async function open() {
      await activate(trigger);
      await dialog.waitFor();
      assert.ok(await dialog.evaluate(el => el.matches(':modal') && el.scrollWidth <= el.clientWidth + 1));
    }
    async function landed(id, selector = '#' + id) {
      await dialog.waitFor({ state: 'hidden' });
      await page.waitForURL(guide.href + '#' + id);
      await page.waitForFunction(css => document.activeElement?.matches(css), selector);
      assert.ok(await page.locator(selector).evaluate(el => {
        const rect = el.getBoundingClientRect();
        return rect.top >= document.querySelector('.city-guide-bar').getBoundingClientRect().bottom - 1 && rect.top < innerHeight;
      }), id + ' should be visible below the sticky bar');
      await noOverflow();
    }
    async function speak(phrase) {
      const before = page.url();
      await page.evaluate(value => { window.guidePhrase = value; }, phrase);
      await button('Say a section').tap();
      await button('Finish speaking').tap();
      assert.equal(await dialog.getByRole('textbox', { name: 'Review your spoken answer' }).inputValue(), phrase);
      assert.equal(page.url(), before, 'Review must precede navigation');
      await button('Use this answer').tap();
    }

    await page.goto(guide.href, { waitUntil: 'domcontentloaded' });
    await trigger.waitFor();
    assert.equal(await nav.getByRole('link').count(), 7);
    if (touch) {
      await page.locator('#city-launch-checklist').evaluate(el => window.scrollBy(0, el.getBoundingClientRect().top));
      await nav.locator('a[aria-current="location"][href="#city-launch-checklist"]').waitFor();
      assert.equal(await nav.locator('[aria-current="location"]').count(), 1);
      assert.equal(page.url(), guide.href, 'Scrolling should leave the shared address alone');
      assert.ok(await bar.evaluate(el => Math.abs(el.getBoundingClientRect().top) <= 1));
      await noOverflow();
      await open();
      await speak('demand and spending');
      await button('Say a section').waitFor();
      assert.equal(page.url(), guide.href, 'An ambiguous request must keep the picker open');
      await speak('Show me customer spending');
    } else {
      await activate(nav.getByRole('link', { name: 'Local market', exact: true }));
      await landed('city-local-market');
      await open();
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      assert.ok(await trigger.evaluate(el => el === document.activeElement));
      await open();
      await activate(button('Spending'));
    }
    await landed('market-spending');
    await open();
    await activate(button('Spending'));
    await landed('market-spending'); // No hashchange when selecting the same destination.
    await open();
    if (touch) await speak('Show me household spending');
    else await activate(button('Household budgets'));
    await landed('market-households');
    await page.getByRole('table', { name: 'Household spending by category' }).waitFor();
    for (const label of ['Demographics', 'Regulations']) {
      const key = label.toLowerCase();
      await open();
      await activate(button(label));
      await landed('city-market-' + key, '[data-topic="' + key + '"][open] > summary');
    }
    await open();
    if (touch) await speak('Show me Shariah stock screening');
    else await activate(button('Finance'));
    const finance = '[data-business="finance"][open] > summary';
    await landed('business-finance', finance);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await trigger.waitFor();
    await landed('business-finance', finance);
    await activate(page.locator(finance));
    await page.waitForURL(guide.href + '#city-industry-priorities');
    await open();
    await activate(button('Retail'));
    await landed('business-retail', '[data-business="retail"][open] > summary');
    const selectedTopic = topic => '[data-business="retail"] input[value="' + topic + '"]:checked';
    if (touch) {
      await open();
      await speak('Show me retail costs');
    } else {
      await page.locator(selectedTopic('Demand')).focus();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
    }
    await landed('business-retail-costs', selectedTopic('Costs'));
    assert.ok(await page.locator('[data-business="retail"] .city-business-choice').first()
      .evaluate(el => el.getBoundingClientRect().top >= document.querySelector('.city-guide-bar').getBoundingClientRect().bottom - 1));
    assert.equal(await page.locator('#business-retail-costs').isVisible(), true);
    assert.equal(await page.locator('#business-retail-demand').isVisible(), false);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await trigger.waitFor();
    await landed('business-retail-costs', selectedTopic('Costs'));
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('[data-business="retail"] .city-business-reading:visible').count(), 4);
    await page.emulateMedia({ media: 'screen' });
    await noOverflow();
    await open();
    await activate(button('Sources'));
    await landed('city-research-sources');
    if (!touch) {
      for (const width of [768, 320, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
        await landed('city-research-sources');
        assert.ok(await nav.locator('a[aria-current="location"]').evaluate(link => {
          const bounds = link.parentElement.getBoundingClientRect();
          const rect = link.getBoundingClientRect();
          return link.hash === '#city-research-sources' && rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1;
        }), 'The Sources tab follows its focused heading at ' + width);
      }
    }
    await open();
    await activate(button('Back to top'));
    await dialog.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.querySelector('h1')?.getBoundingClientRect().top >= 0);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await bar.isVisible(), false);
    await page.emulateMedia({ media: 'screen' });
    await open();
    const investing = dialog.getByRole('link', { name: 'Halal investing', exact: true });
    const map = dialog.getByRole('link', { name: 'Borough map', exact: true });
    assert.equal(await investing.getAttribute('href'), '/nyc/investing#fi-demand');
    assert.equal(await map.getAttribute('href'), '/nyc/muslim-markets');
    const prices = dialog.getByRole('link', { name: 'Screening prices', exact: true });
    assert.equal(await prices.getAttribute('href'), '#market-screening');
    if (touch) await speak('Stock screening prices');
    else await activate(prices);
    await landed('market-screening');
    const summary = page.locator('.mb-specialty summary');
    await activate(summary);
    assert.equal(await page.locator('.mb-specialty[open]').count(), 0);
    await open();
    await activate(prices);
    await landed('market-screening');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await trigger.waitFor();
    await landed('market-screening');
    await open();
    if (touch) {
      await speak('Queens and Brooklyn');
      await button('Say a section').waitFor();
      await speak('Queens');
      await page.waitForURL(guide.origin + '/nyc/muslim-markets?borough=queens');
      await page.getByRole('region', { name: 'Selected borough details' }).getByRole('heading', { name: 'Queens', exact: true }).waitFor();
    } else {
      await activate(investing);
      await page.waitForURL(guide.origin + '/nyc/investing#fi-demand');
      await page.locator('#fi-demand').waitFor();
    }
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await trigger.waitFor();
    await dialog.waitFor({ state: 'hidden' });
    await page.goto(guide.origin + '/cities/london', { waitUntil: 'domcontentloaded' });
    await trigger.waitFor();
    await open();
    assert.equal(await dialog.getByRole('group', { name: 'New York research' }).count(), 0);
    if (touch) {
      await speak('Queens');
      await button('Say a section').waitFor();
      assert.equal(page.url(), guide.origin + '/cities/london');
    }
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}

try {
  await checkGuide(true);
  await checkGuide(false);
  console.log('320px touch, sticky guide sections, confirmed voice, keyboard focus, repeat jumps, disclosures and print passed.');
} finally { await browser.close(); }
