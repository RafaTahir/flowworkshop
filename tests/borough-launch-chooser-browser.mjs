/** Follow the generic NYC finance plan into a borough launch plan by touch, keyboard and reviewed voice. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const finance = '/#/entry/new-york?industry=52';
const chooser = '/nyc/investing/launch-plans';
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

async function spokenReview(page, phrase, activate) {
  await page.evaluate(text => { window.boroughLaunchTestTranscript = text; }, phrase);
  await activate(button(page, 'Speak a borough'));
  await activate(button(page, 'Finish speaking'));
  const review = page.getByRole('textbox', { name: 'Review your spoken answer', exact: true });
  await review.waitFor();
  assert.equal(await review.inputValue(), phrase);
  assert.equal(page.url(), origin + chooser);
  await activate(button(page, 'Use this answer'));
}

async function exercise(width) {
  const mobile = width === 320;
  const context = await browser.newContext({
    viewport: { width, height: 844 }, isMobile: mobile, hasTouch: mobile,
    acceptDownloads: true, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  try {
    await context.addInitScript(() => {
      // This fixture supplies only a local recognizer and a synthetic transcript.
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
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const activate = control => mobile ? control.tap() : control.press('Enter');
    const handoff = page.getByRole('link', { name: 'Choose a halal investing launch plan', exact: true });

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
    const [file] = await Promise.all([page.waitForEvent('download'), activate(button(page, 'Download plan'))]);
    assert.equal(file.suggestedFilename(), 'flow-nyc-queens-halal-investing-plan.txt');
    assert.equal(await file.failure(), null);
    const notes = await readFile(await file.path(), 'utf8');
    assert.match(notes, /^Queens, New York City \/ Halal investing launch plan$/m);
    assert.equal([...notes.matchAll(/^\[ \] /gm)].length, 6);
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
    console.log(width + 'px ' + (mobile ? 'touch' : 'keyboard') + ' passed finance handoff, five borough links, Back, six-task download and reviewed voice choices.');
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
