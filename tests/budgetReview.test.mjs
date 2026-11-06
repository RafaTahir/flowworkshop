import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyDecisionPlan, parseDecisionPlan } from '../src/lib/decisionPlan.ts';
import { budgetSnapshotKey, budgetReviewStatus, recordBudgetReview, budgetReviewMemoLines, validReviewDate } from '../src/lib/budgetReview.ts';
import { createDecisionBackup, readDecisionBackup } from '../src/lib/decisionBackup.ts';
const today='2026-11-06';
function plan(){const p=emptyDecisionPlan();Object.assign(p,{model:'Professional services',sector:'Design',goal:'Serve clients',timeframe:'2027'});p.costs.london={currency:'GBP',setup:'10000',rent:'3000',payroll:'12000',services:'1000',other:'0',cash:'200000'};p.budgetReviews.london={note:'Assumptions only: office and payroll need supplier confirmation.',sourceUrl:'',reviewedOn:today,snapshotKey:''};return p;}
test('complete amounts alone never claim a budget review',()=>{const p=plan();assert.equal(budgetReviewStatus(p,'london',today).state,'needs_review');p.budgetReviews={};assert.equal(budgetReviewStatus(p,'london',today).state,'incomplete');});
test('explicit review binds the whole budget, business brief and evidence without mutation',()=>{const p=plan();const before=JSON.stringify(p);const reviewed=recordBudgetReview(p,'london',today);assert.equal(JSON.stringify(p),before);assert.equal(budgetReviewStatus(reviewed,'london',today).state,'recorded');assert.equal(reviewed.budgetReviews.london.snapshotKey,budgetSnapshotKey(reviewed,'london'));});
test('amount, currency, brief, source, note and review-date changes invalidate the match',()=>{const reviewed=recordBudgetReview(plan(),'london',today);for(const mutate of [p=>p.costs.london.rent='4000',p=>p.costs.london.currency='USD',p=>p.sector='Retail',p=>p.model='Local service',p=>p.goal='Different clients',p=>p.timeframe='2028',p=>p.budgetReviews.london.sourceUrl='https://example.org/quote',p=>p.budgetReviews.london.note+=' Additional exclusion.',p=>p.budgetReviews.london.reviewedOn='2026-11-05']){const p=structuredClone(reviewed);mutate(p);assert.equal(budgetReviewStatus(p,'london',today).state,'needs_review');}});
test('renaming a project and equivalent numeric formatting do not invalidate scope',()=>{const reviewed=recordBudgetReview(plan(),'london',today);reviewed.business='Another project label';reviewed.costs.london.rent='3000.00';assert.equal(budgetReviewStatus(reviewed,'london',today).state,'recorded');});
test('invalid dates, short evidence and unsafe URLs cannot be recorded',()=>{for(const mutate of [p=>p.budgetReviews.london.note='Guess',p=>p.budgetReviews.london.reviewedOn='2026-02-30',p=>p.budgetReviews.london.reviewedOn='2026-11-07',p=>p.budgetReviews.london.sourceUrl='javascript:alert(1)',p=>p.budgetReviews.london.sourceUrl='https://user:password@example.org',p=>p.costs.london.other='']){const p=plan();mutate(p);assert.equal(budgetReviewStatus(p,'london',today).canRecord,false);assert.equal(recordBudgetReview(p,'london',today),p);}assert.equal(validReviewDate('2024-02-29',today),true);assert.equal(validReviewDate('2025-02-29',today),false);});
test('zero is a deliberate valid input and private quote references need no public URL',()=>{const p=plan();p.costs.london.other='0';assert.equal(budgetReviewStatus(recordBudgetReview(p,'london',today),'london',today).state,'recorded');});
test('old version-one plans and backups retain costs without manufacturing provenance',()=>{const old=plan();delete old.budgetReviews;const parsed=parseDecisionPlan(old,['london']);assert.deepEqual(parsed.costs,old.costs);assert.deepEqual(parsed.budgetReviews,{});assert.equal(budgetReviewStatus(parsed,'london',today).state,'incomplete');});
test('backup round trip retains bounded budget evidence and its exact match',()=>{const reviewed=recordBudgetReview(plan(),'london',today);const restored=readDecisionBackup(JSON.stringify(createDecisionBackup(reviewed,['london'],['london'],today)),['london']);assert.deepEqual(restored.plan.budgetReviews,reviewed.budgetReviews);assert.equal(budgetReviewStatus(restored.plan,'london',today).state,'recorded');const raw=plan();raw.budgetReviews.london.note='x'.repeat(9000);raw.budgetReviews.london.sourceUrl='javascript:alert(1)';const parsed=parseDecisionPlan(raw,['london']);assert.equal(parsed.budgetReviews.london.note.length,3000);assert.equal(parsed.budgetReviews.london.sourceUrl,'');});
test('memo records provenance with its limits and never certifies quotes',()=>{const reviewed=recordBudgetReview(plan(),'london',today);let text=budgetReviewMemoLines(reviewed,'london',today).join('\n');assert.match(text,/Review recorded by user/);assert.ok(text.includes(reviewed.budgetReviews.london.note));assert.match(text,/not per-line quote verification/);reviewed.costs.london.rent='5000';text=budgetReviewMemoLines(reviewed,'london',today).join('\n');assert.match(text,/Review needed/);});

test('maximum escaped scope and evidence retain their exact review through reload and backup',()=>{
 for(const character of ['\\','"','\u0000','\\"\n']){
  const p=plan();p.sector=character.repeat(100).slice(0,100);p.goal=character.repeat(400).slice(0,400);p.timeframe=character.repeat(100).slice(0,100);
  p.budgetReviews.london.note=character.repeat(3000).slice(0,3000);
  p.budgetReviews.london.sourceUrl='https://example.org/'+character.repeat(2000).slice(0,1980);
  const reviewed=recordBudgetReview(p,'london',today);
  assert.equal(budgetReviewStatus(reviewed,'london',today).state,'recorded');
  assert.ok(reviewed.budgetReviews.london.snapshotKey.length>8192);
  const reloaded=parseDecisionPlan(JSON.parse(JSON.stringify(reviewed)),['london']);
  assert.equal(reloaded.budgetReviews.london.snapshotKey,reviewed.budgetReviews.london.snapshotKey);
  assert.equal(budgetReviewStatus(reloaded,'london',today).state,'recorded');
  const restored=readDecisionBackup(JSON.stringify(createDecisionBackup(reviewed,['london'],['london'],today)),['london']);
  assert.equal(budgetReviewStatus(restored.plan,'london',today).state,'recorded');
 }
});
