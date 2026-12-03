import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { publicCatalog } from '../scripts/audit-nyc-sources.mjs';
import { nycResearchPages, renderNycResearchPage } from '../scripts/nyc-research-pages.ts';
import { formatActionPlan } from '../src/features/entry/actionPlan.ts';
import { buildBoroughInvestingPlan } from '../src/features/entry/boroughInvestingPlan.ts';
import { investingEvidence, investingResearchText } from '../src/features/entry/investingResearchData.ts';
import { boroughLayerNote, formatBoroughBrief } from '../src/features/nyc/boroughBrief.ts';
import { brooklynFinancialEducation } from '../src/features/nyc/brooklynFinancialEducation.ts';
import { getNYCAtlasBrief } from '../src/features/nyc/index.ts';

test('Brooklyn budgeting education informs the local pilot outside the Islamic finance program count', () => {
  const atlas = getNYCAtlasBrief();
  const brooklyn = atlas.activity.find(row => row.borough.id === 'brooklyn');
  assert.equal(brooklyn.borough.fips, '36047');
  assert.equal(atlas.financeEvents.filter(event => event.boroughFips === brooklyn.borough.fips).length, 1);
  const note = boroughLayerNote(brooklyn, 'finance', atlas);
  assert.equal(note.evidence[0], '1 documented program in this atlas');
  assert.deepEqual(note.localEvidence, [brooklynFinancialEducation]);

  const { title, period, finding, question, sources } = brooklynFinancialEducation;
  assert.equal(period, 'April 16, 2026 · Brooklyn');
  assert.match(finding, /participants listed what motivated them to save/);
  assert.match(finding, /no headcount\. Stock-screening use and willingness to pay require separate evidence/);
  assert.match(finding, /screening offer separately with opt-in adults who already check stocks/);
  assert.match(question, /last time you looked for budgeting help or checked whether a stock met your investing rules\?/);
  assert.deepEqual(sources.map(source => source.url), [
    'https://www.mcnny.org/events/financial-literacy-workshop-with-chase-at-st-francis-college',
    'https://www.sfc.edu/student-life/Safety-and-security',
  ]);
  const boroughNotes = formatBoroughBrief('brooklyn', 'finance');
  const boroughPlan = formatActionPlan(buildBoroughInvestingPlan('brooklyn'), []);
  for (const text of [boroughNotes, boroughPlan]) {
    for (const passage of [title, period, finding, question, ...sources.map(source => source.url)]) {
      assert.ok(text.includes(passage), passage);
    }
  }
  assert.ok(!formatBoroughBrief('brooklyn', 'households').includes(title));
  assert.ok(!formatBoroughBrief('queens', 'finance').includes(title));
});

test('the NYC demand guide and full research download share the two Brooklyn workshop citations', async () => {
  const group = investingEvidence.find(item => item.title === 'Activity in New York City');
  assert.ok(group.findings.includes(brooklynFinancialEducation));
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const guide = renderNycResearchPage(template, nycResearchPages.find(page => page.path === '/nyc/investing'));
  const demand = guide.split('<section aria-labelledby="fi-demand">')[1].split('</section>')[0];
  const { title, period, finding, question, sources } = brooklynFinancialEducation;
  for (const text of [demand, investingResearchText()]) {
    for (const passage of [title, period, finding, question, ...sources.map(source => source.url)]) {
      assert.ok(text.includes(passage), passage);
    }
  }
  const catalog = await publicCatalog();
  for (const source of sources) {
    assert.ok(catalog.find(entry => entry.url === source.url)?.citations.some(citation =>
      citation.title === source.title && citation.catalog === 'investing research'));
  }
});
