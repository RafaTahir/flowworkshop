/** Check reviewed globe voice shortcuts to borough research, launch plans and city topics. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });

async function checkRoutes(mobile) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 320, height: 844 } : { width: 1280, height: 900 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  try {
    context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 45_000);
    await context.addInitScript(() => {
      const actual = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.includes('webgl') ? null : actual.call(this, type, ...args);
      };
      window.SpeechRecognition = class {
        processLocally = false;
        static async available() { return 'available'; }
        start() {}
        stop() { this.onresult({ results: [[{ transcript: window.fixtureCity }]] }); this.onend(); }
        abort() {}
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const button = name => page.getByRole('button', { name, exact: true });
    const activate = control => mobile ? control.tap() : control.press('Enter');
    const quick = button('Say a city');
    const review = page.getByRole('textbox', { name: 'Review your spoken answer', exact: true });
    const plan = async name => {
      await page.getByRole('heading', { name, level: 1, exact: true }).waitFor();
      await page.getByRole('region', { name: 'Your 90-day plan', exact: true }).waitFor();
    };

    async function visit(words, suggestion, path, verify) {
      await page.evaluate(text => { window.fixtureCity = text; }, words);
      await activate(quick);
      await activate(button('Finish speaking'));
      assert.equal(await review.inputValue(), words);
      const use = button('Use ' + suggestion);
      await use.waitFor();
      assert.equal(page.url(), origin + '/');
      assert.ok(await use.evaluate(el => {
        const { x, y, width, height, right, bottom } = el.getBoundingClientRect();
        return x >= -1 && y >= -1 && right <= innerWidth + 1 && bottom <= innerHeight + 1 && height >= 44
          && el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
      }), 'The full confirmation should fit in the viewport');
      await activate(use);
      await page.waitForURL(origin + path, { waitUntil: 'domcontentloaded' });
      await verify();
      assert.equal(page.url(), origin + path);
      await page.goBack({ waitUntil: 'domcontentloaded' });
      await quick.and(page.locator(':focus')).waitFor();
      assert.equal(page.url(), origin + '/');
      assert.equal(await page.locator('#gl-cities').evaluate(el => el.open), false);
      assert.equal(await review.isVisible(), false);
    }

    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.locator('.canvas-globe a.globe-pin[data-show-label]').first().waitFor();
    if (mobile) {
      await visit('Household budgets in London', 'Household budgets in London', '/cities/london#market-households',
        () => page.locator('h3#market-households:focus').waitFor());
      await visit('Show me halal investing in Queens', 'Halal investing in Queens', '/nyc/investing?borough=queens',
        () => page.locator('.fi-area-trigger').getByText('Queens', { exact: true }).waitFor());
      await visit('Queens halal investing launch plan', 'Halal investing launch plan for Queens',
        '/nyc/investing/launch-plans/queens', () => plan('Queens halal investing launch plan'));
    } else {
      await visit('Ninety day plan for SF', '90-day plan for San Francisco', '/#/entry/san-francisco', () => plan('San Francisco'));
      await visit('Show me spending in Auckland', 'Spending in Auckland', '/cities/auckland#market-spending', async () => {
        await page.locator('h3#market-spending:focus').waitFor();
        const spending = page.getByRole('article', { name: 'Auckland regional retail sales', exact: true });
        const latest = spending.getByRole('row').filter({ hasText: 'Sep 2026' });
        await latest.getByRole('cell', { name: '48,921', exact: true }).waitFor();
        await spending.getByText('+6.3%', { exact: true }).waitFor();
      });
    }
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}

try {
  await checkRoutes(true);
  await checkRoutes(false);
  console.log('Globe voice shortcuts to Queens research and launch plan, San Francisco plan and Auckland spending passed with Back focus.');
} finally { await browser.close(); }
