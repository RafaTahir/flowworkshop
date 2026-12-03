import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import { publicCatalog } from '../scripts/audit-nyc-sources.mjs';
import { nycResearchPages, renderNycResearchPage } from '../scripts/nyc-research-pages.ts';
import { investingDemandNote, investingResearchText } from '../src/features/entry/investingResearchData.ts';
import { boroughLayerNote, formatBoroughBrief } from '../src/features/nyc/boroughBrief.ts';
import { formatNYCAtlasBrief, getNYCAtlasBrief } from '../src/features/nyc/index.ts';
import { moneySmartSource, statenIslandFinancialEducation } from '../src/features/nyc/statenIslandFinancialEducation.ts';

test('the Staten Island education resource appears with its period and source outside the Islamic finance program count', async () => {
  const atlas = getNYCAtlasBrief();
  const statenIsland = atlas.activity.find(row => row.borough.id === 'staten-island');
  assert.ok(statenIsland);
  assert.ok(!atlas.financeEvents.some(event => event.boroughFips === statenIsland.borough.fips));
  const finance = boroughLayerNote(statenIsland, 'finance', atlas);
  assert.equal(finance.localEvidence, statenIslandFinancialEducation);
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
  for (const output of [formatBoroughBrief('staten-island', 'finance'), atlasText, atlasHtml, guideHtml, guideText]) {
    for (const passage of [title, period, finding, moneySmartSource.url]) assert.ok(output.includes(passage), passage);
  }

  const catalogEntry = (await publicCatalog()).find(item => item.url === moneySmartSource.url);
  for (const catalog of ['NYC_SOURCES', 'investing research']) {
    assert.ok(catalogEntry?.citations.some(item => item.catalog === catalog && item.title === moneySmartSource.title), catalog);
  }
});
