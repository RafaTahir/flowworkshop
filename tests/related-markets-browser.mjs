/** Check related-market filters on the two-city research picker in a production preview. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityComparisonPreview } from '../src/features/commerce/comparisonResearch.ts';
import { marketSignals } from '../src/features/cities/marketSignals/index.ts';
import { CITY_SHORTLIST_KEY } from '../src/lib/citySessions.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const timeout = Number(process.env.FLOW_BROWSER_TIMEOUT) || 30_000;
const browser = await chromium.launch({ channel: process.env.FLOW_BROWSER_CHANNEL || 'chrome' });
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const cities = new Map(releasedCities.map(({ name, id }) => [name, id]));
const all = [...cities.keys()];
const foodTours = ['San Francisco', 'Toronto', 'Mexico City', 'São Paulo', 'London', 'Berlin'];
const visitorRetail = ['Dubai', 'Shanghai', 'Seoul'];

async function checkChoices(dialog, names, topic, excluded) {
  const choices = dialog.locator('.city-choices');
  assert.equal(await choices.getByRole('button').count(), names.length, topic + ' city count');
  for (const name of names) {
    const tile = button(choices, name);
    assert.equal(await tile.isEnabled(), name !== excluded, name + ' availability');
    const preview = cityComparisonPreview(cities.get(name), topic);
    const description = await tile.evaluate(el => {
      const ids = (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      return ids.map(id => {
        const node = document.getElementById(id);
        return node?.getBoundingClientRect().height > 0 ? node.innerText : '';
      }).join(' ').replace(/\s+/g, ' ');
    });
    for (const part of [preview.title, preview.context]) {
      if (part) assert.ok(description.includes(part), name + ' missing ' + topic + ' preview: ' + part);
    }
  }
  assert.ok(await dialog.evaluate(node => {
    const rect = node.getBoundingClientRect();
    return rect.left >= -1 && rect.right <= innerWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1
      && [node, ...node.querySelectorAll('.city-choices, .city-choices button')].every(el => el.scrollWidth <= el.clientWidth + 1);
  }), 'The ' + topic + ' picker must fit without horizontal scrolling');
}

async function exercise(width) {
  const mobile = width === 320;
  const context = await browser.newContext({
    viewport: { width, height: 850 }, isMobile: mobile, hasTouch: mobile,
    reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  const activate = control => mobile ? control.tap() : control.press('Enter');
  const errors = [];
  try {
    context.setDefaultTimeout(timeout);
    await context.route('**/api/market-workbook**', route => {
      const request = route.request();
      if (request.method() !== 'GET' || new URL(request.url()).searchParams.get('action') !== 'status') {
        errors.push('Unexpected workbook request: ' + request.method());
      }
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ available: false, mode: null }) });
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const dialog = page.getByRole('dialog');
    const tours = button(dialog, 'Food tours only · 6');
    const reset = button(dialog, 'All cities');
    async function open(city, topic) {
      await page.goto(origin + '/pricing?city=' + cities.get(city) + '&topic=' + topic + '#choose-city', { waitUntil: 'domcontentloaded' });
      await dialog.waitFor();
      await checkChoices(dialog, all, topic, city);
    }

    assert.equal(all.length, 24);
    await open('New York City', 'competitors');
    const before = page.url();
    await activate(tours);
    await checkChoices(dialog, foodTours, 'competitors');
    assert.equal(page.url(), before, 'Filtering must leave the pair unchanged');
    await activate(reset);
    await checkChoices(dialog, all, 'competitors', 'New York City');

    // Jump to a region outside the filtered set to verify that reset restored the entire directory.
    await activate(button(dialog, 'Regions'));
    await activate(button(dialog, 'Asia'));
    const asia = dialog.getByRole('heading', { name: 'Asia', exact: true });
    await asia.and(page.locator(':focus')).waitFor();
    assert.ok(await asia.evaluate(el => {
      const box = el.closest('dialog');
      const rect = el.getBoundingClientRect();
      return rect.top >= box.querySelector('header').getBoundingClientRect().bottom - 1
        && rect.bottom <= box.getBoundingClientRect().bottom + 1;
    }), 'The Asia heading should be visible below the sticky header');

    await activate(tours);
    await checkChoices(dialog, foodTours, 'competitors');
    await activate(button(dialog, 'London'));
    await page.waitForURL(origin + '/pricing?city=new-york&compare=london&topic=competitors');
    await dialog.waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: 'Competitors', exact: true, pressed: true }).waitFor();
    for (const name of ['New York City', 'London']) {
      await button(page, 'Change ' + name).waitFor();
      const series = marketSignals[cities.get(name)].competition;
      await page.getByRole('table', { name: series.title, exact: true }).waitFor();
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

    await open('New York City', 'demographics');
    assert.equal(await dialog.getByRole('button', { name: / only · \d+$/i }).count(), 0);
    assert.equal(await reset.count(), 0);
    await open('New York City', 'regulations');
    await activate(tours);
    await checkChoices(dialog, foodTours, 'regulations');
    await activate(button(dialog, 'Toronto'));
    await dialog.waitFor({ state: 'hidden' });
    await page.getByText('Verify the sightseeing guide’s license', { exact: true }).waitFor();
    await page.getByText('Review inspection notices at each stop', { exact: true }).waitFor();
    await open('Tokyo', 'spending');
    await activate(button(dialog, 'Visitor retail only · 3'));
    await checkChoices(dialog, visitorRetail, 'spending');
    await reset.waitFor();
    await activate(button(dialog, 'Shanghai'));
    await dialog.waitFor({ state: 'hidden' });
    const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), CITY_SHORTLIST_KEY);
    assert.equal(await saved(), null);
    await activate(button(page, 'Save both cities'));
    await page.getByText('Both saved', { exact: true }).waitFor();
    assert.deepEqual(await saved(), ['tokyo', 'shanghai']);
    await activate(button(page, 'Change Shanghai'));
    await activate(button(dialog, 'Seoul'));
    await activate(button(page, 'Save Seoul'));
    await page.getByText('Both saved', { exact: true }).waitFor();
    assert.deepEqual(await saved(), ['tokyo', 'shanghai', 'seoul']);
    await activate(button(page, 'Change Seoul'));
    await activate(button(dialog, 'Saved (2)'));
    await checkChoices(dialog, ['Shanghai', 'Seoul'], 'spending');
    const other = await context.newPage();
    await other.goto(origin + '/#/saved', { waitUntil: 'domcontentloaded' });
    await button(dialog, 'Shanghai').focus();
    await activate(button(other, 'Remove Shanghai from saved cities'));
    await button(dialog, 'Shanghai').waitFor({ state: 'detached' });
    await checkChoices(dialog, ['Seoul'], 'spending');
    await other.close();
    await page.bringToFront();
    await page.waitForFunction(() => document.activeElement?.closest('dialog[open]'));
    await activate(reset);
    await checkChoices(dialog, all, 'spending', 'Tokyo');
    await page.keyboard.press('Escape');
    await open('Paris', 'spending');
    await activate(button(dialog, 'Saved (2)'));
    await activate(button(dialog, 'Seoul'));
    await page.waitForURL(origin + '/pricing?city=paris&compare=seoul&topic=spending');
    assert.deepEqual(await saved(), ['tokyo', 'seoul']);
    await page.goto(origin + '/pricing?city=tokyo&topic=demand&list=saved#choose-city');
    await button(dialog, 'Seoul').waitFor();
    await page.keyboard.press('Escape');
    await page.waitForURL(origin + '/pricing?city=tokyo&compare=seoul&topic=demand');
    assert.deepEqual(errors, []);
    console.log(width + 'px related markets, previews, reset, region jump, competitor selection and topic exclusions passed.');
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
