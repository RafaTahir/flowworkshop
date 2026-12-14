/** A new notebook should lead straight to evidence and keep its place on a trip to downloads. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const url = new URL('/#/plan/notebook', process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').href;
const button = (root, name) => root.getByRole('button', { name, exact: true });

// Observe the app's own scroll and focus changes without scrolling the target into view for it.
async function reachable(control, focused = false) {
  await control.waitFor();
  const ready = await control.evaluate(async (el, focused) => {
    for (let frame = 0; frame < 60; frame++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      const r = el.getBoundingClientRect();
      if ((!focused || document.activeElement === el) && r.top >= -1 && r.bottom <= innerHeight + 1 &&
          r.left >= -1 && r.right <= innerWidth + 1 && r.height > 0 && r.width > 0 &&
          el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) return true;
    }
    return false;
  }, focused);
  assert.ok(ready, 'Expected a reachable ' + (focused ? 'focused ' : '') + String(control));
}

const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
try {
  for (const mobile of [true, false]) {
    const context = await browser.newContext({
      viewport: mobile ? { width: 320, height: 844 } : { width: 1280, height: 900 },
      isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', serviceWorkers: 'block',
    });
    context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 45_000);
    await context.route('**/*', route => new URL(route.request().url()).origin === new URL(url).origin ? route.continue() : route.abort());
    const page = await context.newPage();
    const errors = [], downloads = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('download', file => downloads.push(file.suggestedFilename()));
    const activate = control => mobile ? control.tap() : control.press('Enter');
    const first = page.locator('.workspace-next-actions').getByRole('button').first();
    const jump = button(page.locator('.workspace-titlebar'), 'Downloads');
    const files = page.getByRole('region', { name: 'Download saved research', exact: true });
    const scope = files.getByRole('group', { name: 'Cities to download', exact: true });
    const nav = page.getByRole('navigation', { name: 'Workspace views', exact: true });

    async function checkStep(city) {
      await first.waitFor();
      const text = await first.innerText();
      for (const word of ['Demand', city, 'Add evidence']) assert.ok(text.includes(word), text);
    }
    async function visitFiles(initial = false) {
      await activate(jump);
      const current = initial ? 'Both cities' : 'Manila';
      await reachable(button(scope, current), true);
      assert.equal(await button(scope, current).getAttribute('aria-pressed'), 'true');
      assert.equal(page.url(), url);
      if (initial) await activate(button(scope, 'Manila'));
      assert.equal(await button(scope, 'Manila').getAttribute('aria-pressed'), 'true');
      await activate(button(files, 'Back to research'));
      await reachable(jump, true);
      assert.equal(page.url(), url);
    }

    await page.goto(url);
    await page.getByRole('heading', { name: 'Market workspace', exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await checkStep('Jakarta');
    await reachable(first);
    await reachable(jump);
    if (mobile) {
      for (const width of [320, 360, 375, 390, 540, 541, 760, 761, 768, 820]) {
        await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
        await reachable(first);
        const header = page.getByRole('navigation', { name: 'Main navigation', exact: true });
        assert.ok(await header.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Navigation clipped at ' + width);
        if (width <= 760) {
          const targets = await header.locator('a:visible, button:visible').evaluateAll(els => els.map(el => {
            const { top, width, height } = el.getBoundingClientRect();
            return { top, width, height };
          }));
          assert.equal(targets.length, 5);
          assert.ok(targets.every(r => r.top === targets[0].top && r.width >= 44 && r.height >= 44));
        }
      }
      await page.setViewportSize({ width: 320, height: 844 });
    }
    await activate(button(page, 'Focus Manila on map'));
    await checkStep('Manila');
    await activate(first);
    const drawer = page.getByRole('dialog', { name: 'Demand', exact: true });
    await drawer.waitFor();
    assert.ok(await drawer.evaluate(el => el instanceof HTMLDialogElement && el.open && el.matches(':modal')));
    const city = drawer.getByRole('group', { name: 'City', exact: true });
    assert.equal(await city.getAttribute('data-value'), 'manila');
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'hidden' });
    await reachable(first, true);
    await visitFiles(true);
    await visitFiles();

    for (const [name, title] of [['Compare cities', 'Compare cities'], ['Evidence', 'Evidence ledger'], ['Overview', 'Market workspace']]) {
      const view = nav.getByRole('button', { name: new RegExp('^' + name) });
      await activate(view);
      await page.getByRole('heading', { name: title, exact: true }).waitFor();
      assert.equal(await view.getAttribute('aria-current'), 'page');
      assert.equal(await page.locator('.city-signal-active').getAttribute('data-city'), 'manila');
      assert.equal(page.url(), url);
      await visitFiles();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + ' overflow');
    }
    await checkStep('Manila');
    assert.deepEqual(downloads, []);
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('Notebook first evidence action, native drawer, download scope and return focus passed at 320px and 1280px.');
} finally {
  await browser.close();
}
