import assert from 'node:assert/strict';
import test from 'node:test';
import { releasedCities } from '../src/data/cityReleases.ts';
import { buildCityReportPdf } from '../src/features/cities/cityReportPdf.ts';
import { marketSignals, pilotSources } from '../src/features/cities/marketSignals/index.ts';
import { reachSources } from '../src/features/cities/marketSignals/customerReach.ts';
import { cityReportSections } from '../src/features/cities/cityReportSections.ts';
import { pilotRules } from '../src/features/cities/evidence/pilotRules.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { annualBalances, investingFilters } from '../src/features/entry/investingFilters.ts';
import { investingCostVisuals } from '../src/features/entry/investingCostReport.ts';
import { investingComparisonText, investingResearchText } from '../src/features/entry/investingResearchData.ts';
import { textReportPdf } from '../src/lib/textReportPdf.ts';

// Inspect the link dictionaries outside the compressed text streams. Match each
// first-page link to the corresponding bookmark, even if two start on one page.
function checkNavigation(bytes, expected) {
  const pdf = Buffer.from(bytes).toString('latin1');
  const pages = [...pdf.matchAll(/(\d+) 0 obj\s*<<\s*\/Type \/Page\b([\s\S]+?)endobj/g)];
  const outlines = [...pdf.matchAll(/\/Title \(([^)]*)\)\s*\/Parent \d+ 0 R[^>]+?\/Dest \[(\d+) 0 R/g)];
  assert.deepEqual(outlines.map(item => item[1]), expected);
  assert.ok(pages.length);
  const destinations = page => [...page[2].matchAll(/\/Dest \[(\d+) 0 R \/XYZ 0 ([\d.]+) 0\]/g)];
  const links = destinations(pages[0]);
  assert.deepEqual(links.map(item => item[1]), outlines.map(item => item[2]));
  if (!expected.length) return;
  for (const [, target, top] of links) {
    assert.ok(pages.some(page => page[1] === target));
    assert.ok(Number(top) > 60 && Number(top) < 842);
  }
  for (const page of pages.slice(1)) assert.deepEqual(destinations(page).map(item => item[1]), [pages[0][1]]);
  return links.map(link => pages.findIndex(page => page[1] === link[1])).map(index => ({ index, contents: pages[index][2] }));
}

function checkSources(page, links, id) {
  for (const { url } of links) {
    const escaped = url.replace(/[()]/g, match => '\\' + match);
    assert.ok(page.contents.includes('/URI (' + escaped + ')'), id + ' · ' + url);
  }
}

test('each full city guide keeps source links on the matching market and plan pages', async () => {
  for (const { id } of releasedCities) {
    const pages = checkNavigation(await buildCityReportPdf(id), cityReportSections.map(section => section.label));
    assert.equal(pages[0].index, 0, id);
    const { demand, spending, competition, rivals } = marketSignals[id];
    const page = Object.fromEntries(cityReportSections.map(({ id }, i) => [id, pages[i]]));
    checkSources(page.demand, demand.sources, id);
    checkSources(page.reach, reachSources, id);
    checkSources(page.spending, spending.sources, id);
    checkSources(page.competition, [...competition.sources, ...rivals.map(rival => rival.source)], id);
    checkSources(page.opportunity, pilotSources(id), id);
    checkPlanLinks(page.plan, id);
  }
});

function checkPlanLinks(page, id) {
  const route = 'https://flowworkshop.vercel.app/#/entry/' + id;
  checkSources(page, [
    { url: route },
    ...[30, 60, 90].map(day => ({ url: route + '?day=' + day })),
    ...pilotRules[id].sources,
    ...(cityHubContent[id].research?.sources ?? []),
    ...(id === 'new-york' ? [{ url: 'https://flowworkshop.vercel.app/nyc/investing/launch-plans' }] : []),
  ], id);
}

test('all 24 standalone plans keep the checklists and pilot references on a single printed page', async () => {
  for (const { id } of releasedCities) {
    const contents = Buffer.from(await buildCityReportPdf(id, ['plan'])).toString('latin1');
    assert.equal(contents.match(/\/Type \/Page\b/g).length, 1, id);
    checkPlanLinks({ contents }, id);
  }
});

test('an opportunity-first guide keeps the worksheet and all its source links on page one', async () => {
  for (const { id } of releasedCities) {
    const bytes = await buildCityReportPdf(id, ['opportunity', 'atlas', 'evidence', 'plan']);
    const [first] = checkNavigation(bytes, ['Opportunity', 'City atlas', 'Local evidence', '90-day plan']);
    assert.equal(first.index, 0, id);
    checkSources(first, pilotSources(id), id);
  }
});

test('guide contents include only chosen sections, in order, and preserve short exports', async () => {
  checkNavigation(await buildCityReportPdf('new-york'), cityReportSections.map(row => row.label));
  checkNavigation(await buildCityReportPdf('sydney', ['atlas', 'demand', 'plan', 'atlas']), ['City atlas', 'Demand', '90-day plan']);
  checkNavigation(await buildCityReportPdf('london', ['spending']), []);
});

test('investing reports link to each relevant chapter at every balance', async () => {
  for (const balance of annualBalances) {
    for (const filter of [...Object.keys(investingFilters), null]) {
      const labels = ['Cost summary', 'Products and sources', 'Fee calculations'];
      if (!filter) labels.push('NYC demand', 'Launch checks', '$5 screening plan');
      const report = await textReportPdf({
        title: 'Investing', subtitle: 'New York',
        lines: filter ? investingComparisonText(filter, balance) : investingResearchText(balance),
        ...investingCostVisuals(filter ?? 'all', balance, !filter),
      });
      checkNavigation(report, labels);
    }
  }
});
