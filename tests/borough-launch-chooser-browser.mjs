/** Follow the globe, New York guide, finance and reviewed voice choices into a borough's downloadable investing plan. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const timeout = Number(process.env.FLOW_BROWSER_TIMEOUT) || 30_000;
const newYorkGuide = '/cities/new-york';
const finance = '/#/entry/new-york?industry=52';
const picker = '/#/markets/new-york';
const chooser = '/nyc/investing/launch-plans';
const guideLaunchLabel = 'Get a halal investing launch plan';
const boroughs = ['Bronx', 'Brooklyn', 'Manhattan', 'Queens', 'Staten Island'];
const paths = Object.fromEntries(boroughs.map(name => [name, chooser + '/' + name.toLowerCase().replace(' ', '-')]));
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

const button = (page, name) => page.getByRole('button', { name, exact: true });
const tileNav = page => page.getByRole('navigation', { name: 'Borough launch plans', exact: true });
const tile = (page, name) => tileNav(page).getByRole('link', { name, exact: true });

async function expectChooser(page, names = boroughs) {
  await page.waitForURL(origin + chooser);
  await page.getByRole('heading', { name: 'Choose a borough for your investing launch', level: 1, exact: true }).waitFor();
  for (const name of names) {
    const control = tile(page, name);
    await control.waitFor();
    assert.equal(await control.evaluate(element => element.tagName), 'A');
    assert.equal(await control.getAttribute('href'), paths[name]);
  }
  assert.equal(await tileNav(page).getByRole('link').count(), names.length);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function expectPlan(page, name) {
  await page.waitForURL(origin + paths[name]);
  await page.getByRole('heading', { level: 1, name: name + ' halal investing launch plan', exact: true }).waitFor();
  const tracker = page.getByRole('region', { name: 'Your 90-day plan', exact: true });
  await tracker.getByText('0 of 6 tasks complete', { exact: true }).waitFor();
  assert.equal(await tracker.getByRole('checkbox').count(), 6);
}

async function spokenReview(page, phrase, activate, { opener = 'Speak a borough', cancel = false } = {}) {
  const initial = page.url();
  await page.evaluate(text => { window.boroughLaunchTestTranscript = text; }, phrase);
  await activate(button(page, opener));
  await activate(button(page, 'Finish speaking'));
  const review = page.getByRole('textbox', { name: 'Review your spoken answer', exact: true });
  await review.waitFor();
  assert.equal(await review.inputValue(), phrase);
  assert.equal(page.url(), initial, 'Reviewing the transcript must preserve the current page');
  await activate(button(page, cancel ? 'Cancel' : 'Use this answer'));
}

async function tabTo(page, link) {
  for (let i = 0; i < 35; i++) {
    if (await link.evaluate(node => document.activeElement === node)) return;
    await page.keyboard.press('Tab');
  }
  assert.fail('Keyboard Tab did not reach ' + await link.innerText());
}

async function downloadQueens(page, trigger, activate) {
  const [file] = await Promise.all([page.waitForEvent('download'), activate(trigger)]);
  assert.equal(file.suggestedFilename(), 'flow-nyc-queens-halal-investing-plan.txt');
  assert.equal(await file.failure(), null);
  const notes = await readFile(await file.path(), 'utf8');
  assert.match(notes, /^Queens, New York City \/ Halal investing launch plan$/m);
  assert.equal([...notes.matchAll(/^\[ \] /gm)].length, 6);
  assert.deepEqual([...notes.matchAll(/^DAY (\d+) ·/gm)].map(match => match[1]), ['30', '60', '90']);
  assert.match(notes, /Invite adults in Queens/);
  assert.match(notes, /https?:\/\//);
}

async function fromHome(page, { mobile, hydrated }) {
  const activate = async control => {
    if (mobile) return control.tap();
    await tabTo(page, control);
    await page.keyboard.press('Enter');
  };
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  const home = page.getByRole('heading', { name: 'Choose a city', exact: true });
  await home.waitFor();
  if (hydrated) {
    await page.locator('#gl-world .canvas-globe').waitFor();
    await activate(page.locator('#gl-cities > summary').filter({ hasText: 'Browse cities' }));
  }
  // With JavaScript disabled the full directory is already visible under the globe poster.
  const directory = page.getByRole('navigation', { name: hydrated ? 'City guides' : 'Browse cities', exact: true });
  const newYork = directory.getByRole('link', { name: 'New York City', exact: true });
  await newYork.waitFor();
  assert.equal(await newYork.getAttribute('href'), newYorkGuide);
  await activate(newYork);
  await page.waitForURL(origin + newYorkGuide);
  if (hydrated) await page.locator('.city-report-opener').waitFor();
  const launch = page.getByRole('link', { name: guideLaunchLabel, exact: true });
  await launch.waitFor();
  assert.equal(await launch.getAttribute('href'), chooser);
  if (mobile) {
    const bounds = await launch.evaluate(link => {
      const { left, right, top, bottom, width, height } = link.getBoundingClientRect();
      const hit = document.elementFromPoint(left + width / 2, top + height / 2);
      return { left, right, top, bottom, hittable: link.contains(hit) };
    });
    assert.ok(bounds.left >= 0 && bounds.right <= 320 && bounds.top >= 0 && bounds.bottom <= 844 && bounds.hittable,
      'The New York guide launch link must be visible and tappable at 320×844: ' + JSON.stringify(bounds));
  }
  await activate(launch);
  await page.waitForURL(origin + chooser);
  const nav = page.getByRole('navigation', { name: hydrated ? 'Borough launch plans' : 'Borough plans', exact: true });
  const queens = nav.getByRole('link', { name: 'Queens', exact: true });
  await queens.waitFor();
  assert.equal(await queens.getAttribute('href'), paths.Queens);
  await activate(queens);
  await page.waitForURL(origin + paths.Queens);
  if (hydrated) await expectPlan(page, 'Queens');
  const download = hydrated ? button(page, 'Download plan') : page.getByRole('link', { name: 'Download the unfilled Queens plan', exact: true });
  await downloadQueens(page, download, activate);
  await page.goBack();
  await page.waitForURL(origin + chooser);
  await queens.waitFor();
  await page.goBack();
  await page.waitForURL(origin + newYorkGuide);
  await launch.waitFor();
  await page.goBack();
  await page.waitForURL(origin + '/');
  await home.waitFor();
  await newYork.waitFor();
  if (hydrated) await page.waitForFunction(() => document.activeElement?.matches('nav a[data-city="new-york"]'));
}

async function pickerVoice(page, activate) {
  const opener = 'Speak your answer';
  const review = (phrase, cancel = false) => spokenReview(page, phrase, activate, { opener, cancel });
  const loadPicker = async () => {
    await page.goto(origin + picker, { waitUntil: 'domcontentloaded' });
    await button(page, opener).waitFor();
  };
  await loadPicker();
  await review('a halal investing launch plan for Queens', true);
  assert.equal(page.url(), origin + picker);
  await page.getByRole('heading', { name: 'Which industry?', exact: true }).waitFor();
  for (const phrase of ['I want a New York City halal investing launch plan', 'halal investing app']) {
    await review(phrase);
    await expectChooser(page);
    await page.goBack();
    await page.waitForURL(origin + picker);
  }
  await review('a halal investing launch plan for Queens');
  await expectPlan(page, 'Queens');
  for (const phrase of ['a halal investing launch plan for Queens or Brooklyn', 'I do not want a halal investing launch plan for Queens']) {
    await loadPicker();
    await review(phrase);
    // A picker hint or a choice of boroughs is valid. No borough can be silently inferred.
    await page.waitForFunction(() => location.pathname !== '/' || document.querySelector('.fe-picker [role="status"]')?.textContent);
    assert.ok([origin + picker, origin + chooser].includes(page.url()), phrase + ' led to ' + page.url());
    if (page.url() === origin + chooser) {
      assert.ok(await tileNav(page).getByRole('link').count() > 1);
    } else {
      assert.ok((await page.locator('.fe-picker [role="status"]').innerText()).trim());
    }
  }
  for (const [phrase, industry] of [['finance', '52'], ['fintech', '52'], ['stock screening', '52'], ['grocery store', '44-45']]) {
    await loadPicker();
    await review(phrase);
    await page.waitForURL(origin + '/#/entry/new-york?industry=' + industry);
    await button(page, 'Download plan').waitFor();
  }
  await page.goto(origin + '/nyc/industries', { waitUntil: 'domcontentloaded' });
  await spokenReview(page, 'halal investing app', activate, { opener: 'Speak an industry or measure' });
  await page.waitForURL(origin + '/nyc/industries/52');
  await page.getByRole('heading', { name: 'Finance and Insurance', exact: true }).waitFor();
}

async function exercise(width) {
  const mobile = width === 320;
  const context = await browser.newContext({
    viewport: { width, height: 844 }, isMobile: mobile, hasTouch: mobile,
    acceptDownloads: true, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  try {
    await context.addInitScript(() => {
      // Exercise the site's canvas fallback without depending on a WebGL driver.
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.includes('webgl') ? null : getContext.call(this, type, ...args);
      };
      // Supply only a local recognizer and a synthetic transcript for voice review.
      window.SpeechRecognition = class {
        processLocally = false;
        static async available({ processLocally }) {
          return processLocally ? 'available' : 'unavailable';
        }
        start() { if (!this.processLocally) throw new Error('Local recognition required'); }
        abort() {}
        stop() {
          this.onresult({ results: [[{ transcript: window.boroughLaunchTestTranscript }]] });
          this.onend();
        }
      };
    });
    const page = await context.newPage();
    page.setDefaultTimeout(timeout);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const activate = control => mobile ? control.tap() : control.press('Enter');
    const handoff = page.getByRole('link', { name: 'Choose a halal investing launch plan', exact: true });

    await fromHome(page, { mobile, hydrated: true });
    await page.goto(origin + finance, { waitUntil: 'domcontentloaded' });
    await handoff.waitFor();
    assert.equal(await handoff.getAttribute('href'), chooser);
    await activate(handoff);
    await expectChooser(page);
    if (!mobile) {
      const links = tileNav(page).getByRole('link');
      await links.first().focus();
      for (let i = 0; i < boroughs.length; i++) {
        assert.ok(await links.nth(i).evaluate(el => el === document.activeElement), 'Each native borough link is tabbable');
        if (i + 1 < boroughs.length) await page.keyboard.press('Tab');
      }
    }
    await activate(tile(page, 'Queens'));
    await expectPlan(page, 'Queens');
    await downloadQueens(page, button(page, 'Download plan'), activate);
    await page.goBack();
    await expectChooser(page);
    await page.goBack();
    await page.waitForURL(origin + finance);
    await handoff.waitFor();

    await page.goto(origin + chooser, { waitUntil: 'domcontentloaded' });
    await expectChooser(page);
    await spokenReview(page, 'Queens or Brooklyn', activate);
    await expectChooser(page, ['Queens', 'Brooklyn']);
    await activate(button(page, 'Show all boroughs'));
    await expectChooser(page);
    await spokenReview(page, 'Staten Island', activate);
    await expectPlan(page, 'Staten Island');
    await page.goBack();
    await expectChooser(page);

    if (mobile) {
      await pickerVoice(page, activate);
      await page.goto(origin + '/nyc/investing', { waitUntil: 'domcontentloaded' });
      const guideLink = page.getByRole('main').locator('a[href="' + chooser + '"]').first();
      await activate(guideLink);
      await expectChooser(page);
      await page.goto(origin + '/nyc/muslim-markets?borough=queens', { waitUntil: 'domcontentloaded' });
      const atlasLink = page.getByRole('region', { name: 'Selected borough details' }).locator('a[href="' + paths.Queens + '"]');
      await activate(atlasLink);
      await expectPlan(page, 'Queens');
    }
    assert.deepEqual(errors, []);
    console.log(width + 'px ' + (mobile ? 'touch' : 'keyboard') + ' passed globe → New York → Queens → six-task download, finance handoff, borough links, Back and reviewed voice.');
  } finally {
    await context.close();
  }
}

try {
  await exercise(320);
  await exercise(1280);
  const native = await browser.newContext({ javaScriptEnabled: false, isMobile: true, hasTouch: true,
    viewport: { width: 320, height: 844 }, serviceWorkers: 'block', acceptDownloads: true });
  try {
    native.setDefaultTimeout(timeout);
    await fromHome(await native.newPage(), { mobile: true, hydrated: false });
    console.log('320px JavaScript-disabled globe → New York → Queens → native plan file and Back passed.');
  } finally {
    await native.close();
  }
} finally {
  await browser.close();
}
