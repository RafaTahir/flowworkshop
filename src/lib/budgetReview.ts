import type { DecisionPlan } from './decisionPlan.ts';
import { EMPTY_COST, nonNegativeNumber } from './decisionMath.ts';
import { decisionScopeKey } from './decisionScope.ts';
import { isPublicSourceUrl } from './feasibility.ts';
export interface BudgetReview { note: string; sourceUrl: string; reviewedOn: string; snapshotKey: string }
// Includes JSON escaping of every bounded scope/evidence field, including the nested scope key.
// A full match stays inspectable; truncating it can falsely invalidate an unchanged review.
export const MAX_BUDGET_SNAPSHOT_CHARS = 65536;
export const EMPTY_BUDGET_REVIEW: BudgetReview = { note: '', sourceUrl: '', reviewedOn: '', snapshotKey: '' };
const fields = ['setup','rent','payroll','services','other','cash'] as const;
export function validReviewDate(value:string,today:string):boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value > today) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}
/** A deterministic match to inputs and the user's evidence, never an authenticity check. */
export function budgetSnapshotKey(plan:DecisionPlan,cityId:string):string {
  const cost = { ...EMPTY_COST,...plan.costs[cityId] };
  const review = { ...EMPTY_BUDGET_REVIEW,...plan.budgetReviews?.[cityId] };
  return JSON.stringify([decisionScopeKey(plan),cost.currency,...fields.map(key=>nonNegativeNumber(cost[key])),review.note.trim(),review.sourceUrl.trim(),review.reviewedOn]);
}
export function budgetReviewStatus(plan:DecisionPlan,cityId:string,today:string) {
  const cost = { ...EMPTY_COST,...plan.costs[cityId] };
  const review = { ...EMPTY_BUDGET_REVIEW,...plan.budgetReviews?.[cityId] };
  const missing:string[] = [];
  if (fields.some(key=>nonNegativeNumber(cost[key])===null)) missing.push('six usable cost and cash inputs');
  if (review.note.trim().length < 20) missing.push('a source or assumption explanation of at least 20 characters');
  if (review.sourceUrl.trim() && !isPublicSourceUrl(review.sourceUrl.trim())) missing.push('a valid optional source URL without embedded credentials');
  if (!validReviewDate(review.reviewedOn,today)) missing.push('a valid review date that is not in the future');
  const matches = review.snapshotKey === budgetSnapshotKey(plan,cityId);
  const state = missing.length ? 'incomplete' : matches ? 'recorded' : 'needs_review';
  return { state, review, missing, canRecord:missing.length===0, matches } as const;
}
export function recordBudgetReview(plan:DecisionPlan,cityId:string,today:string):DecisionPlan {
  const status = budgetReviewStatus(plan,cityId,today);
  if (!status.canRecord) return plan;
  return { ...plan,budgetReviews:{ ...plan.budgetReviews,[cityId]:{...status.review,snapshotKey:budgetSnapshotKey(plan,cityId)} } };
}
export function budgetReviewMemoLines(plan:DecisionPlan,cityId:string,today:string):string[] {
  const status = budgetReviewStatus(plan,cityId,today);
  return [
    `Budget provenance: ${status.state==='recorded'?'Review recorded by user for current inputs and brief':status.state==='needs_review'?'Review needed for current inputs or evidence':'Incomplete review record'}`,
    `Budget explanation: ${status.review.note || 'Not recorded'}`,
    `Budget source: ${status.review.sourceUrl || 'No public source URL recorded; private quote references may be described in notes'}`,
    `Budget reviewed on: ${status.review.reviewedOn || 'Not dated'}`,
    'A recorded review does not verify quote accuracy, age, coverage, or market representativeness. This is one record for the whole budget, not per-line quote verification.',
  ];
}
