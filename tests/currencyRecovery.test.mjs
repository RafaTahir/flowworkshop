import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRENCIES, emptyDecisionPlan, parseDecisionPlan } from '../src/lib/decisionPlan.ts';
import { createDecisionSession } from '../src/lib/decisionSession.ts';
import { createDecisionBackup, readDecisionBackup } from '../src/lib/decisionBackup.ts';
import { EMPTY_COST } from '../src/lib/decisionMath.ts';

const ids = ['singapore'];
const scenario = { ...EMPTY_COST, currency:'CHF', setup:'1000', rent:'2000', payroll:'3000', services:'0', other:'0', cash:'100000' };
const plan = { ...emptyDecisionPlan(), business:'Preserve this project', costs:{singapore:scenario} };

test('unsupported and missing currencies cannot silently become USD in a restored budget', () => {
  for (const currency of ['CHF','BAD','',null,123,undefined]) {
    const raw = { ...plan, costs:{singapore:{ ...scenario, currency }} };
    assert.throws(() => parseDecisionPlan(raw, ids), /missing or unsupported currency/);
    const backup = {format:'flow-location-workspace',version:1,exportedAt:'2026-11-06',shortlist:ids,plan:raw};
    assert.throws(() => readDecisionBackup(JSON.stringify(backup), ids), /No currency conversion/);
    assert.equal(raw.costs.singapore.setup, '1000');
    assert.equal(raw.costs.singapore.currency, currency);
  }
});

test('a rejected saved currency retains its original bytes and blocks automatic writes', () => {
  const original = JSON.stringify(plan); let raw=original, writes=0;
  const disk={getItem(){return raw;},setItem(_key,value){writes++;raw=value;}};
  const session=createDecisionSession(),visible=session.read(disk,ids);
  assert.equal(visible.costs.singapore,undefined);
  assert.equal(session.unreadableCopy(),original);
  assert.equal(session.save({...visible,business:'Session draft'},disk),'unreadable');
  assert.equal(writes,0); assert.equal(raw,original);
  assert.throws(()=>session.reload(disk,ids),/unsupported currency/);
  assert.equal(session.read(disk,ids).business,'Session draft');
  assert.equal(session.replaceUnreadable({...emptyDecisionPlan(),business:'Explicit replacement'},disk),'saved');
  assert.equal(writes,1);assert.equal(JSON.parse(raw).business,'Explicit replacement');
});

test('a failed currency reload preserves current work and guards a newer saved record', () => {
  let raw=JSON.stringify({...emptyDecisionPlan(),business:'Current tab'});
  const disk={getItem(){return raw;},setItem(_key,value){raw=value;}},session=createDecisionSession();
  session.read(disk,ids);raw=JSON.stringify(plan);
  assert.throws(()=>session.reload(disk,ids),/unsupported currency/);
  assert.equal(session.read(disk,ids).business,'Current tab');
  raw=JSON.stringify({...emptyDecisionPlan(),business:'Another valid saved tab'});
  assert.equal(session.replaceUnreadable(emptyDecisionPlan(),disk),'conflict');
  assert.equal(JSON.parse(raw).business,'Another valid saved tab');
});

test('supported currencies and empty legacy records keep their existing semantics', () => {
  for (const currency of CURRENCIES) {
    const source={...plan,costs:{singapore:{...scenario,currency}}};
    const backup=createDecisionBackup(source,ids,ids,'2026-11-06');
    const restored=readDecisionBackup(JSON.stringify(backup),ids);
    assert.equal(restored.plan.costs.singapore.currency,currency);
    assert.equal(restored.plan.costs.singapore.setup,'1000');
  }
  for (const cost of [{},{setup:'',rent:''}]) assert.deepEqual(parseDecisionPlan({version:1,costs:{singapore:cost}},ids).costs.singapore,EMPTY_COST);
  assert.deepEqual(parseDecisionPlan({version:1,costs:{unknown:scenario}},ids).costs,{});
});
