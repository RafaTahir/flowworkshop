import assert from 'node:assert/strict';
import test from 'node:test';
import { formatActionPlan } from '../src/features/entry/actionPlan.ts';
import { buildBoroughInvestingPlan } from '../src/features/entry/boroughInvestingPlan.ts';
import { actionStepIds } from '../src/features/entry/planMetadata.ts';
import { getNYCAtlasBrief } from '../src/features/nyc/index.ts';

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
    assert.ok(text.includes('https://flowworkshop.vercel.app/nyc/investing/paid-pilots'));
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
