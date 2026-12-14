/** Exercise the public atlas, investing guide and screening pilot in a fresh browser tab. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:5173').origin;
const atlas = '/nyc/muslim-markets';
const guide = '/nyc/investing';
const pilot = guide + '/pilot';
const queens = atlas + '?borough=queens&layer=affiliation';
const brooklyn = atlas + '?borough=brooklyn';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

async function expectBorough(page, path, borough, layer) {
  await page.waitForURL(origin + path);
  await page.getByRole('region', { name: 'Selected borough details' })
    .getByRole('heading', { name: borough, exact: true, level: 2 }).waitFor();
  await page.getByRole('group', { name: 'Map layer' }).getByRole('button', { name: layer, exact: true, pressed: true }).waitFor();
}

async function expectMapFocus(page) {
  await page.waitForFunction(() => {
    const topic = document.querySelector('.nyc-map-tools button[aria-pressed="true"]');
    if (!topic || document.activeElement !== topic) return false;
    const box = topic.getBoundingClientRect();
    return box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth &&
      topic.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
  });
}

function link(page, name) {
  return page.locator('#fe-content').getByRole('link', { name, exact: true });
}

async function expectGuideReturn(page, path, selection) {
  for (const name of ['‹ Muslim markets in New York', 'Open the borough map']) {
    const control = link(page, name);
    await control.waitFor();
    assert.equal(await control.getAttribute('href'), path);
  }
  const back = link(page, '‹ Muslim markets in New York');
  assert.equal(await back.getAttribute('aria-describedby'), selection ? 'fi-map-context' : null);
  const context = page.locator('#fi-map-context');
  if (selection) {
    await context.waitFor();
    assert.equal(await context.innerText(), selection);
  } else assert.equal(await context.count(), 0);
  const label = selection?.split(' · ')[0] ?? 'NYC';
  const scope = new URL(path, origin).searchParams.get('borough') ?? 'citywide';
  const kitTitle = 'Download ' + label + ' research kit (ZIP)';
  const filename = 'flow-nyc-' + scope + '-investing-kit.zip';
  if (new URL(page.url()).searchParams.has('filter')) {
    await page.getByRole('button', { name: kitTitle, exact: true }).waitFor();
  } else {
    const kit = link(page, kitTitle);
    assert.equal(await kit.getAttribute('href'), guide + '/' + filename);
    assert.equal(await kit.getAttribute('download'), filename);
  }
  const description = await page.locator('#fi-kit-summary').innerText();
  assert.ok(description.includes(selection ? label + ' launch plan' : 'all five borough plans'));
  assert.ok(description.includes('$10,000'));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
}

try {
  for (const width of [320, 1280]) {
    const mobile = width === 320;
    const context = await browser.newContext({
      viewport: { width, height: 844 }, isMobile: mobile, hasTouch: mobile,
      serviceWorkers: 'block', reducedMotion: 'reduce',
    });
    context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT || 45_000));
    try {
      const page = await context.newPage();
      const activate = control => mobile ? control.tap() : control.press('Enter');
      await page.goto(origin + atlas + '?layer=affiliation');
      await activate(page.getByRole('region', { name: 'Borough map' }).getByRole('button', { name: /^Queens\b/ }));
      await expectBorough(page, queens, 'Queens', 'Muslim affiliation');
      const openGuide = link(page, 'Open the investing guide');
      await activate(openGuide);
      await expectGuideReturn(page, queens, 'Queens · Muslim affiliation');
      await page.goBack();
      await expectBorough(page, queens, 'Queens', 'Muslim affiliation');
      await expectMapFocus(page);

      await activate(openGuide);
      await activate(page.getByRole('button', { name: 'Screening', exact: true }));
      await page.waitForURL(origin + guide + '?filter=screening');
      await page.reload();
      await expectGuideReturn(page, queens, 'Queens · Muslim affiliation');
      await activate(link(page, '‹ Muslim markets in New York'));
      await expectBorough(page, queens, 'Queens', 'Muslim affiliation');
      await expectMapFocus(page);

      const profile = page.getByRole('region', { name: 'Selected borough details' });
      const runTest = profile.getByRole('link', { name: 'Run the one-question screening test' });
      await profile.getByText(/^Download a tally of volunteers’ choices/).waitFor();
      await activate(runTest);
      await page.waitForURL(origin + pilot + '/queens');
      await page.getByRole('button', { name: 'Start an interview' }).waitFor();
      await page.goBack();
      await expectBorough(page, queens, 'Queens', 'Muslim affiliation');
      await activate(runTest);
      const launchPlan = link(page, 'Open the Queens halal investing launch plan');
      const launchPath = '/nyc/investing/launch-plans/queens?day=90';
      assert.equal(await launchPlan.getAttribute('href'), launchPath);
      await activate(launchPlan);
      await page.waitForURL(origin + launchPath);
      await page.getByRole('heading', { name: 'Queens halal investing launch plan', exact: true }).waitFor();
      await activate(link(page, 'Run the one-question screening test'));
      await page.waitForURL(origin + pilot + '/queens');
      assert.equal(await launchPlan.getAttribute('href'), launchPath);
      await activate(link(page, '‹ Investing guide'));
      await expectGuideReturn(page, queens, 'Queens · Muslim affiliation');
      await activate(link(page, 'Open the borough map'));
      await expectBorough(page, queens, 'Queens', 'Muslim affiliation');
      await expectMapFocus(page);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

      await page.goto(origin + brooklyn);
      await expectBorough(page, brooklyn, 'Brooklyn', 'Islamic finance programs');
      await runTest.waitFor();
      await activate(page.getByRole('button', { name: 'Halal school meals', exact: true }));
      await expectBorough(page, brooklyn + '&layer=schools', 'Brooklyn', 'Halal school meals');
      assert.equal(await runTest.count(), 0);
      // Browser Back to a specific section must honor its own focus destination.
      const roster = brooklyn + '&layer=schools#summer-halal-meal-locations';
      await page.goto(origin + roster);
      await page.waitForFunction(() => document.activeElement?.id === 'summer-halal-meal-locations');
      await activate(openGuide);
      await expectGuideReturn(page, brooklyn + '&layer=schools', 'Brooklyn · Halal school meals');
      await page.goBack();
      await expectBorough(page, roster, 'Brooklyn', 'Halal school meals');
      await page.waitForFunction(() => document.activeElement?.id === 'summer-halal-meal-locations');

      const direct = await context.newPage();
      await direct.goto(origin + guide);
      await expectGuideReturn(direct, atlas);
      await activate(link(direct, 'Run a customer test'));
      await direct.waitForURL(origin + pilot);
      assert.equal(await link(direct, 'Choose a borough for your launch plan').getAttribute('href'), '/nyc/investing/launch-plans');
      await direct.goBack();
      await activate(link(direct, 'Open the borough map'));
      await expectBorough(direct, atlas, 'Manhattan', 'Islamic finance programs');
      await expectMapFocus(direct);
      console.log(`${width}px ${mobile ? 'touch' : 'keyboard'} passed borough and topic, map focus, filters/reload, pilot, Back, fragment and direct guide.`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
