import assert from 'node:assert/strict';
import test from 'node:test';
import { releasedCities } from '../src/data/cityReleases.ts';
import { buildCityReportPdf } from '../src/features/cities/cityReportPdf.ts';
import { pilotSources } from '../src/features/cities/marketSignals/index.ts';
import { cityReportSections } from '../src/features/cities/cityReportSections.ts';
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
  return { page: pages[0][1], contents: pages[0][2], firstTarget: links[0][1] };
}

test('an opportunity-first guide keeps the worksheet and all its source links on page one', async () => {
  for (const { id } of releasedCities) {
    const bytes = await buildCityReportPdf(id, ['opportunity', 'atlas', 'evidence', 'plan']);
    const first = checkNavigation(bytes, ['Opportunity', 'City atlas', 'Local evidence', '90-day plan']);
    assert.equal(first.firstTarget, first.page, id);
    for (const { url } of pilotSources(id)) {
      const escaped = url.replace(/[()]/g, match => '\\' + match);
      assert.ok(first.contents.includes('/URI (' + escaped + ')'), id + ' · ' + url);
    }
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
