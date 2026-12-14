/** Exercise the two-city research picker against a local production preview. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { releasedCities } from '../src/data/cityReleases.ts';
import { marketSignals } from '../src/features/cities/marketSignals/index.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const timeout = Number(process.env.FLOW_BROWSER_TIMEOUT) || 30_000;
const browser = await chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL || 'chrome' });
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const normalize = text => text.replace(/\s+/g, ' ').trim();

async function checkPreview(dialog, key) {
  assert.equal(releasedCities.length, 24);
  for (const { id, name } of releasedCities) {
    const tile = button(dialog, name);
    assert.equal(await tile.count(), 1, name + ' must have one exact accessible city label');
    const preview = await tile.evaluate(el => {
      const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      const nodes = ids.map(id => document.getElementById(id));
      return {
        text: nodes.map(node => node?.textContent ?? '').join(' '),
        visible: nodes.length > 0 && nodes.every(node => node && el.closest('dialog').contains(node)
          && node.getBoundingClientRect().height > 0 && getComputedStyle(node).visibility !== 'hidden'),
        fits: el.scrollWidth <= el.clientWidth + 1,
      };
    });
    assert.ok(preview.visible && preview.fits, name + ' needs a visible description that fits the tile');
    const series = marketSignals[id][key];
    const values = [series.title, series.period, series.unit];
    for (const value of values) {
      assert.ok(normalize(preview.text).includes(normalize(value)), name + ' ' + key + ' preview missing ' + value);
    }
  }
}

async function checkLayout(dialog) {
  const bounds = await dialog.evaluate(node => {
    const rect = node.getBoundingClientRect();
    return {
      inside: rect.left >= -1 && rect.right <= innerWidth + 1 && rect.top >= -1 && rect.bottom <= innerHeight + 1,
      fits: node.scrollWidth <= node.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1,
    };
  });
  assert.ok(bounds.inside && bounds.fits, 'The dialog and page fit without horizontal scrolling');
}

async function exercise(width) {
  const mobile = width === 320;
  const context = await browser.newContext({
    viewport: { width, height: 850 }, isMobile: mobile, hasTouch: mobile,
    reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  const errors = [];
  const activate = control => mobile ? control.tap() : control.press('Enter');
  try {
    context.setDefaultTimeout(timeout);
    // Use SpeakAnswer's device-dictation review path without a recognizer or microphone.
    await context.addInitScript(() => {
      for (const key of ['SpeechRecognition', 'webkitSpeechRecognition', 'MediaRecorder']) {
        Object.defineProperty(window, key, { value: undefined, configurable: true });
      }
      Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true });
    });
    await context.route('**/api/market-workbook**', route => {
      if (route.request().method() !== 'GET') errors.push('Unexpected workbook request ' + route.request().method());
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ available: false, mode: null }) });
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/pricing?city=nairobi&compare=london', { waitUntil: 'domcontentloaded' });
    await button(page, 'Change Nairobi').waitFor();
    const dialog = page.getByRole('dialog');
    const london = button(dialog, 'London');
    const original = button(page, 'Change London');
    async function open(key) {
      await activate(original);
      await dialog.waitFor();
      await london.waitFor();
      await page.waitForFunction(() => document.activeElement?.matches('dialog button[aria-pressed="true"]'));
      assert.equal(await london.evaluate(el => el === document.activeElement), true);
      assert.equal(await button(dialog, 'Nairobi').isEnabled(), false);
      const visible = await london.evaluate(el => {
        const row = el.getBoundingClientRect();
        const box = el.closest('dialog');
        const header = box.querySelector('header').getBoundingClientRect();
        return row.top >= header.bottom - 1 && row.bottom <= box.getBoundingClientRect().bottom + 1
          && el.contains(document.elementFromPoint(row.x + row.width / 2, row.y + row.height / 2));
      });
      assert.ok(visible, width + 'px selected city should be visible below the picker header');
      await checkLayout(dialog);
      await checkPreview(dialog, key);
    }
    async function expectReturn(city) {
      await dialog.waitFor({ state: 'hidden' });
      const trigger = button(page, 'Change ' + city);
      await trigger.waitFor();
      assert.equal(await trigger.evaluate(el => document.activeElement === el), true, 'Return focus to ' + city);
    }
    for (const [topic, key] of [['Local demand', 'demand'], ['Competitors', 'competition']]) {
      await activate(button(page, topic));
      const before = page.url();
      await open(key);
      await page.keyboard.press('Escape');
      await expectReturn('London');
      assert.equal(page.url(), before, 'Escape preserves the city pair and topic');
    }

    await activate(button(page, 'Spending'));
    const before = page.url();
    assert.equal(new URL(before).searchParams.get('topic'), 'spending');
    await open('spending');
    for (const region of ['Oceania', 'Americas', 'Middle East']) {
      await activate(button(dialog, 'Regions'));
      await activate(button(dialog, region));
      const heading = dialog.getByRole('heading', { name: region, exact: true });
      // The jump button has the same text as the heading until the next frame.
      await heading.and(page.locator(':focus')).waitFor();
      assert.ok(await heading.evaluate(el => el.getBoundingClientRect().top >= el.closest('dialog').querySelector('header').getBoundingClientRect().bottom - 1));
      assert.equal(page.url(), before);
    }
    async function dictate(transcript, confirmation) {
      await activate(button(dialog, 'Speak a city'));
      const editor = dialog.getByRole('textbox', { name: 'Review your spoken answer', exact: true });
      await editor.fill(transcript);
      const use = button(dialog, confirmation);
      await use.waitFor();
      await checkLayout(dialog);
      assert.equal(await editor.inputValue(), transcript);
      assert.equal(page.url(), before, 'Review must leave the original pair and topic in place');
      assert.equal(await london.getAttribute('aria-pressed'), 'true');
      await activate(use);
    }
    for (const [name, message] of [['Atlantis', /say one city name/i], ['Nairobi', /Nairobi/i]]) {
      await dictate(name, 'Use this answer');
      await dialog.getByRole('status').filter({ hasText: message }).waitFor();
      assert.equal(page.url(), before, name + ' must leave the original pair in place');
      assert.equal(await london.getAttribute('aria-pressed'), 'true');
      await checkLayout(dialog);
    }
    await dictate('Tokyo', 'Use Tokyo');
    await expectReturn('Tokyo');
    const params = new URL(page.url()).searchParams;
    assert.equal(params.get('city'), 'nairobi');
    assert.equal(params.get('compare'), 'tokyo');
    assert.equal(params.get('topic'), 'spending');
    for (const id of ['nairobi', 'tokyo']) {
      await page.getByRole('table', { name: marketSignals[id].spending.title, exact: true }).waitFor();
    }
    assert.deepEqual(errors, []);
    console.log(width + 'px city previews, focus, Escape, rejected choices and confirmed spending switch passed.');
  } finally {
    await context.close();
  }
}

try {
  await exercise(320);
  await exercise(1280);
} finally {
  await browser.close();
}
