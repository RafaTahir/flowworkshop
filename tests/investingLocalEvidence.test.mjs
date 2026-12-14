import test from 'node:test';
import assert from 'node:assert/strict';
import { investingEvidence, investingResearchText, localInvestingFindings } from '../src/features/entry/investingResearchData.ts';
import { baruchMusaffa, baruchScreeningPractice } from '../src/features/nyc/baruchScreeningPractice.ts';
import { brooklynFinancialEducation } from '../src/features/nyc/brooklynFinancialEducation.ts';
import { habibiTechSummit } from '../src/features/nyc/habibiTechSummit.ts';
import { nycBankingBarriers } from '../src/features/nyc/nycBankingBarriers.ts';
import { queensLanguageAccess } from '../src/features/nyc/queensLanguageAccess.ts';
import { queensMuseumWorkshopFinding } from '../src/features/nyc/queensMuseumWorkshop.ts';
import { statenIslandFinancialEducation } from '../src/features/nyc/statenIslandFinancialEducation.ts';
import { statenIslandInvestHalal } from '../src/features/nyc/statenIslandInvestHalal.ts';

const [local] = investingEvidence.filter(group => group.local);
const conference = 'Islamic finance conference at Baruch';
const forum = 'Islamic investment industry forum';
const workshop = 'Financial-literacy workshop in the Bronx';

test('the full NYC evidence group and export retain all findings and attributed sources in order', () => {
  assert.deepEqual(investingEvidence.filter(group => group.local).map(group => group.title), ['Activity in New York City']);
  const all = localInvestingFindings();
  assert.equal(all, local.findings);
  assert.deepEqual(all.map(row => row.title), [
    baruchScreeningPractice.title, queensLanguageAccess.title, nycBankingBarriers.title,
    queensMuseumWorkshopFinding.title, habibiTechSummit.title, brooklynFinancialEducation.title,
    workshop, conference, forum, baruchMusaffa.title, statenIslandInvestHalal.title, statenIslandFinancialEducation.title,
  ]);
  assert.equal(all[2], nycBankingBarriers);
  const lines = all.flatMap(row => [
    '', row.title, row.period, row.finding, row.question, ...row.sources.map(source => source.title + ' — ' + source.url),
  ]);
  assert.ok(investingResearchText().includes([local.title, ...lines].join('\n')));
});

const boroughs = {
  manhattan: [baruchScreeningPractice, conference, forum, baruchMusaffa],
  queens: [queensLanguageAccess, queensMuseumWorkshopFinding],
  bronx: [workshop],
  brooklyn: [habibiTechSummit.title, brooklynFinancialEducation],
  'staten-island': [statenIslandInvestHalal, statenIslandFinancialEducation],
};
for (const [borough, expected] of Object.entries(boroughs)) {
  test(borough + ' retains only its own findings, in guide order, with original sources', () => {
    const rows = localInvestingFindings(borough);
    assert.deepEqual(rows.map(row => row.title), expected.map(item => item.title ?? item));
    assert.ok(!rows.includes(nycBankingBarriers));
    rows.forEach((row, index) => {
      assert.equal(row, local.findings.find(item => item.title === row.title));
      if (typeof expected[index] !== 'string') assert.equal(row, expected[index]);
      assert.ok(row.sources.length > 0);
      for (const source of row.sources) {
        assert.ok(source.title.trim());
        assert.equal(new URL(source.url).protocol, 'https:');
      }
    });
  });
}

test('event recaps stay with the correct borough and organizer', () => {
  const [, baruch, industry] = localInvestingFindings('manhattan');
  assert.equal(baruch.sources[0].url, 'https://baruch-mba.com/events');
  assert.equal(industry.sources[0].url, 'https://redmoneyevents.com/event/ifninvestoramericas2026/');
  assert.equal(localInvestingFindings('brooklyn')[0].sources[0], habibiTechSummit.source);
  assert.equal(localInvestingFindings('bronx')[0].sources[0].url,
    'https://www.mcnny.org/events/mwcep-spring-cohort-2026-session-7-financial-literacy-project-management');
});
