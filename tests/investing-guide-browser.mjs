/** Verify investing guide navigation, disclosures and downloads. Use pdftotext or FLOW_PDF_PYTHON with pypdf. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const guide = origin + '/nyc/investing';
const canonical = 'https://flowworkshop.vercel.app/nyc/investing';
const researchFilename = 'flow-nyc-halal-investing-research.txt';
const sections = { Products: 'fi-products', 'NYC demand': 'fi-demand', 'Launch checks': 'fi-checks' };
const zoyaName = 'Zoya Pro';
const musaffaName = 'Musaffa Premium';
const pennyName = 'Penny Pro';
const halalName = 'halal.sh Plus';
const halalTerms = [
  '$7/month or $70/year', 'free email alerts for three stocks', 'It cannot place trades or move money.',
  'Twelve monthly payments total $84 before tax.', 'Cancel before the trial ends', 'NYC availability and adoption have not been verified.',
];
const halalSources = [
  ['halal.sh · Free alerts and Plus features', 'https://halal.sh/'],
  ['halal.sh · Website plans and prices', 'https://halal.sh/plans'],
  ['halal.sh · Trial, renewal and refunds (§15)', 'https://halal.sh/terms'],
  ['halal.sh · How the screening ratios work', 'https://halal.sh/compliance-methodology'],
  ['halal.sh · Supported broker connections', 'https://halal.sh/supported-brokers'],
];
const screeningNames = [zoyaName, musaffaName, pennyName, halalName];
const pennyPrice = '$4.99 or $6.99 for one month';
const pennyTerms = [
  pennyPrice,
  'Apple’s US purchase list shows $4.99/month or $19.99/year.',
  'Penny’s website and app description show $6.99/month or $29.99/year.',
  'Check the renewal price before subscribing.',
  'Check the billing date in Apple Subscriptions and cancel at least 24 hours before the period ends.',
];
const pennySources = [
  ['Penny · US App Store description and purchases', 'https://apps.apple.com/us/app/penny-halal-portfolio-tracker/id6758650986'],
  ['Penny · Pricing and free web tools', 'https://www.getpenny.org/'],
  ['Penny · Screening rules and limitations', 'https://www.getpenny.org/methodology'],
  ['Apple · Manage an App Store subscription', 'https://support.apple.com/en-us/118428'],
];
const cashAccountName = 'Robinhood self-directed cash account';
const zoyaPrice = '$9.99 or $14.99 for one month';
const zoyaReadOnly = 'A standard Robinhood connection is read-only.';
const zoyaSummary = 'Stock status is free. Pro adds screening reports, alerts and order entry through supported brokers. ' + zoyaReadOnly;
const zoyaOrdering = [
  'Link a dedicated Robinhood Agentic Trading account from a desktop browser first.',
  'Once it syncs, select that account when entering an order in the Zoya phone app.',
];
const zoyaAccountSources = [
  ['Zoya · Which Robinhood account can place orders?', 'https://help.zoya.finance/en/articles/17570250-how-do-i-trade-with-my-robinhood-account-in-zoya'],
  ['Robinhood · Which account can an external app trade in?', 'https://robinhood.com/us/en/support/articles/agentic-trading-overview/'],
];
const zoyaRenewal = [
  'In Zoya, open Explore → Settings and check “Billing via.”',
  'Tap “Subscribed until…” to manage renewal through Apple, Google Play or Stripe.',
  'Paid access runs through the current billing cycle.',
];
const zoyaRenewalSources = [
  ['Zoya · Cancel a subscription', 'https://help.zoya.finance/en/articles/12003874-how-do-i-cancel-my-zoya-pro-subscription'],
  ['Zoya · Identify your biller and request a refund', 'https://help.zoya.finance/en/articles/13134471-how-do-i-request-a-refund-for-my-zoya-pro-subscription'],
];
const musaffaRenewal = [
  'For direct billing, manage your plan in the Musaffa dashboard.',
  'For an Apple-billed purchase, open Apple Subscriptions.',
  'Its terms exclude prepaid periods from automatic renewal, and its U.S. brochure lists the one-year prepayment as nonrefundable.',
];
const musaffaPrices = [
  '$20/month or $200 prepaid for one year',
  'The U.S. App Store lists Premium offers at $14.99 or $18 per month and $89.99 or $144.99 per year.',
];
const musaffaRenewalSources = [
  ['Musaffa U.S. App Store purchases', 'https://apps.apple.com/us/app/musaffa-halal-investing-app/id1614624968'],
  ['Musaffa U.S. Premium fee in Form ADV, Item 5C', 'https://musaffa.com/assets/Form-ADV-Part-2A.pdf#page=13'],
  ['Musaffa · Manage a direct subscription', 'https://musaffa.com/pricing/'],
  ['Musaffa · Renewal and cancellation terms, §5.5', 'https://musaffa.com/terms-of-use/'],
  ['Apple · Manage an App Store subscription', 'https://support.apple.com/en-us/118428'],
];
const cashOrderMinimum = 'Fractional orders start at $1 for eligible stocks and ETFs.';
const cashTransferTerms = [
  '$100 fee for full or partial outgoing brokerage transfers through ACATS.',
  'On a full transfer, Robinhood sells fractional shares and sends the cash later.',
  'On a partial transfer, the fractions stay in your Robinhood account.',
];
const cashAccountSources = [
  ['Robinhood · Fractional order eligibility', 'https://robinhood.com/us/en/support/articles/fractional-shares/'],
  ['Robinhood · Outbound transfers and fees', 'https://robinhood.com/us/en/support/articles/transfer-stocks-out-of-your-robinhood-account/'],
];
const storeUrl = 'https://apps.apple.com/us/app/zoya-halal-investing-app/id1447547610';
const customerPaths = {
  'Run a customer test': '/nyc/investing/pilot',
  'Compare paid pilots': '/nyc/investing/paid-pilots',
};
const demandTitles = ['Activity in New York City', 'What New York State respondents reported', 'Demographic and US product context'];
const bronxRecap = 'https://www.mcnny.org/events/mwcep-spring-cohort-2026-session-7-financial-literacy-project-management';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FLOW_BROWSER_CHANNEL && { channel: process.env.FLOW_BROWSER_CHANNEL }),
});

function nav(page) {
  return page.getByRole('navigation', { name: 'In this guide', exact: true });
}

function cards(page) {
  return page.getByRole('list', { name: 'Product comparison', exact: true }).locator(':scope > li');
}

function productCard(page, name) {
  return cards(page).filter({ has: page.getByRole('heading', { name, exact: true }) });
}

function disclosure(card) {
  return card.locator('details > summary').filter({ hasText: /^Costs and sources for Zoya Pro$/ });
}

async function checkAccountGuidance(card, terms, sources) {
  const text = await card.innerText();
  for (const term of terms) assert.ok(text.includes(term), term);
  for (const [name, url] of sources) {
    const reference = card.getByRole('link', { name, exact: true });
    await reference.waitFor();
    assert.equal(await reference.getAttribute('href'), url);
  }
}

async function withViewport(width, height, mobile, exercise, javaScriptEnabled = true) {
  const context = await browser.newContext({
    javaScriptEnabled, viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1,
    acceptDownloads: true, serviceWorkers: 'block', reducedMotion: 'reduce',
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
    await exercise(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function expectDestination(page, label, query = '') {
  const id = sections[label];
  await page.waitForURL(`${guide}${query}#${id}`);
  const heading = page.locator('h2#' + id);
  await heading.waitFor();
  await page.waitForFunction(target => document.activeElement?.id === target, id);
  await page.waitForFunction(target => {
    const heading = document.getElementById(target);
    const bounds = heading?.getBoundingClientRect();
    const stickyBottom = document.querySelector('nav[aria-label="In this guide"]')?.getBoundingClientRect().bottom ?? 0;
    return bounds && bounds.top >= stickyBottom && bounds.bottom <= innerHeight &&
      heading.contains(document.elementFromPoint(bounds.left + 8, bounds.top + bounds.height / 2));
  }, id);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), canonical);
  assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), canonical);
}

async function measureOverview(page, width, height) {
  await page.goto(guide, { waitUntil: 'domcontentloaded' });
  await nav(page).waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const [label, id] of Object.entries(sections)) {
    const link = nav(page).getByRole('link', { name: label, exact: true });
    assert.equal(new URL(await link.getAttribute('href'), page.url()).hash, '#' + id);
  }
  const introLinks = await nav(page).boundingBox();
  assert.ok(introLinks && introLinks.y >= 0 && introLinks.y + introLinks.height <= height,
    'Section navigation must be reachable in the initial viewport');
  const actionPositions = {};
  for (const [name, path] of Object.entries(customerPaths)) {
    const link = page.getByRole('link', { name, exact: true });
    const box = await link.boundingBox();
    assert.equal(new URL(await link.getAttribute('href'), page.url()).pathname, path);
    assert.ok(box && box.y >= 0 && box.y + box.height <= height, `${name} must fit in the initial viewport`);
    assert.ok(await link.evaluate(el => {
      const box = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
    }), `${name} must be reachable in the initial viewport`);
    actionPositions[name] = { top: Math.round(box.y), bottom: Math.round(box.y + box.height) };
  }
  assert.ok(await nav(page).evaluate(el => {
    const sample = document.getElementById('fi-example');
    return sample && Boolean(el.compareDocumentPosition(sample) & Node.DOCUMENT_POSITION_FOLLOWING);
  }), 'Guide navigation must precede the screening example');
  const cardCount = await cards(page).count();
  assert.equal(cardCount, 12);
  assert.deepEqual((await cards(page).getByRole('heading').allTextContents()).slice(0, screeningNames.length), screeningNames);
  await productCard(page, pennyName).locator('header').getByText(pennyPrice, { exact: true }).waitFor();
  assert.equal(await cards(page).locator('details:not([open])').count(), cardCount);
  assert.equal(await cards(page).locator('summary').count(), cardCount);
  const zoya = productCard(page, zoyaName);
  await zoya.getByRole('heading', { name: zoyaName, exact: true }).waitFor();
  await zoya.locator('header').getByText(zoyaPrice, { exact: true }).waitFor();
  assert.equal(await zoya.getByText(zoyaSummary, { exact: true }).isVisible(), false);
  assert.ok(await cards(page).evaluateAll(items => items.every(item =>
    item.querySelector('.fi-price')?.getBoundingClientRect().height > 0 &&
    item.querySelector('summary')?.getBoundingClientRect().height >= 44)));
  const measure = await page.evaluate(() => {
    const absoluteTop = selector => Math.round(document.querySelector(selector).getBoundingClientRect().top + scrollY);
    const introBottom = Math.round(document.querySelector('.fi-intro').getBoundingClientRect().bottom + scrollY);
    const listHeight = Math.round(document.getElementById('fi-results').getBoundingClientRect().height);
    return {
      documentWidth: document.documentElement.scrollWidth,
      introBottom,
      listTop: absoluteTop('#fi-results'),
      listHeight,
      navTop: absoluteTop('nav[aria-label="In this guide"]'),
      sampleTop: absoluteTop('#fi-example'),
      demandTop: absoluteTop('#fi-demand'),
      checksTop: absoluteTop('#fi-checks'),
    };
  });
  assert.ok(measure.documentWidth <= width + 1, 'The overview must not overflow horizontally');
  if (width <= 390) {
    assert.ok(measure.listHeight < 2300, 'Keep the twelve prices within three phone screens');
    assert.ok(measure.checksTop - measure.demandTop < 1800, 'Keep closed studies compact');
  }
  console.log(`${width}x${height} collapsed overview`, JSON.stringify({ cardCount, actionPositions, ...measure,
    demandToLaunch: measure.checksTop - measure.demandTop }));
}

function demandGroups(page) {
  return page.locator('section[aria-labelledby="fi-demand"] > details:is(.fi-evidence-group, .flow-demand-group)');
}

function demandToLaunch(page) {
  return page.evaluate(() => document.getElementById('fi-checks').getBoundingClientRect().top -
    document.getElementById('fi-demand').getBoundingClientRect().top);
}

async function expectClosedDemandGroups(page) {
  const preferences = page.locator('section[aria-labelledby="fi-demand"] details:is(.fi-preferences, .flow-preferences)');
  assert.equal(await preferences.count(), 1);
  assert.equal(await preferences.evaluate(node => node.open), false);
  const groups = demandGroups(page);
  const summaries = groups.locator('summary');
  assert.equal(await groups.count(), demandTitles.length);
  for (const [index, title] of demandTitles.entries()) {
    const summary = summaries.nth(index);
    await summary.waitFor();
    const count = await summary.locator('..').getByRole('heading', { level: 4, includeHidden: true }).count();
    assert.ok(count > 0, `${title} must list its evidence`);
    const label = await summary.innerText();
    assert.ok(label.startsWith(title), `Expected ${title} at position ${index + 1}`);
    assert.match(label, new RegExp(`\\b${count} findings\\b`));
  }
  assert.deepEqual(await groups.evaluateAll(items => items.map(item => item.open)), [false, false, false]);
  return groups;
}

async function verifyDemandGroups(page, mobile) {
  const groups = await expectClosedDemandGroups(page);
  const local = groups.filter({ has: page.locator('summary').filter({ hasText: 'Activity in New York City' }) });
  const summary = local.locator('summary');
  const source = local.getByRole('link', { name: 'Muslim Community Network workshop recap', exact: true });
  const closed = await demandToLaunch(page);
  assert.equal(await source.isVisible(), false);
  await (mobile ? summary.tap() : summary.press('Enter'));
  await local.getByRole('heading', { name: 'Financial-literacy workshop in the Bronx', exact: true }).waitFor();
  await local.getByText(/Retail investing interest and subscription intent remain open questions/).waitFor();
  assert.equal(await source.getAttribute('href'), bronxRecap);
  if (!mobile) {
    await page.keyboard.press('Tab');
    const first = local.locator('.fi-area-tiles button').first();
    assert.ok(await (await first.count() ? first : local.getByRole('link').first()).evaluate(el => el === document.activeElement));
  }
  const open = await demandToLaunch(page);
  assert.ok(open > closed, 'Opening local evidence must add the findings to the scroll path');
  await (mobile ? summary.tap() : summary.press('Space'));
  await source.waitFor({ state: 'hidden' });
  const closedAgain = await demandToLaunch(page);
  assert.ok(closedAgain < open, 'Closing local evidence must shorten the path to launch checks');
  console.log(`${mobile ? 'Touch' : 'Keyboard'} local evidence scroll path`, JSON.stringify({
    closed: Math.round(closed), open: Math.round(open), closedAgain: Math.round(closedAgain),
  }));
}

function pdfText(bytes) {
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  const extract = 'import io,sys; from pypdf import PdfReader; ' +
    'sys.stdout.buffer.write(" ".join(p.extract_text() for p in PdfReader(io.BytesIO(sys.stdin.buffer.read())).pages).encode("utf-8"))';
  const result = process.env.FLOW_PDF_PYTHON
    ? spawnSync(process.env.FLOW_PDF_PYTHON, ['-c', extract], { input: bytes })
    : spawnSync('pdftotext', ['-raw', '-', '-'], { input: bytes });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr.toString());
  // A finding can wrap across pages. Strip the repeated page titles and counters before checking it.
  return result.stdout.toString().replace(/\s+/g, ' ')
    .replace(/(?:Shariah-compliant investing in New York|Halal investing in New York)\s*\d+\s*\/\s*\d+/g, '')
    .replace(/flow\.\s*One year with a \$10,000 balance/g, '');
}

async function verifyCollapsedResearchDownload(page, exporter, pdf = false) {
  const groups = demandGroups(page);
  assert.deepEqual(await groups.evaluateAll(items => items.map(item => item.open)), [false, false, false]);
  const expected = await groups.evaluateAll(items => items.flatMap(item => [
    ...Array.from(item.querySelectorAll('li > :is(h4, p)'), element => element.textContent.trim()),
    ...Array.from(item.querySelectorAll('a[href]'), element => element.getAttribute('href')),
  ]));
  const [download] = await Promise.all([page.waitForEvent('download'), exporter.press('Enter')]);
  assert.equal(download.suggestedFilename(), pdf ? researchFilename.replace(/\.txt$/, '.pdf') : researchFilename);
  assert.equal(await download.failure(), null);
  const bytes = await readFile(await download.path());
  const normalize = text => pdf ? text.replace(/[\u2010-\u2015]/g, '-').replace(/\s+/g, '') : text;
  const research = normalize(pdf ? pdfText(bytes) : bytes.toString('utf8'));
  const sources = [...zoyaAccountSources, ...cashAccountSources, ...zoyaRenewalSources, ...musaffaRenewalSources, ...pennySources, ...halalSources];
  for (const passage of [
    ...demandTitles, ...expected, '$0.0048 per share', '1.66% quarterly factor', 'estimated $0.13',
    zoyaReadOnly, ...zoyaOrdering, cashOrderMinimum, ...cashTransferTerms, ...zoyaRenewal,
    ...musaffaPrices, ...musaffaRenewal, ...pennyTerms, ...halalTerms, ...sources.map(([, url]) => url),
  ]) assert.ok(research.includes(normalize(passage)), `The research download must retain ${passage}`);
  return bytes;
}

async function checkDividendExamples(page, withJavaScript) {
  const target = page.locator('#fi-purification');
  const panel = target.locator('..');
  await target.waitFor();
  if (withJavaScript) await page.waitForFunction(() => document.activeElement?.id === 'fi-purification');
  assert.ok(await panel.evaluate(el => el.open));
  await panel.getByText(/per share comes to \$0\.48/).waitFor();
  await panel.getByText(/1\.66% quarterly factor to the dividend gives an estimated \$0\.13/).waitFor();
  assert.equal(await panel.locator('a[href^="https:"]').count(), 6);
  assert.equal(await panel.locator('a[download]').count(), withJavaScript ? 2 : 6);
  if (withJavaScript) {
    await panel.getByRole('button', { name: '10', exact: true }).tap();
    assert.deepEqual(await panel.locator('.fi-payment-summary strong').allTextContents(), ['$0.05', '$0.01']);
    const [file] = await Promise.all([page.waitForEvent('download'), panel.getByRole('link', { name: 'See the math (PDF)' }).tap()]);
    assert.equal(file.suggestedFilename(), 'flow-nyc-dividend-examples-10-shares.pdf');
    const text = pdfText(await readFile(await file.path()));
    assert.ok(text.includes('$0.012948'));
    await panel.getByRole('button', { name: '500', exact: true }).tap();
    assert.deepEqual(await panel.locator('.fi-payment-summary strong').allTextContents(), ['$2.40', '$0.65']);
    const [research] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download research (PDF)' }).tap()]);
    assert.equal(research.suggestedFilename(), 'flow-nyc-halal-investing-research-500-shares.pdf');
    assert.match(pdfText(await readFile(await research.path())), /for 500 shares entitled to all three/);
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

try {
  await withViewport(390, 844, true, async page => {
    await measureOverview(page, 390, 844);
    const card = productCard(page, zoyaName);
    const summary = disclosure(card);
    const store = card.getByRole('link', { name: 'US App Store prices', exact: true });
    await card.getByText('Costs to check', { exact: true }).waitFor({ state: 'hidden' });
    await store.waitFor({ state: 'hidden' });
    await summary.press('Enter');
    await card.getByText(zoyaSummary, { exact: true }).waitFor();
    await card.getByText('Costs to check', { exact: true }).waitFor();
    await card.getByText('Ask before choosing', { exact: true }).waitFor();
    await card.getByText(/\$119\.88 or \$179\.88 before tax/).waitFor();
    await checkAccountGuidance(card, [zoyaReadOnly, ...zoyaOrdering], zoyaAccountSources);
    assert.equal(await store.getAttribute('href'), storeUrl);
    await page.keyboard.press('Tab');
    assert.equal(await store.evaluate(el => el === document.activeElement), true);
    await summary.press('Space');
    await store.waitFor({ state: 'hidden' });
    await card.getByText(zoyaPrice, { exact: true }).waitFor();

    await nav(page).getByRole('link', { name: 'NYC demand', exact: true }).press('Enter');
    await expectDestination(page, 'NYC demand');
    await nav(page).getByRole('link', { name: 'Launch checks', exact: true }).press('Enter');
    await expectDestination(page, 'Launch checks');
    await page.goBack();
    await expectDestination(page, 'NYC demand');
    await page.goForward();
    await expectDestination(page, 'Launch checks');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForFunction(() => window.scrollY === 0);
    await nav(page).getByRole('link', { name: 'Launch checks', exact: true }).press('Enter');
    await expectDestination(page, 'Launch checks');
  });

  await withViewport(320, 844, true, async page => {
    await measureOverview(page, 320, 844);
    await nav(page).getByRole('link', { name: 'NYC demand', exact: true }).tap();
    await expectDestination(page, 'NYC demand');
    const first = demandGroups(page).first().locator('summary');
    assert.ok((await first.innerText()).includes('Activity in New York City'));
    assert.ok(await first.evaluate(el => {
      const box = el.getBoundingClientRect();
      return box.top >= 0 && box.bottom <= innerHeight && el.contains(document.elementFromPoint(box.left + 12, box.top + 12));
    }), 'The first local finding must be reachable directly after a demand jump');
    await verifyDemandGroups(page, true);
    const exporter = page.locator('.fi-intro').getByRole('button', { name: 'Download research (PDF)', exact: true });
    await verifyCollapsedResearchDownload(page, exporter, true);
    const query = '?filter=screening';
    await page.goto(`${guide}${query}#fi-demand`, { waitUntil: 'domcontentloaded' });
    await expectDestination(page, 'NYC demand', query);
    await page.getByRole('button', { name: 'Screening', exact: true, pressed: true }).waitFor();
    assert.deepEqual(await cards(page).getByRole('heading').allTextContents(), screeningNames);
    assert.equal(await cards(page).locator('details[open]').count(), screeningNames.length);
    const musaffa = productCard(page, musaffaName);
    await musaffa.getByRole('heading', { name: musaffaName, exact: true }).waitFor();
    const zoya = productCard(page, zoyaName);
    assert.equal(await zoya.locator('details[open]').count(), 1);
    assert.equal(await productCard(page, cashAccountName).count(), 0);
    await nav(page).getByRole('link', { name: 'Products', exact: true }).tap();
    await expectDestination(page, 'Products', query);
    for (const [card, terms, sources] of [
      [zoya, zoyaRenewal, zoyaRenewalSources],
      [musaffa, [...musaffaPrices, ...musaffaRenewal], musaffaRenewalSources],
      [productCard(page, pennyName), pennyTerms, pennySources],
      [productCard(page, halalName), halalTerms, halalSources],
    ]) {
      await card.getByText('How to stop renewal', { exact: true }).waitFor();
      await checkAccountGuidance(card, terms, sources);
    }
    const summary = disclosure(zoya);
    const store = zoya.getByRole('link', { name: 'US App Store prices', exact: true });
    await store.waitFor();
    await summary.tap();
    await store.waitFor({ state: 'hidden' });
    await summary.tap();
    await store.waitFor();
    assert.equal(await store.getAttribute('href'), storeUrl);
    await checkAccountGuidance(zoya, [zoyaReadOnly, ...zoyaOrdering], zoyaAccountSources);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 321));
    await nav(page).getByRole('link', { name: 'Launch checks', exact: true }).tap();
    await expectDestination(page, 'Launch checks', query);
    await page.goBack();
    await expectDestination(page, 'Products', query);
    await page.goForward();
    await expectDestination(page, 'Launch checks', query);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectDestination(page, 'Launch checks', query);
    await page.getByRole('button', { name: 'Screening', exact: true, pressed: true }).waitFor();
    await page.getByRole('button', { name: 'Self-directed', exact: true }).tap();
    await page.waitForURL(url => url.searchParams.get('filter') === 'selfDirected');
    await page.getByRole('button', { name: 'Self-directed', exact: true, pressed: true }).waitFor();
    const cash = productCard(page, cashAccountName);
    await cash.waitFor();
    await cash.locator('header').getByText(cashOrderMinimum).waitFor();
    await checkAccountGuidance(cash, [cashOrderMinimum, ...cashTransferTerms], cashAccountSources);
    assert.equal(await zoya.count(), 0);
    assert.equal(await productCard(page, pennyName).count(), 0);
    assert.equal(await productCard(page, 'Robinhood Gold').count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 321));
    await page.goto(guide + '?filter=fund');
    for (const name of ['SPUS', 'HLAL']) {
      const fund = cards(page).filter({ has: page.getByRole('heading', { name, exact: true }) });
      const purification = fund.getByRole('link', { name: 'See two dividend purification examples', exact: true });
      assert.equal(await purification.getAttribute('href'), '#fi-purification');
      if (name === 'HLAL') await purification.tap();
    }
    await page.waitForURL(guide + '?filter=fund#fi-purification');
    await checkDividendExamples(page, true);
    await page.reload();
    await checkDividendExamples(page, true);
  });

  await withViewport(1440, 900, false, async page => {
    await measureOverview(page, 1440, 900);
    await page.goto('about:blank');
    await page.goto(`${guide}#fi-demand`, { waitUntil: 'domcontentloaded' });
    await expectDestination(page, 'NYC demand');
    await verifyDemandGroups(page, false);
    await page.goto('about:blank');
    await page.goto(`${guide}#fi-checks`, { waitUntil: 'domcontentloaded' });
    await expectDestination(page, 'Launch checks');
  });
  console.log('Phone overview, keyboard and touch evidence, actual research export, focused direct links and history passed.');

  await withViewport(320, 844, true, async page => {
    const response = await page.goto(guide, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200);
    assert.doesNotMatch(await response.text(), /\/@vite\/client/, 'Run the static guide check against a built preview or Vercel');
    const products = await page.locator('details.flow-investing-product > summary').allTextContents();
    assert.equal(products.length, 12);
    assert.deepEqual(products.slice(0, screeningNames.length), screeningNames);
    for (const [name, terms, sources] of [
      [zoyaName, [zoyaReadOnly, ...zoyaOrdering, 'How to stop renewal', ...zoyaRenewal], [...zoyaAccountSources, ...zoyaRenewalSources]],
      [musaffaName, ['How to stop renewal', ...musaffaPrices, ...musaffaRenewal], musaffaRenewalSources],
      [pennyName, ['How to stop renewal', ...pennyTerms], pennySources],
      [halalName, ['How to stop renewal', ...halalTerms], halalSources],
      [cashAccountName, [cashOrderMinimum, ...cashTransferTerms], cashAccountSources],
    ]) {
      const summary = page.locator('details.flow-investing-product > summary').filter({ hasText: new RegExp('^' + name + '$') });
      const card = summary.locator('..');
      await summary.press('Enter');
      await checkAccountGuidance(card, terms, sources);
      await summary.press('Enter');
    }
    const groups = await expectClosedDemandGroups(page);
    for (const group of await groups.all()) {
      const summary = group.locator('summary');
      const finding = group.getByRole('heading', { level: 4 }).first();
      await summary.press('Enter');
      await finding.waitFor();
      await group.getByRole('link').first().waitFor();
      await summary.press('Space');
      await finding.waitFor({ state: 'hidden' });
    }

    const exporter = page.getByRole('link', { name: 'Download full research with the $10,000 fee example', exact: true });
    const url = new URL(await exporter.getAttribute('href'), page.url()).href;
    assert.equal(url, `${guide}/${researchFilename}`);
    const published = await page.request.get(url, { maxRedirects: 0 });
    assert.equal(published.status(), 200);
    assert.match(published.headers()['content-type'], /^text\/plain\b/i);
    const downloaded = await verifyCollapsedResearchDownload(page, exporter);
    assert.deepEqual(downloaded, await published.body());
    assert.match(downloaded.toString('utf8'), /Annual fees at \$10,000/);
    await page.goto(guide + '#fi-purification');
    await checkDividendExamples(page, false);
  }, false);
  console.log('JavaScript-disabled evidence disclosures and full research download matched the published text bytes.');
} finally {
  await browser.close();
}
