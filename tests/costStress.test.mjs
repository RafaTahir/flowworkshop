import test from 'node:test';
import assert from 'node:assert/strict';
import { costStressCase } from '../src/lib/costStress.ts';
import { EMPTY_COST } from '../src/lib/decisionMath.ts';
const base={...EMPTY_COST,setup:'10000',rent:'2000',payroll:'8000',services:'500',other:'500',cash:'120000'};
test('higher-spend illustration uses only the user base case with no assumed revenue or FX',()=>{
 assert.deepEqual(costStressCase(base,1),{multiplier:1,monthly:11000,firstYear:142000,runway:10,cashGap:22000});
 const high=costStressCase(base,1.2);assert.equal(high.monthly,13200);assert.equal(high.firstYear,168400);assert.ok(Math.abs(high.runway-8.333333333)<1e-8);assert.equal(high.cashGap,48400);
 assert.equal(base.rent,'2000');
});
test('missing values remain unknown and incomplete cash does not invalidate known costs',()=>{
 assert.deepEqual(costStressCase(EMPTY_COST,1.2),{multiplier:1.2,monthly:null,firstYear:null,runway:null,cashGap:null});
 const withoutCash=costStressCase({...base,cash:''},1.2);assert.equal(withoutCash.firstYear,168400);assert.equal(withoutCash.runway,null);assert.equal(withoutCash.cashGap,null);
 const withoutSetup=costStressCase({...base,setup:''},1.2);assert.equal(withoutSetup.monthly,13200);assert.equal(withoutSetup.firstYear,null);assert.equal(withoutSetup.cashGap,null);
});
test('zero costs and cash shortfalls are explicit, not infinite or negative runway',()=>{
 const noSpend=costStressCase({...EMPTY_COST,setup:'100',rent:'0',payroll:'0',services:'0',other:'0',cash:'200'},1.5);assert.equal(noSpend.runway,null);assert.equal(noSpend.cashGap,0);assert.equal(noSpend.firstYear,100);
 const short=costStressCase({...base,cash:'5000'},1.2);assert.equal(short.runway,0);assert.equal(short.cashGap,163400);
});
test('unsupported multipliers and non-finite derived runway cannot become a displayed forecast',()=>{
 for(const n of [-1,11,Infinity,NaN])assert.throws(()=>costStressCase(base,n));
 const tiny=costStressCase({...base,rent:'5e-324',payroll:'0',services:'0',other:'0'},1);assert.equal(tiny.runway,null);
 assert.equal(costStressCase({...base,rent:'invalid'},1.2).firstYear,null);
});

test('exact decimal funding does not produce a phantom gap while real cents remain visible',()=>{
 const cost={...base,currency:'GBP',setup:'1000',rent:'1000.10',payroll:'2000.20',services:'0',other:'0',cash:'37003.60'};
 assert.equal(costStressCase(cost,1).cashGap,0);
 assert.ok(costStressCase({...cost,cash:'37003.59'},1).cashGap>.0099);
 assert.equal(costStressCase({...cost,cash:'44204.32'},1.2).cashGap,0);
 assert.ok(costStressCase({...cost,setup:'1000000000000',rent:'0',payroll:'0',cash:'999999999999.99'},1).cashGap>.0099);
 assert.equal(costStressCase({...cost,cash:'37003.61'},1).cashGap,0);
});
