import type { GlobeCity } from '../data/globeCities.ts';
import type { DecisionPlan } from './decisionPlan.ts';
import { CRITERIA, EMPTY_COST, nonNegativeNumber, scenarioTotals } from './decisionMath.ts';
import { budgetReviewStatus } from './budgetReview.ts';
import { costStressCase } from './costStress.ts';
import { decisionScopeKey, scopedPreference } from './decisionScope.ts';
import { EMPTY_FEASIBILITY, FEASIBILITY_GATES, hasCurrentSupport, hasDatedSupport, isPublicSourceUrl, type FeasibilityRecord } from './feasibility.ts';

export const BRIEF_FIELDS = [
  { key: 'model', label: 'Business model' },
  { key: 'sector', label: 'Sector' },
  { key: 'goal', label: 'Success criteria' },
  { key: 'timeframe', label: 'Target timing' },
] as const;

export const BRIEF_COST_FIELDS = [
  { key: 'setup', label: 'One-time setup' },
  { key: 'rent', label: 'Monthly premises' },
  { key: 'payroll', label: 'Monthly payroll' },
  { key: 'services', label: 'Monthly services' },
  { key: 'other', label: 'Other monthly costs' },
  { key: 'cash', label: 'Starting cash' },
] as const;

export type BriefGateState = 'documented' | 'review' | 'advice' | 'open';

/** These labels describe the research record, never permission to launch. */
export function briefGateState(record: FeasibilityRecord, today: string, scope: string): BriefGateState {
  if (record.status === 'needs_advice') return 'advice';
  if (hasCurrentSupport(record, today, scope)) return 'documented';
  if (hasDatedSupport(record, today) && record.scopeKey !== scope) return 'review';
  return 'open';
}

export function briefGateNextStep(record: FeasibilityRecord, today: string, scope: string): string {
  const state = briefGateState(record, today, scope);
  if (state === 'advice') return 'Resolve the question with an appropriate specialist and record the outcome.';
  if (state === 'review') return 'Review the saved evidence for the current model, sector, goal and timing, including any edits to the finding, status or source. Set the review date again after checking.';
  if (state === 'documented') return 'User-recorded evidence is present for this brief. Validate its accuracy, applicability and current requirements before relying on it.';
  if (record.status === 'unknown') return 'Investigate this requirement for the proposed activity, entity and address. Record your assessment and dated evidence.';
  const missing: string[] = [];
  if (record.note.trim().length < 20) missing.push('a finding or not-applicable reason of at least 20 characters');
  if (record.status === 'confirmed' && !isPublicSourceUrl(record.sourceUrl)) missing.push('an http(s) source URL without embedded credentials');
  const date = new Date(`${record.reviewedOn}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(record.reviewedOn) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== record.reviewedOn || record.reviewedOn > today) {
    missing.push('a valid review date that is not in the future');
  }
  if (record.scopeKey !== scope) missing.push('a review against the current business brief');
  return `Still needed: ${missing.join('; ')}.`;
}

export function buildBriefCity(plan: DecisionPlan, city: GlobeCity, today: string) {
  const scope = decisionScopeKey(plan);
  const gates = FEASIBILITY_GATES.map(gate => {
    const record = { ...EMPTY_FEASIBILITY, ...plan.feasibility[city.id]?.[gate.id] };
    return { ...gate, record, state: briefGateState(record, today, scope), nextStep: briefGateNextStep(record, today, scope) };
  });
  const cost = { ...EMPTY_COST, ...plan.costs[city.id] };
  const costFields = BRIEF_COST_FIELDS.map(field => ({ ...field, value: nonNegativeNumber(cost[field.key]), raw: cost[field.key] }));
  const missingCosts = costFields.filter(field => field.value === null);
  const ratings = CRITERIA.map(criterion => {
    const score = plan.scores[city.id]?.[criterion.id];
    const recorded = Number.isFinite(score) && score >= 1 && score <= 5;
    const current = recorded && plan.scoreScopes[city.id]?.[criterion.id] === scope;
    return { ...criterion, score: recorded ? score : null, current, weight: plan.weights[criterion.id] ?? criterion.weight };
  });
  const reviewRatings = ratings.filter(rating => rating.score !== null && !rating.current);
  const missingRatings = ratings.filter(rating => rating.score === null);
  const weightsValid = ratings.every(rating => Number.isFinite(rating.weight) && rating.weight >= 0 && rating.weight <= 100);
  const positiveWeights = weightsValid && ratings.reduce((total, rating) => total + rating.weight, 0) > 0;
  const preference = scopedPreference(plan, city.id);
  const preferenceStatus = reviewRatings.length ? 'Review required' : missingRatings.length ? 'Incomplete' : !positiveWeights ? 'Weights need review' : 'Current brief';
  const totals = scenarioTotals(cost);
  const budgetReview = budgetReviewStatus(plan,city.id,today);
  const fundingGap = costStressCase(cost,1).cashGap;
  const rawNotes = plan.notes[city.id] || '';
  const notes = rawNotes.trim() ? rawNotes : '';
  const actions: { key: string; title: string; detail: string }[] = [];
  const advice = gates.filter(gate => gate.state === 'advice');
  const review = gates.filter(gate => gate.state === 'review');
  const open = gates.filter(gate => gate.state === 'open');
  if (advice.length) actions.push({ key: 'advice', title: 'Get specialist advice', detail: advice.map(gate => gate.label).join('; ') + '.' });
  if (totals.shortfall) actions.push({ key: 'cash', title: 'Resolve the setup cash gap', detail: 'Your starting-cash assumption is lower than your one-time setup assumption. No financing is modeled.' });
  if (!totals.shortfall && fundingGap !== null && fundingGap > 0) actions.push({ key: 'funding', title: 'Resolve the first-year cash gap', detail: 'Your starting-cash assumption does not cover setup plus twelve months of spending. Validate the funding or revenue plan separately; neither is modeled here.' });
  if (review.length || reviewRatings.length) actions.push({ key: 'scope', title: 'Recheck the current business brief', detail: `${review.length} feasibility ${review.length === 1 ? 'item' : 'items'} and ${reviewRatings.length} preference ${reviewRatings.length === 1 ? 'rating need' : 'ratings need'} review for this brief.` });
  if (open.length) actions.push({ key: 'gates', title: 'Complete the feasibility research', detail: open.map(gate => gate.label).join('; ') + '.' });
  if (missingCosts.length) actions.push({ key: 'costs', title: 'Fill or correct cost inputs', detail: missingCosts.map(field => field.label).join('; ') + '. Unknown values are not zero.' });
  if (!missingCosts.length && budgetReview.state !== 'recorded') actions.push({ key:'budget-review',title:'Review the budget assumptions',detail:'Record where the whole budget came from and review it against the current amounts, currency and business brief. Amounts being filled does not validate them.' });
  if (missingRatings.length) actions.push({ key: 'ratings', title: 'Support the remaining preferences', detail: `${missingRatings.map(rating => rating.label).join('; ')}. Rate only after gathering relevant evidence.` });
  if (!positiveWeights) actions.push({ key: 'weights', title: 'Review the relative weights', detail: 'Use weights between 0 and 100, with a positive total across the five criteria.' });
  if (!notes) actions.push({ key: 'notes', title: 'Capture the reasoning', detail: 'No general evidence notes are recorded. Add dated quotes, research findings and unresolved questions in Evidence.' });
  if (!actions.length) actions.push({ key: 'validate', title: 'Validate the research before deciding', detail: 'Inputs are present, not independently verified. Check sources, costs and business-specific requirements with the responsible decision-maker and advisers.' });
  return { city, gates, documented: gates.filter(gate => gate.state === 'documented').length, advice: advice.length, review: review.length, open: open.length, cost, costFields, missingCosts, totals, fundingGap, budgetReview, ratings, reviewRatings, missingRatings, preference, preferenceStatus, notes, actions };
}

/** Keep shortlist order. Never rank cities or combine different currencies. */
export function buildDecisionBrief(plan: DecisionPlan, cities: GlobeCity[], today: string) {
  const rows = cities.map(city => buildBriefCity(plan, city, today));
  const currencies = [...new Set(rows.map(row => row.cost.currency))];
  return {
    cities: rows,
    missingBriefFields: BRIEF_FIELDS.filter(field => !plan[field.key].trim()),
    documented: rows.reduce((total, row) => total + row.documented, 0),
    gateCount: rows.length * FEASIBILITY_GATES.length,
    advice: rows.reduce((total, row) => total + row.advice, 0),
    review: rows.reduce((total, row) => total + row.review + row.reviewRatings.length, 0),
    completeCosts: rows.filter(row => !row.missingCosts.length).length,
    currencies,
    mixedCurrencies: currencies.length > 1,
  };
}
