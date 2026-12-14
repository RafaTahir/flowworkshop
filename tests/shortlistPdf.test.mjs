import assert from 'node:assert/strict';
import test from 'node:test';
import { jsPDF } from 'jspdf';
import { releasedCities } from '../src/data/cityReleases.ts';
import { shortlistMarkets } from '../src/features/entry/shortlistMarkets.ts';
import { buildShortlistPdf } from '../src/features/entry/shortlistPdf.ts';

const normalized = text => text.replace(/[\u2010-\u2015]/g, '-').replace(/\s/g, '');
const destinations = page => [...page[2].matchAll(/\/Dest \[(\d+) 0 R \/XYZ/g)].map(link => link[1]);

async function checkReport(ids) {
  const markets = shortlistMarkets(ids);
  const directory = ids.length > 1;
  // Capture the printed page for each label before jsPDF encodes the embedded fonts.
  const text = [];
  jsPDF.API.events.push(['preProcessText', function (event) {
    const index = this.internal.getCurrentPageInfo().pageNumber - 1;
    (text[index] ??= []).push(...event.text);
  }]);
  let pdf;
  try { pdf = Buffer.from(await buildShortlistPdf(ids)).toString('latin1'); }
  finally { jsPDF.API.events.pop(); }
  const pages = [...pdf.matchAll(/(\d+) 0 obj\s*<<\s*\/Type \/Page\b([\s\S]+?)endobj/g)];
  assert.equal(pages.length, ids.length + Number(directory));
  const cityPages = pages.slice(Number(directory));
  const bookmarks = [...pdf.matchAll(/\/Title \(([^)]*)\)\s*\/Parent \d+ 0 R[^>]+?\/Dest \[(\d+) 0 R/g)];
  const expected = directory ? cityPages.map(page => page[1]) : [];
  assert.deepEqual(destinations(pages[0]), expected);
  assert.deepEqual(bookmarks.map(entry => entry[2]), expected);

  for (const [i, city] of markets.entries()) {
    const page = cityPages[i];
    for (const target of ['/nyc/investing', '/nyc/muslim-markets']) {
      assert.equal(page[2].includes('/URI (https://flowworkshop.vercel.app' + target + ')'), markets[i].id === 'new-york');
    }
    if (directory) {
      assert.ok(bookmarks[i][1].startsWith(city.name));
      assert.deepEqual(destinations(page), [pages[0][1]], city.name + ' returns to the directory');
    }
    const printed = normalized(text[i + Number(directory)].join(' '));
    const { name, country, focus, demand, spending, opportunity, rivals, guideUrl } = city;
    const chartLabels = [demand, spending].flatMap(series => [
      series.title, series.period, series.scope, series.unit, series.note,
      ...series.points.flatMap(point => [point.label, point.value.toLocaleString('en-US', { maximumFractionDigits: 4 })]),
    ]);
    for (const item of [name, country, focus, ...chartLabels, ...rivals.map(r => r.name), opportunity.hypothesis, opportunity.test]) {
      assert.ok(printed.includes(normalized(item)), name + ' missing ' + item);
    }
    for (const url of [guideUrl, ...[...demand.sources, ...spending.sources, ...rivals.map(r => r.source)].map(s => s.url)]) {
      const literal = url.replace(/[()\\]/g, '\\$&');
      assert.ok(page[2].includes('/URI (' + literal + ')'), name + ' missing ' + url);
    }
  }
}

test('one city opens directly on its evidence without a cover', () => checkReport(['manila']));
test('New York keeps the local pilot and both finance links on its own page', () => checkReport(['new-york']));
test('two saved guides have a linked directory in saved order', () => checkReport(['sao-paulo', 'new-york']));
test('the eight-city directory and local focus table stay together', () => checkReport([
  'ho-chi-minh-city', 'auckland', 'jakarta', 'cape-town', 'manila', 'mumbai', 'nairobi', 'london',
]));
test('all 24 guides keep charts, caveats, links and pilots on their own pages', async () => {
  const ids = releasedCities.map(city => city.id).reverse();
  assert.equal(ids.length, 24);
  await checkReport(ids);
});

test('invalid selections cannot produce an empty or duplicate PDF', async () => {
  for (const ids of [[], ['london', 'london'], ['unreleased']]) await assert.rejects(buildShortlistPdf(ids), RangeError);
});
