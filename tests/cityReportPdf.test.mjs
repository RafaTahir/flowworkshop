import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildCityReportPdf } from '../src/features/cities/cityReportPdf.ts';
import { cityReportPdfFilename, cityReportPdfPath, cityReportSections } from '../src/features/cities/cityReportSections.ts';
import { marketSignals } from '../src/features/cities/marketSignals/index.ts';
import { reachSources } from '../src/features/cities/marketSignals/customerReach.ts';
import { screeningBenchmark } from '../src/features/cities/marketSignals/newYorkInvesting.ts';
import { buildComparisonPdf } from '../src/features/commerce/comparisonPdf.ts';
import { comparisonResearch } from '../src/features/commerce/comparisonResearch.ts';

test('the city report uses a stable native URL and eight independently selectable sections', async () => {
  assert.deepEqual(cityReportSections.map(section => section.id), [
    'demand', 'reach', 'spending', 'competition', 'opportunity', 'atlas', 'evidence', 'plan',
  ]);
  assert.equal(cityReportPdfPath('london'), '/cities/london/guide.pdf');
  assert.equal(cityReportPdfFilename('london'), 'flow-london-market-guide.pdf');
  await assert.rejects(() => buildCityReportPdf('london', []), /report section/);
});

test('customer reach is a one-page brief in every city with direct sources and links back to the guide', async () => {
  for (const [city, signals] of Object.entries(marketSignals)) {
    const pdf = Buffer.from(await buildCityReportPdf(city, ['reach'])).toString('latin1');
    assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 1, city);
    for (const { url } of reachSources) assert.ok(pdf.includes('/URI (' + url + ')'), city + ' ' + url);
    assert.ok(pdf.includes('/cities/' + city + '#market-reach)'), city);
    assert.ok(pdf.includes('/cities/' + city + '#city-report-reach)'), city);
    assert.ok(!pdf.includes(signals.demand.sources[0].url));
  }
});

test('a two-row contents panel leaves room for the reach sources before spending starts', async () => {
  const sections = ['reach', 'spending', 'competition', 'opportunity', 'atlas', 'plan'];
  for (const city of ['new-york', 'lagos', 'mumbai']) {
    const pdf = Buffer.from(await buildCityReportPdf(city, sections)).toString('latin1');
    const pages = [...pdf.matchAll(/\/Type \/Page\b[\s\S]*?endobj/g)].map(match => match[0]);
    for (const { url } of reachSources) assert.ok(pages[0].includes('/URI (' + url + ')'), city);
    assert.ok(pages[1].includes(marketSignals[city].spending.sources[0].url), city + ' spending on page 2');
  }
});

test('a selected city PDF embeds its font and only the relevant clickable sources', async () => {
  const bytes = Buffer.from(await buildCityReportPdf('london', ['spending']));
  const structure = bytes.toString('latin1');
  assert.ok(structure.startsWith('%PDF-'));
  assert.ok(structure.includes('/FontFile2'));
  assert.ok(structure.includes('/URI (' + marketSignals.london.spending.sources[0].url + ')'));
  assert.ok(!structure.includes(marketSignals.london.demand.sources[0].url));
});

test('each demand or spending brief keeps its chart, calculation and clickable references on one page', async () => {
  for (const [id, signals] of Object.entries(marketSignals)) {
    for (const topic of ['demand', 'spending']) {
      const pdf = Buffer.from(await buildCityReportPdf(id, [topic])).toString('latin1');
      assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 1, id + ' ' + topic);
      for (const link of signals[topic].sources) assert.ok(pdf.includes('/URI (' + link.url + ')'), id);
    }
  }
});

test('paired demand briefs keep both calculations and the longest source lists on one page', () => {
  for (const [first, second] of [['auckland', 'manila'], ['london', 'auckland'], ['nairobi', 'auckland'], ['jakarta', 'cape-town']]) {
    const pair = comparisonResearch({ first, second }, 'demand');
    const pdf = Buffer.from(buildComparisonPdf(pair)).toString('latin1');
    assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 1, first + ' + ' + second);
    for (const city of pair.cities) {
      assert.ok(city.series.insight);
      for (const link of city.sources) assert.ok(pdf.includes('/URI (' + link.url + ')'), link.title);
    }
  }
});

test('the longest spending comparison keeps both four-row charts and their sources together', () => {
  const pair = comparisonResearch({ first: 'london', second: 'mumbai' }, 'spending');
  const pdf = Buffer.from(buildComparisonPdf(pair)).toString('latin1');
  assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 1);
  for (const city of pair.cities) {
    for (const link of city.sources) assert.ok(pdf.includes('/URI (' + link.url + ')'), link.title);
  }
});

test('a city’s competitor chart, rival offers and sources fit on one page, followed by the NYC investing supplement', async () => {
  for (const [id, { competition, rivals }] of Object.entries(marketSignals)) {
    const pdf = Buffer.from(await buildCityReportPdf(id, ['competition'])).toString('latin1');
    assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, id === 'new-york' ? 2 : 1, id);
    for (const { url } of [...competition.sources, ...rivals.map(row => row.source)]) {
      assert.ok(pdf.includes('/URI (' + url + ')'), id + ' ' + url);
    }
  }
});

test('New York competition PDF includes the advertised investing subscription sources', async () => {
  const selected = Buffer.from(await buildCityReportPdf('new-york', ['competition'])).toString('latin1');
  const unrelated = Buffer.from(await buildCityReportPdf('new-york', ['demand'])).toString('latin1');
  assert.ok(selected.includes('/URI (https://flowworkshop.vercel.app/nyc/investing?filter=screening)'));
  assert.ok(selected.includes('/URI (https://flowworkshop.vercel.app/nyc/muslim-markets)'));
  for (const { url } of screeningBenchmark.sources) {
    assert.ok(selected.includes('/URI (' + url + ')'));
    assert.ok(!unrelated.includes(url));
  }
});

test('the comparison, all local offers and the clickable index stay on the first page of a five-topic selection', async () => {
  const sections = ['competition', 'opportunity', 'atlas', 'evidence', 'plan'];
  for (const [id, { competition, rivals }] of Object.entries(marketSignals)) {
    const pdf = Buffer.from(await buildCityReportPdf(id, sections)).toString('latin1');
    const firstPage = pdf.slice(0, pdf.indexOf('endobj'));
    assert.equal((firstPage.match(/\/Dest \[/g) ?? []).length, sections.length, id);
    for (const { url } of [...competition.sources, ...rivals.map(row => row.source)]) {
      assert.ok(firstPage.includes('/URI (' + url + ')'), id + ' ' + url);
    }
  }
});
