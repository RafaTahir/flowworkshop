import assert from 'node:assert/strict';
import test from 'node:test';
import { formatActionPlan } from '../src/features/entry/actionPlan.ts';
import { buildBoroughInvestingPlan } from '../src/features/entry/boroughInvestingPlan.ts';
import { boroughInvestingPlanPath, boroughInvestingPlansPath, spokenBoroughInvestingPlan } from '../src/features/entry/boroughInvestingRoute.ts';
import { actionStepIds } from '../src/features/entry/planMetadata.ts';
import { getNYCAtlasBrief } from '../src/features/nyc/index.ts';
import { nycArabicFinancialCounseling } from '../src/features/nyc/nycArabicFinancialCounseling.ts';

test('an explicit NYC investing request opens the right launch plan after voice review', () => {
  for (const phrase of ['halal investing', 'a Shariah-compliant investing app', 'I want a New York City halal investing launch plan']) {
    assert.equal(spokenBoroughInvestingPlan(phrase), boroughInvestingPlansPath, phrase);
  }
  for (const { borough } of getNYCAtlasBrief().activity) {
    assert.equal(spokenBoroughInvestingPlan('a halal investing launch plan for ' + borough.name), boroughInvestingPlanPath(borough.id));
    assert.equal(spokenBoroughInvestingPlan('open my ' + borough.name + ' Islamic investment plan'), boroughInvestingPlanPath(borough.id));
  }
  assert.equal(spokenBoroughInvestingPlan("I'd like a Shariah-compliant stock trading app for Queens"), boroughInvestingPlanPath('queens'));
  assert.equal(spokenBoroughInvestingPlan('I want to build a Shariah-compliant investing app in Brooklyn'), boroughInvestingPlanPath('brooklyn'));
  assert.equal(spokenBoroughInvestingPlan('We’re launching a halal investing app in the Bronx'), boroughInvestingPlanPath('bronx'));
  for (const phrase of ['finance', 'stock screening', 'not a halal investing app', 'halal investing in Queens or Brooklyn',
    'a halal investing plan for Albany', 'Islamic banking', 'retail or halal investing', 'Brooklyn', '']) {
    assert.equal(spokenBoroughInvestingPlan(phrase), null, phrase);
  }
});

test('every investing checklist carries its own borough evidence, commercial test and regulator sources', () => {
  const atlas = getNYCAtlasBrief();
  for (const { borough } of atlas.activity) {
    const plan = buildBoroughInvestingPlan(borough.id);
    assert.deepEqual(plan.phases.map(phase => phase.day), [30, 60, 90]);
    assert.deepEqual(plan.phases.flatMap(phase => phase.steps.map(step => step.id)), actionStepIds);
    const text = formatActionPlan(plan, ['customers']);
    assert.match(text, /1 of 6 tasks complete/);
    assert.match(text, /\[x\] Test free screening against the \$5 option/);
    assert.ok(text.includes(borough.county + ' (' + borough.fips + ')'));
    assert.match(text, /53\.9%.*unbanked NYC households/s);
    assert.match(text, /sec\.gov\/resources-small-businesses\/capital-raising-building-blocks\/broker-dealers/);
    assert.match(text, /nysenate\.gov\/legislation\/laws\/GBS\/359-EEE/);
    assert.ok(text.split('\n').includes('Compare paid pilot results · https://flowworkshop.vercel.app/nyc/investing/paid-pilots/' + borough.id));
    assert.ok(text.split('\n').includes('See a screening rule change · https://flowworkshop.vercel.app/nyc/investing#fi-example-rule-change'));
    assert.ok(text.split('\n').includes('Printable interview card in Arabic · https://flowworkshop.vercel.app/nyc/investing/pilot/field-card-' + borough.id + '-ar.html'));
    for (const event of atlas.financeEvents) {
      assert.equal(text.includes(event.title), event.boroughFips === borough.fips, borough.name + ' · ' + event.title);
      if (event.boroughFips === borough.fips) assert.ok(text.includes(event.source.url));
    }
    if (borough.id === 'staten-island') {
      assert.match(text, /Program coverage remains open/);
      assert.match(text, /College of Staten Island/);
    }
  }
});

test('only the Brooklyn plan adds the dated citywide Arabic counseling materials and the local wording check', () => {
  const { title, reading, period, gap, action, url, relatedSources } = nycArabicFinancialCounseling;
  const brooklyn = buildBoroughInvestingPlan('brooklyn');
  assert.equal(brooklyn.findings.find(finding => finding.title === title)?.url, url);
  assert.equal(period, 'June 2024 campaign launch · New York City');
  assert.match(reading, /published Arabic materials on debt, credit and saving/);
  assert.match(reading, /18 or older who live or work in the city.*Central Brooklyn/);
  assert.match(gap, /Paid demand and religious affiliation require separate evidence/);
  assert.match(action, /Before the one-question pilot.*\$5 monthly report.*separate from the pilot tally and actual payments/);
  assert.equal(url, 'https://www.nyc.gov/assets/dca/images/content/media/FEC-CampaignAd-Road-Arabic.pdf');
  const text = formatActionPlan(brooklyn);
  for (const line of [title.toUpperCase(), reading, period, gap, action, url, ...relatedSources.map(source => source.url)]) {
    assert.ok(text.includes(line), line);
  }
  for (const { borough } of getNYCAtlasBrief().activity) {
    if (borough.id !== 'brooklyn') assert.ok(!formatActionPlan(buildBoroughInvestingPlan(borough.id)).includes(url));
  }
});

test('the borough investing plan links local cellular-only findings to a mobile demo check', () => {
  const readings = [
    ['bronx', '20.1%', '110,554'],
    ['brooklyn', '14.1%', '140,651'],
    ['manhattan', '14.5%', '120,342'],
    ['queens', '18.7%', '161,489'],
    ['staten-island', '16.2%', '28,323'],
  ];
  for (const [borough, percent, count] of readings) {
    const plan = buildBoroughInvestingPlan(borough);
    const text = formatActionPlan(plan, []);
    const finding = plan.findings.find(item => item.title.startsWith('Cellular-only internet subscriptions'));
    assert.ok(finding.reading.includes(percent + ' of all households'));
    assert.ok(finding.reading.includes(count + ' ±'));
    assert.match(finding.action, /text-first demo over cellular data/);
    assert.match(finding.url, /acsdt1y2025-b28002\.dat$/);
    assert.ok(text.includes(finding.reading) && text.includes(finding.action) && text.includes(finding.url));
    for (const [, , otherCount] of readings.filter(([id]) => id !== borough)) {
      assert.ok(!text.includes(otherCount + ' ±'));
    }
  }
});
