import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import { publicCatalog } from '../scripts/audit-nyc-sources.mjs';
import { nycResearchPages, renderNycResearchPage } from '../scripts/nyc-research-pages.ts';
import { buildBoroughInvestingPlan } from '../src/features/entry/boroughInvestingPlan.ts';
import { investingComparisonText, investingDemandNote, investingResearchText } from '../src/features/entry/investingResearchData.ts';
import { boroughLayerNote, formatBoroughBrief } from '../src/features/nyc/boroughBrief.ts';
import { formatNYCAtlasBrief, getNYCAtlasBrief } from '../src/features/nyc/index.ts';
import { moneySmartSource, statenIslandFinancialEducation } from '../src/features/nyc/statenIslandFinancialEducation.ts';
import { statenIslandInvestHalal } from '../src/features/nyc/statenIslandInvestHalal.ts';
import { formatActionPlan } from '../src/features/entry/actionPlan.ts';

test('the Staten Island adviser precedent is dated and sourced independently of current product pricing and event counts', async () => {
  const { title, period, finding, sources, question } = statenIslandInvestHalal;
  assert.match(period, /2019/);
  assert.match(finding, /Current availability, fees and the number of local customers remain unverified/);
  const plan = buildBoroughInvestingPlan('staten-island');
  const row = plan.findings.find(item => item.title === title);
  assert.equal(row.action, question);
  assert.deepEqual([row.url, ...row.relatedSources.map(source => source.url)], sources.map(source => source.url));

  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const paths = ['/nyc/muslim-markets', '/nyc/investing', '/nyc/investing/launch-plans/staten-island'];
  const pages = paths.map(path => renderNycResearchPage(template, nycResearchPages.find(page => page.path === path)));
  const downloads = [formatNYCAtlasBrief(), formatBoroughBrief('staten-island', 'finance'), investingResearchText(), formatActionPlan(plan)];
  const catalog = await publicCatalog();
  for (const source of sources) {
    for (const page of pages) assert.ok(page.includes('href="' + source.url + '"'), source.title);
    for (const text of downloads) {
      assert.ok(text.includes(finding) && text.includes(source.url), source.title);
    }
    assert.ok(catalog.find(entry => entry.url === source.url)?.citations.some(citation => citation.catalog === 'investing research'));
    assert.ok(!investingComparisonText('all').includes(source.url));
    assert.ok(!formatBoroughBrief('queens', 'finance').includes(source.url));
  }
  assert.ok(!getNYCAtlasBrief().financeEvents.some(event => event.title.includes('InvestHalal')));
});

test('the Staten Island education resource appears with its period and source outside the Islamic finance program count', async () => {
  const atlas = getNYCAtlasBrief();
  const statenIsland = atlas.activity.find(row => row.borough.id === 'staten-island');
  assert.ok(statenIsland);
  assert.ok(!atlas.financeEvents.some(event => event.boroughFips === statenIsland.borough.fips));
  const finance = boroughLayerNote(statenIsland, 'finance', atlas);
  assert.deepEqual(finance.localEvidence, [statenIslandInvestHalal, statenIslandFinancialEducation]);
  assert.equal(finance.evidence[0], 'Program coverage remains open in these atlas sources.');
  assert.ok(!formatBoroughBrief('bronx', 'finance').includes(moneySmartSource.url));

  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const render = path => renderNycResearchPage(template, nycResearchPages.find(page => page.path === path));
  const atlasHtml = render('/nyc/muslim-markets');
  const guideHtml = render('/nyc/investing');
  const guideText = investingResearchText();
  assert.ok(guideHtml.includes(investingDemandNote) && guideText.includes(investingDemandNote));
  const atlasText = formatNYCAtlasBrief();
  assert.match(atlasText, /Staten Island \(36085\) · 0 documented examples/);

  const { title, period, finding } = statenIslandFinancialEducation;
  const boroughNotes = formatBoroughBrief('staten-island', 'finance');
  const historicalIndex = boroughNotes.indexOf(statenIslandInvestHalal.title);
  assert.ok(historicalIndex >= 0 && historicalIndex < boroughNotes.indexOf(title));
  for (const output of [boroughNotes, atlasText, atlasHtml, guideHtml, guideText]) {
    for (const passage of [title, period, finding, moneySmartSource.url]) assert.ok(output.includes(passage), passage);
  }

  const catalogEntry = (await publicCatalog()).find(item => item.url === moneySmartSource.url);
  for (const catalog of ['NYC_SOURCES', 'investing research']) {
    assert.ok(catalogEntry?.citations.some(item => item.catalog === catalog && item.title === moneySmartSource.title), catalog);
  }
});

test('the Staten Island plan carries both local readings and the historical interview question', () => {
  const { findings } = buildBoroughInvestingPlan('staten-island');
  const local = findings.filter(item => [statenIslandInvestHalal.title, statenIslandFinancialEducation.title].includes(item.title));
  assert.deepEqual(local.map(item => item.title), [statenIslandInvestHalal.title, statenIslandFinancialEducation.title]);
  assert.equal(local[0].action, statenIslandInvestHalal.question);
  assert.deepEqual(local[0].relatedSources, statenIslandInvestHalal.sources.slice(1));
  assert.equal(local[1].action, statenIslandFinancialEducation.question);
  assert.ok(!formatBoroughBrief('staten-island', 'affiliation').includes(statenIslandInvestHalal.title));
  assert.ok(!buildBoroughInvestingPlan('bronx').findings.some(item => item.title === statenIslandInvestHalal.title));
});
