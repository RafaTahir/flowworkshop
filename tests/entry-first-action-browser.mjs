/** Verify first-action placement and checklist behavior against a running Flow preview. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:5173').origin;
const homeUrl = origin + '/#/nyc';
const planUrl = origin + '/#/entry/new-york';
const customerTask = 'Talk to potential customers';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

function task(page, title) {
  return page.getByRole('checkbox', { name: title, exact: true });
}

function nextAction(page, day, title) {
  return page.getByRole('button', { name: `View next task · By day ${day} ${title}`, exact: true });
}

async function expectProgress(page, done) {
  await page.getByText(`${done} of 6 tasks complete`, { exact: true }).waitFor();
  assert.equal(await page.getByRole('progressbar', { name: 'Action plan progress' }).getAttribute('value'), String(done));
}

async function expectFocus(target) {
  await target.waitFor();
  assert.equal(await target.evaluate(el => el === document.activeElement), true);
}

async function withPage(width, exercise) {
  const mobile = width <= 360;
  const context = await browser.newContext({
    viewport: { width, height: 800 }, isMobile: mobile, hasTouch: mobile,
    serviceWorkers: 'block', reducedMotion: 'reduce',
  });
  try {
    await context.route('**/*', route => {
      const request = route.request();
      return new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    const errors = [];
    page.setDefaultTimeout(30_000);
    page.setDefaultNavigationTimeout(45_000);
    page.on('pageerror', error => errors.push(error.message));
    await exercise(page, mobile ? control => control.tap() : control => control.press('Enter'));
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function verifyOpening(page, activate, width) {
  await page.goto(homeUrl, { waitUntil: 'domcontentloaded' });
  await page.getByText('Get a downloadable 90-day checklist with local evidence and a first offer to test.', { exact: true }).waitFor();
  await activate(page.getByRole('link', { name: 'Open the New York market-entry plan', exact: true }));
  await page.waitForURL(planUrl);
  await page.getByRole('heading', { name: 'New York City', exact: true }).waitFor();
  await expectProgress(page, 0);
  await page.getByText('All industries · Your download includes a 6-task checklist for the first 90 days, market evidence and source links.', { exact: true }).waitFor();
  assert.equal(await page.getByText('What you’ll create', { exact: true }).count(), 3);
  const next = nextAction(page, 30, customerTask);
  const first = task(page, customerTask);
  const instructionId = await first.getAttribute('aria-describedby');
  const instruction = await first.locator('#' + instructionId).innerText();
  const preview = next.getByText(instruction, { exact: true });
  const [card, text] = await Promise.all([next.boundingBox(), preview.boundingBox()]);
  assert.ok(card && text && card.y >= 0 && card.y + card.height <= 800, 'The entire next action must be in the first viewport');
  assert.equal(await page.evaluate(() => window.scrollY), 0);
  assert.ok(await page.evaluate(viewport => document.documentElement.scrollWidth <= viewport + 1, width));
  const utilities = [
    ['button', 'Download plan'], ['button', 'Save plan'], ['button', 'Copy public link'], ['link', 'Change industry'],
    ['link', 'Muslim markets in New York'], ['link', 'Research all 20 industries'],
  ];
  for (const [role, name] of utilities) {
    const bounds = await page.getByRole('main').getByRole(role, { name, exact: true }).boundingBox();
    assert.ok(bounds && bounds.y >= card.y + card.height, name + ' belongs below the next action');
  }
  console.log(`${width}×800 first instruction at y=${Math.round(text.y)}–${Math.round(text.y + text.height)}, action at y=${Math.round(card.y)}–${Math.round(card.y + card.height)}`);
  await activate(next);
  await expectFocus(first);
  assert.equal(await first.getAttribute('aria-checked'), 'false');
  await expectProgress(page, 0);
}

try {
  for (const width of [360, 320]) {
    await withPage(width, (page, activate) => verifyOpening(page, activate, width));
  }
  await withPage(1440, async (page, activate) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem('flow-test-seeded')) return;
      sessionStorage.setItem('flow-test-seeded', 'yes');
      localStorage.setItem('flow-public-action-step-v1:[broken', '1');
      localStorage.setItem('flow-public-action-step-v1:["new-york","all","customers"]', 'invalid');
      localStorage.setItem('flow-public-action-step-v1:["new-york","all","unknown"]', '1');
    });
    await verifyOpening(page, activate, 1440);

    await page.keyboard.press('Space');
    await expectProgress(page, 1);
    await nextAction(page, 30, 'Compare three alternatives').waitFor();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectProgress(page, 1);
    await nextAction(page, 30, 'Compare three alternatives').waitFor();
    await page.getByRole('link', { name: '‹ Home', exact: true }).press('Enter');
    await page.locator('#gl-cities > summary').press('Enter');
    await page.locator('#gl-cities a[data-city="new-york"]').press('Enter');
    await page.getByRole('link', { name: 'New York planning overview', exact: true }).press('Enter');
    await page.getByRole('link', { name: /^Continue your plan New York City/ }).press('Enter');
    await page.waitForURL(planUrl);
    await expectProgress(page, 1);

    await page.goto(planUrl + '?industry=unknown&day=60', { waitUntil: 'domcontentloaded' });
    await page.getByText('This industry is unavailable for New York City. Showing the all-industry plan.', { exact: true }).waitFor();
    const day60 = page.getByRole('heading', { name: 'Run one small pilot', exact: true });
    await page.waitForFunction(() => document.activeElement?.textContent === 'Run one small pilot');
    await expectFocus(day60);
    await expectProgress(page, 1);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.activeElement?.textContent === 'Run one small pilot');

    for (const checkbox of await page.getByRole('checkbox').all()) {
      if (await checkbox.getAttribute('aria-checked') === 'false') await checkbox.press('Space');
    }
    await expectProgress(page, 6);
    await page.getByText('Plan complete. Download your checklist and market evidence.', { exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: /^View next task/ }).count(), 0);
    const reopen = task(page, 'Choose your next move');
    await reopen.press('Space');
    await expectProgress(page, 5);
    await nextAction(page, 90, 'Choose your next move').press('Enter');
    await expectFocus(reopen);
    assert.equal(await reopen.getAttribute('aria-checked'), 'false');
    await expectProgress(page, 5);
  });
  console.log('First action, retained controls, malformed progress, reopen/reload, completed plan and phase deep link passed.');
} finally {
  await browser.close();
}
