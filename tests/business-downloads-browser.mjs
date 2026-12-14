// Run against a built preview with the per-opportunity PDF and Excel files.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import ExcelJS from 'exceljs';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { cityHubPriorityEvidence } from '../src/features/cities/cityHubPresentation.ts';

const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173').origin;
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
const filename = (city, business, ext) => 'flow-' + city + '-' + business + '.' + ext;

async function checkDownloads(page, card, city, priority, mobile) {
  const activate = target => mobile ? target.tap() : target.press('Enter');
  await activate(card.locator('summary'));
  const choices = card.getByRole('radio');
  assert.equal(await choices.count(), 4);
  assert.equal(await card.getByRole('radio', { name: 'Demand' }).isChecked(), true);
  for (const topic of ['Costs', 'Rules', 'Competition', 'Demand']) {
    const choice = card.getByRole('radio', { name: topic, exact: true });
    if (mobile) await choice.tap();
    else await choice.press('Space');
    assert.ok(await choice.isChecked());
    assert.equal(await card.locator('.city-business-reading:visible').count(), 1);
    const panel = await choice.getAttribute('aria-controls');
    assert.equal(await card.locator('#' + panel).isVisible(), true);
    if (mobile) assert.equal(new URL(page.url()).hash, '#' + panel);
    if (topic === 'Costs' && priority.id === 'finance') {
      const table = card.getByRole('table', { name: 'Published offers in USD' });
      assert.equal(await table.getByRole('link').count(), 5);
      assert.deepEqual(await table.locator('tbody td > span').allTextContents(), [
        '$4.99', '$19.99', '$6.99', '$29.99', '$7.00', '$70.00', '$14.99', '$119.99', '$20.00', '$200.00',
      ]);
      assert.ok(await table.evaluate(el => el.getBoundingClientRect().right <= innerWidth && document.body.scrollWidth <= innerWidth));
    }
  }
  const group = card.getByRole('group', { name: 'Downloads for ' + priority.title, exact: true });
  async function download(ext) {
    const name = filename(city, priority.id, ext);
    const label = ext === 'pdf' ? 'PDF brief' : 'Excel tracker';
    const link = group.getByRole('link', { name: 'Download ' + label + ' for ' + priority.title, exact: true });
    await link.waitFor();
    const [file] = await Promise.all([page.waitForEvent('download'), activate(link)]);
    assert.equal(file.suggestedFilename(), name);
    assert.equal(await file.failure(), null);
    return readFile(await file.path());
  }

  const pdf = (await download('pdf')).toString('latin1');
  assert.match(pdf, /^%PDF-/);
  assert.match(pdf.slice(-100), /%%EOF/);
  assert.equal(pdf.match(/\/Type\s*\/Page\b/g)?.length, 1, city + ' single page');
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await download('xlsx'));
  assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Field test', 'Local evidence', 'Sources',
    ...(priority.id === 'finance' ? ['Screening prices'] : [])]);
  assert.match(book.getWorksheet('Field test').getCell('F6').formula, /E6\/D6/);
  const sources = book.getWorksheet('Sources').getColumn('C').values.map(value => value?.hyperlink);
  for (const [i, { evidence }] of cityHubPriorityEvidence(priority).entries()) {
    assert.equal(book.getWorksheet('Local evidence').getCell('B' + (i + 6)).text, evidence.reading);
    for (const { url } of evidence.sources) {
      assert.ok(pdf.includes('/URI (' + url.replace(/[()\\]/g, '\\$&') + ')'), city + ' PDF missing ' + url);
      assert.ok(sources.includes(url), city + ' Excel missing ' + url);
    }
  }
}

async function checkGuides(mobile, sampleCity, sampleBusiness) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 320, height: 844 } : { width: 1280, height: 900 },
    hasTouch: mobile, isMobile: mobile, javaScriptEnabled: mobile, acceptDownloads: true,
    reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  try {
    context.setDefaultTimeout(Number(process.env.FLOW_BROWSER_TIMEOUT) || 30_000);
    const page = await context.newPage();
    const cards = page.locator('section:has(h2#city-industry-priorities) details.city-hub-detail[data-business]');
    for (const { id } of releasedCities) {
      await page.goto(origin + cityHubPath(id), { waitUntil: 'domcontentloaded' });
      if (mobile) await page.getByRole('button', { name: 'Customize PDF or Excel' }).waitFor();
      const priorities = cityHubContent[id].priorities;
      assert.equal(priorities.length, 3, id);
      const actual = await cards.evaluateAll(items => items.map(card => ({
        id: card.dataset.business,
        files: [...card.querySelectorAll('.city-business-downloads a[download]')].map(link =>
          [link.getAttribute('href'), link.download]),
      })));
      assert.deepEqual(actual, priorities.map(priority => ({
        id: priority.id,
        files: ['pdf', 'xlsx'].map(ext => {
          const name = filename(id, priority.id, ext);
          return [cityHubPath(id) + '/' + name, name];
        }),
      })), id + (mobile ? ' interactive links' : ' no-script links'));

      if (id === sampleCity) {
        const index = priorities.findIndex(priority => priority.id === sampleBusiness);
        assert.notEqual(index, -1);
        await checkDownloads(page, cards.nth(index), id, priorities[index], mobile);
      }
      if (mobile) {
        // Check every expanded opportunity without downloading all 144 files.
        assert.ok(await cards.evaluateAll(async items => {
          for (const item of items) item.open = true;
          await document.fonts.ready;
          const fits = link => {
            const box = link.getBoundingClientRect();
            return box.left >= -1 && box.right <= innerWidth + 1 && box.width > 0 &&
              box.height >= 44 && link.scrollWidth <= link.clientWidth + 1;
          };
          return innerWidth === 320 && document.documentElement.scrollWidth <= innerWidth + 1 && items.every(item =>
            [...item.querySelectorAll('.city-business-downloads a, .city-business-choice')].every(fits));
        }), id + ' download links must fit at 320px');
      }
    }
  } finally {
    await context.close();
  }
}

try {
  assert.equal(releasedCities.length, 24);
  await checkGuides(true, 'new-york', 'finance');
  await checkGuides(false, 'auckland', 'retail');
  console.log('24 city guides checked with and without JS. NYC finance and Auckland retail PDFs, workbooks and sources verified.');
} finally {
  await browser.close();
}
