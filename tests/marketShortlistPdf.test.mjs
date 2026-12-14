import assert from 'node:assert/strict';
import test from 'node:test';
import { jsPDF } from 'jspdf';
import { MARKETS } from '../src/data/marketCatalog.ts';
import { MARKET_FUNDAMENTALS, MARKET_SNAPSHOT_META } from '../src/data/marketSnapshot.ts';
import { buildMarketShortlistPdf } from '../src/services/marketShortlistPdf.ts';

async function readReport(ids) {
  const text = [];
  // Capture the printed labels before jsPDF encodes the embedded fonts.
  jsPDF.API.events.push(['preProcessText', function (event) {
    const page = this.internal.getCurrentPageInfo().pageNumber;
    (text[page - 1] ??= []).push(...event.text);
  }]);
  let raw;
  try { raw = Buffer.from(await buildMarketShortlistPdf(ids)).toString('latin1'); }
  finally { jsPDF.API.events.pop(); }
  assert.match(raw, /^%PDF-/);
  const selected = MARKETS.filter(m => ids.includes(m.id));
  const pages = [...raw.matchAll(/\d+ 0 obj\s*<<\s*\/Type \/Page\b([\s\S]+?)endobj/g)].map(match => match[1]);
  assert.equal(pages.length, selected.length === 1 ? 1 : 2);
  const printed = text.map(lines => lines.join(' ').replace(/\s+/g, ' '));
  const first = printed[0], last = printed.at(-1);
  const { source, retrievedAt, population, gdp } = MARKET_SNAPSHOT_META;
  for (const label of [source, 'Retrieved October 25, 2026.', '2023', 'national figures', 'city demand', 'current US$', 'World Bank API']) {
    assert.ok(first.includes(label), label);
  }
  assert.ok(!first.includes(retrievedAt));
  assert.match(first, /GDP is rounded to the nearest US\$100 million/);
  for (const series of [population, gdp]) {
    assert.ok(first.includes(series.indicator));
    for (const url of [series.downloadUrl, series.upstreamUrl, series.license.url]) {
      assert.ok(pages[0].includes('/URI (' + url + ')'), url);
    }
  }
  assert.match(last, /current US dollars.*unadjusted for inflation/);
  assert.match(last, /Publication dates and current applicability are unverified/);
  const codes = [];
  for (const m of MARKETS) {
    const included = selected.includes(m);
    for (const portal of [m.setup, m.statistics, m.cityPortal]) {
      assert.equal(raw.includes('/URI (' + portal.url + ')'), included, portal.url);
      if (included) assert.ok(last.includes(portal.name), portal.name);
    }
    if (!included) continue;
    const { population, gdpUsd } = MARKET_FUNDAMENTALS[m.countryCode];
    const label = m.name + ' (' + m.countryCode + ')';
    codes.push(label);
    const gdp = (gdpUsd / 1e9).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    assert.ok(first.includes([label, m.city, population.toLocaleString('en-US'), gdp + ' billion'].join(' ')), label);
    assert.ok(!first.includes(Math.floor(gdpUsd).toLocaleString('en-US')));
  }
  assert.deepEqual(first.match(/\w+ \([A-Z]{3}\)/g), codes, 'One row per country in catalog order');
  return { first, last };
}

test('a single country has a one-page GDP trend, a national snapshot and local portals', async () => {
  const { first } = await readReport(['malaysia']);
  assert.match(first, /Malaysia market snapshot.*Kuala Lumpur.*Annual GDP.*2014.*2023/);
  assert.doesNotMatch(first, /Singapore|Thailand|Indonesia|Vietnam|Philippines/);
});

test('a mixed shortlist ignores unknown and repeated entries and retains the selected annual series', async () => {
  const { first, last } = await readReport(['vietnam', 'private draft', 'thailand', 'vietnam']);
  assert.match(first, /2 countries.*Millions of people.*scale to 110.*Billions of current US dollars.*scale to 600/);
  assert.doesNotMatch(first + last, /private draft/);
  assert.match(last, /Year Thailand Vietnam 2014 407\.3 233\.5.*2023 514\.9 429\.7/);
});

test('all six markets fit on two pages with distinct scales and ten years of GDP', async () => {
  const { first, last } = await readReport(MARKETS.map(m => m.id).reverse());
  assert.match(first, /6 countries.*scale to 290.*281\.2.*scale to 1,400.*1,371\.2/);
  assert.match(last, /Year THA SGP MYS IDN PHL VNM/);
  for (let year = 2014; year <= 2023; year++) {
    const amounts = MARKETS.map(m => MARKET_FUNDAMENTALS[m.countryCode].gdpSeries.find(row => row.year === year).value);
    const row = amounts.map(value => (value / 1e9).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
    assert.ok(last.includes([year, ...row].join(' ')), String(year));
  }
});

test('every nonempty country combination keeps the snapshot and source links together', async () => {
  for (let mask = 1; mask < 2 ** MARKETS.length; mask++) {
    const selected = MARKETS.filter((_, index) => mask & (1 << index));
    await readReport(selected.map(market => market.id));
  }
});

test('a comparison with no valid markets cannot produce an empty report', async () => {
  for (const ids of [[], ['unlisted', '__proto__']]) await assert.rejects(buildMarketShortlistPdf(ids), RangeError);
});
