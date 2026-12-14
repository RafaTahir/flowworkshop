import test from 'node:test';
import assert from 'node:assert/strict';
import { blankPilot, pilotIssue, pilotMetrics, pilotExport, pilotProblem } from '../src/features/pilot/pilotMath.ts';

test('pilot economics use separate denominators and keep price and targets separate from results', () => {
  const trial = { ...blankPilot(), price: 8, qualified: 40, paid: 8, spend: 100, eligible: 5, renewed: 4, conversionTarget: 12 };
  assert.deepEqual(pilotMetrics(trial).map(row => row.actual), [20, 12.5, 80]);
  assert.equal(pilotMetrics(trial)[0].target, 12);
  assert.equal(pilotProblem(trial), null);
  const text = pilotExport([trial, blankPilot()]);
  assert.match(text,/Acquisition cost: \$12\.50/);
  assert.match(text,/Qualified people offered this price: 40/);
  assert.match(text,/Successful second-month payments: 4/);
  assert.match(text,/Unknown/);
});

test('zero conversions are distinct from missing or undefined ratios', () => {
  const trial = { ...blankPilot(), paid: 0, qualified: 10, eligible: 0, renewed: 0, spend: 50 };
  assert.deepEqual(pilotMetrics(trial).map(row => row.actual),[0,null,null]);
  assert.deepEqual(pilotMetrics(blankPilot()).map(row => row.actual),[null,null,null]);
});

test('reject impossible same-cohort counts, negative spend and invalid targets', () => {
  for (const values of [{paid:3,qualified:2},{eligible:3,paid:2},{renewed:2,eligible:1},{spend:-4},{renewalTarget:101},{qualified:0.5}]) {
    assert.ok(pilotProblem({...blankPilot(), ...values}));
  }
});

test('missing stages still constrain later counts to the known cohort', () => {
  const trial = { ...blankPilot(), qualified: 1, eligible: 5, renewed: 5 };
  assert.equal(pilotIssue(trial)?.field, 'eligible');
  assert.match(pilotProblem(trial), /cannot exceed qualified people/);
  assert.deepEqual(pilotMetrics(trial).map(row => row.actual), [null, null, null]);
  assert.equal(pilotIssue({ paid: 0, renewed: 1 })?.field, 'renewed');
  assert.equal(pilotIssue({ qualified: 1, renewed: 2 })?.field, 'renewed');

  const partial = { ...trial, qualified: 5 };
  assert.equal(pilotProblem(partial), null);
  assert.deepEqual(pilotMetrics(partial).map(row => row.actual), [null, null, 100]);
  assert.equal(pilotIssue({ qualified: 0, renewed: 0 }), null);
});
