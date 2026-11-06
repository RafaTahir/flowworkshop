import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyDecisionPlan } from '../src/lib/decisionPlan.ts';
import { CRITERIA, EMPTY_COST } from '../src/lib/decisionMath.ts';
import { FEASIBILITY_GATES, EMPTY_FEASIBILITY } from '../src/lib/feasibility.ts';
import { recordBudgetReview } from '../src/lib/budgetReview.ts';
import { decisionScopeKey } from '../src/lib/decisionScope.ts';
import { GLOBE_CITIES } from '../src/data/globeCities.ts';
import { briefGateState, briefGateNextStep, buildBriefCity, buildDecisionBrief } from '../src/lib/decisionBrief.ts';

const today = '2026-11-06';
const singapore = GLOBE_CITIES.find(city => city.id === 'singapore');
const london = GLOBE_CITIES.find(city => city.id === 'london');
const documented = (scope, changes = {}) => ({ status: 'confirmed', note: 'Case-specific route checked against the official guidance.', sourceUrl: 'https://example.org/guidance', reviewedOn: today, scopeKey: scope, ...changes });

function completePlan() {
  const plan = emptyDecisionPlan();
  Object.assign(plan, { business: 'Regional office', model: 'Professional services', sector: 'Design', goal: 'Serve regional customers', timeframe: '2027' });
  const scope = decisionScopeKey(plan);
  plan.feasibility.singapore = Object.fromEntries(FEASIBILITY_GATES.map(gate => [gate.id, documented(scope)]));
  plan.scores.singapore = Object.fromEntries(CRITERIA.map(criterion => [criterion.id, 4]));
  plan.scoreScopes.singapore = Object.fromEntries(CRITERIA.map(criterion => [criterion.id, scope]));
  plan.costs.singapore = { currency: 'SGD', setup: '10000', rent: '2000', payroll: '8000', services: '500', other: '500', cash: '120000' };
  plan.notes.singapore = 'Quotes still need independent validation.';
  plan.budgetReviews.singapore={note:'Synthetic assumptions only; supplier quotes still needed.',sourceUrl:'',reviewedOn:today,snapshotKey:''};
  return recordBudgetReview(plan,'singapore',today);
}

test('empty research is explicit, leaves amounts unknown and never recommends a city', () => {
  const plan = emptyDecisionPlan();
  const before = JSON.stringify(plan);
  const result = buildDecisionBrief(plan, [singapore, london], today);
  assert.equal(result.documented, 0);
  assert.equal(result.gateCount, 10);
  assert.equal(result.completeCosts, 0);
  assert.equal(result.missingBriefFields.length, 4);
  assert.equal(result.cities[0].preference, null);
  assert.equal(result.cities[0].preferenceStatus, 'Incomplete');
  assert.equal(result.cities[0].totals.monthly, null);
  assert.equal(result.cities[0].missingCosts.length, 6);
  assert.deepEqual(result.cities.map(row => row.city.id), ['singapore', 'london']);
  assert.equal(result.cities[0].actions[0].key, 'gates');
  assert.equal(JSON.stringify(plan), before);
  assert.equal('recommendedCity' in result, false);
});

test('completed user inputs are not labeled approval or a recommendation', () => {
  const result = buildBriefCity(completePlan(), singapore, today);
  assert.equal(result.documented, 5);
  assert.equal(result.preference, 4);
  assert.equal(result.preferenceStatus, 'Current brief');
  assert.equal(result.totals.yearOne, 142000);
  assert.equal(result.totals.runway, 10);
  assert.equal(result.fundingGap, 22000);
  assert.equal(result.actions[0].key, 'funding');
  assert.match(result.actions[0].detail, /neither is modeled/);
  assert.match(result.gates[0].nextStep, /Validate its accuracy/);
});

test('brief changes invalidate feasibility and ratings, but preserve unscoped notes and costs', () => {
  const plan = completePlan();
  plan.sector = 'Restaurants';
  const result = buildDecisionBrief(plan, [singapore], today);
  assert.equal(result.documented, 0);
  assert.equal(result.review, 10);
  assert.equal(result.cities[0].preference, null);
  assert.equal(result.cities[0].preferenceStatus, 'Review required');
  assert.equal(result.cities[0].actions[0].key, 'funding');
  assert.ok(result.cities[0].actions.some(action=>action.key==='scope'));
  assert.equal(result.cities[0].totals.yearOne, 142000);
  assert.equal(result.cities[0].notes, plan.notes.singapore);
  const renamed = completePlan();
  renamed.business = 'New project name';
  assert.equal(buildBriefCity(renamed, singapore, today).documented, 5);
});

test('status alone, future dates, invalid dates and unsafe sources never count as evidence', () => {
  const scope = decisionScopeKey(emptyDecisionPlan());
  for (const changes of [{ note: 'Checked' }, { sourceUrl: '' }, { sourceUrl: 'javascript:alert(1)' }, { reviewedOn: '2026-11-07' }, { reviewedOn: '2026-02-30' }, { reviewedOn: '' }]) {
    const record = documented(scope, changes);
    assert.equal(briefGateState(record, today, scope), 'open');
    assert.match(briefGateNextStep(record, today, scope), /Still needed:/);
  }
  assert.equal(briefGateState(documented(scope, { status: 'needs_advice' }), today, scope), 'advice');
  assert.equal(briefGateState(documented(scope, { status: 'not_applicable', sourceUrl: '' }), today, scope), 'documented');
  assert.equal(briefGateState(documented(undefined), today, scope), 'review');
  assert.equal(briefGateState(EMPTY_FEASIBILITY, today, scope), 'open');
});

test('mixed currencies remain separate and costs never fill blanks with zero', () => {
  const plan = completePlan();
  plan.costs.london = { ...EMPTY_COST, currency: 'GBP', setup: '0', rent: '0', payroll: '0', services: '0', other: '0', cash: '100' };
  const result = buildDecisionBrief(plan, [london, singapore], today);
  assert.deepEqual(result.currencies, ['GBP', 'SGD']);
  assert.equal(result.mixedCurrencies, true);
  assert.equal(result.completeCosts, 2);
  assert.deepEqual(result.cities.map(row => row.city.id), ['london', 'singapore']);
  assert.equal(result.cities[0].totals.yearOne, 0);
  assert.equal(result.cities[0].totals.runway, null);
  assert.equal('combinedCost' in result, false);
  plan.costs.london.other = '';
  assert.equal(buildBriefCity(plan, london, today).totals.yearOne, null);
  assert.equal(buildBriefCity(plan, london, today).missingCosts.length, 1);
  plan.costs.london.other = '-100';
  assert.equal(buildBriefCity(plan, london, today).missingCosts.length, 1);
});

test('advice and cash gaps precede routine research, while zero weights block preferences', () => {
  const plan = completePlan();
  plan.feasibility.singapore.work.status = 'needs_advice';
  plan.costs.singapore.cash = '1';
  plan.weights = Object.fromEntries(CRITERIA.map(criterion => [criterion.id, 0]));
  const result = buildBriefCity(plan, singapore, today);
  assert.equal(result.advice, 1);
  assert.equal(result.preference, null);
  assert.equal(result.preferenceStatus, 'Weights need review');
  assert.deepEqual(result.actions.slice(0, 2).map(action => action.key), ['advice', 'cash']);
  assert.ok(result.actions.some(action => action.key === 'weights'));
  assert.equal(result.totals.runway, 0);
});

test('no shortlist yields a truthful empty brief and no aggregate percentage', () => {
  const result = buildDecisionBrief(emptyDecisionPlan(), [], today);
  assert.equal(result.gateCount, 0);
  assert.equal(result.cities.length, 0);
  assert.equal(result.mixedCurrencies, false);
  assert.deepEqual(result.currencies, []);
  assert.equal('readiness' in result, false);
});


test('general notes retain original text without claiming scoped validation', () => {
  const plan = completePlan();
  plan.notes.singapore = '  Research note\nwith original whitespace.  ';
  assert.equal(buildBriefCity(plan, singapore, today).notes, plan.notes.singapore);
  plan.notes.singapore = ' \n ';
  const result = buildBriefCity(plan, singapore, today);
  assert.equal(result.notes, '');
  assert.ok(result.actions.some(action => action.key === 'notes'));
});

test('funding prompts distinguish setup, first-year and missing amounts without predicting revenue', () => {
 const plan = completePlan();
 plan.costs.singapore.cash = '150000';
 let result = buildBriefCity(plan,singapore,today);
 assert.equal(result.fundingGap,0);
 assert.equal(result.actions[0].key,'budget-review');
 const rereviewed=recordBudgetReview(plan,'singapore',today);
 assert.equal(buildBriefCity(rereviewed,singapore,today).actions[0].key,'validate');
 plan.costs.singapore.cash = '9000';
 result = buildBriefCity(plan,singapore,today);
 assert.equal(result.actions[0].key,'cash');
 assert.equal(result.actions.some(action=>action.key==='funding'),false);
 plan.costs.singapore.cash = '';
 result = buildBriefCity(plan,singapore,today);
 assert.equal(result.fundingGap,null);
 assert.equal(result.actions.some(action=>action.key==='funding'),false);
});

test('an exactly funded decimal budget cannot produce a phantom funding action',()=>{
 const p=completePlan();p.costs.singapore={currency:'SGD',setup:'1000',rent:'1000.10',payroll:'2000.20',services:'0',other:'0',cash:'37003.60'};
 const row=buildBriefCity(p,singapore,today);assert.equal(row.fundingGap,0);assert.ok(!row.actions.some(action=>action.key==='funding'));
 p.costs.singapore.cash='37003.59';assert.ok(buildBriefCity(p,singapore,today).actions.some(action=>action.key==='funding'));
});
