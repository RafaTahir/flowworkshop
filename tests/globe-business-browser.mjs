import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const base = new URL('/', process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
const button = (page, name) => page.getByRole('button', { name, exact: true });

async function visibleTarget(target) {
  await target.waitFor();
  assert.ok(await target.evaluate(async item => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const box = item.getBoundingClientRect();
    const visible = y => item.contains(document.elementFromPoint(box.x + box.width / 2, y));
    return item === document.activeElement && box.width >= 44 && box.height >= 44 &&
      box.left >= -1 && box.right <= innerWidth + 1 && visible(box.y + 5) && visible(box.bottom - 5);
  }), await target.innerText() + ' must remain focused and unobstructed');
}

try {
  for (const [width, height] of [[568, 320], [320, 720], [1320, 840]]) {
    const mobile = width === 320;
    const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile,
      reducedMotion: 'reduce', serviceWorkers: 'block' });
    context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 35_000);
    await context.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.includes('webgl') ? null : get.call(this, type, ...args);
      };
      window.SpeechRecognition = class {
        processLocally = false;
        static async available() { return 'available'; }
        start() {}
        stop() { this.onresult({ results: [[{ transcript: 'Compare hotels' }]] }); this.onend(); }
        abort() {}
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/market-workbook?**', route => route.fulfill({ json: { available: false, mode: null } }));
    const activate = item => mobile ? item.tap() : item.press('Enter');
    const chooser = page.locator('#gl-cities');
    const browse = chooser.locator('summary');
    const link = chooser.getByRole('link', { name: 'Find cities by business', exact: true });
    const open = button(chooser, 'Download research');
    const dialog = page.getByRole('dialog', { name: 'Find cities by business', exact: true });
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.locator('.canvas-globe a.globe-pin[data-show-label]').first().waitFor();
    await activate(browse);
    await open.waitFor();
    if (width === 568) {
      await activate(open);
      const reports = chooser.locator('.gl-reports a');
      assert.equal(await reports.count(), 21);
      await reports.last().focus();
      for (let i = 20; i >= 0; i--) {
        await visibleTarget(reports.nth(i));
        if (i) await page.keyboard.press('Shift+Tab');
      }
      await reports.last().focus();
      await page.keyboard.press('Escape');
      await open.and(page.locator(':focus')).waitFor();
      await visibleTarget(open);
    }
    assert.ok(await chooser.locator('.gl-city-list').evaluate(el => el.clientWidth + 1 >= el.scrollWidth));
    await activate(link);
    await page.waitForURL(base + '/pricing#by-business');
    await dialog.waitFor();
    await button(dialog, 'Food pickup').waitFor();
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await link.and(page.locator(':focus')).waitFor();
    await visibleTarget(link);
    if (width !== 568) {
      if (mobile) await activate(browse);
      const mic = button(page, mobile ? 'Say a city' : 'Speak a city');
      await activate(mic);
      await activate(button(page, 'Finish speaking'));
      const use = button(page, 'Use Compare hotels');
      await use.waitFor();
      assert.equal(page.url(), base + '/');
      await activate(use);
      await page.waitForURL(base + '/pricing#by-business-hotels');
      await button(dialog, 'Sydney').waitFor();
      assert.equal(await dialog.locator('[aria-pressed=true]').count(), 0);
      assert.ok(await button(dialog, 'Compare cities').isDisabled());
      await page.goBack({ waitUntil: 'domcontentloaded' });
      await (mobile ? mic : link).and(page.locator(':focus')).waitFor();
    }
    assert.deepEqual(errors, []);
    await context.close();
    console.log(width + 'px globe business chooser, explicit pair selection and focus passed.');
  }
} finally { await browser.close(); }
