import type { PaidPilotCohort, PaidPilotResults } from './paidPilotResults.ts';
import { pilotIssue } from './pilotMath.ts';

export const paidValueLabels = {
  first: 'First-month value',
  second: 'Renewal value so far',
  afterSpend: 'Total less acquisition spend',
} as const;
export const paidValueTitle = 'Estimated subscription value';
export const paidValueNote = 'Each counted payment uses the recorded monthly price. The total subtracts acquisition spend once. Discounts, refunds, fees, taxes and other costs are excluded. Verify receipts separately.';
export const paidValueKeys = ['first', 'second', 'afterSpend'] as const;
type Estimate = number | 'Unknown' | 'Check inputs';
type Values = Record<typeof paidValueKeys[number], Estimate>;
const invalid: Values = { first: 'Check inputs', second: 'Check inputs', afterSpend: 'Check inputs' };
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function paidPilotValue(cohort: PaidPilotCohort): Values {
  const { price, paid, renewed, spend } = cohort;
  if (pilotIssue(cohort) || [price, spend].some(x => x !== undefined && Math.round(x * 100) / 100 !== x)
    || (price === 0 && ((paid ?? 0) > 0 || (renewed ?? 0) > 0))) return invalid;

  // Use whole cents. The shared Excel calculator preserves 15 significant digits.
  const cents = (count?: number) => price === undefined || count === undefined ? null : Math.round(price * 100) * count;
  const first = cents(paid);
  const second = cents(renewed);
  if ((first ?? 0) + (second ?? 0) > 999_999_999_999_999) return invalid;
  return {
    first: first === null ? 'Unknown' : first / 100,
    second: second === null ? 'Unknown' : second / 100,
    afterSpend: first === null || second === null || spend === undefined
      ? 'Unknown' : (first + second - Math.round(spend * 100)) / 100,
  };
}

export function showPaidValue(value: Estimate) {
  return typeof value === 'number' ? dollars.format(value || 0) : value;
}

export function hasPrice(results: PaidPilotResults) {
  return results.A.price !== undefined || results.B.price !== undefined;
}

export function paidValueRows(results: PaidPilotResults) {
  const a = paidPilotValue(results.A);
  const b = paidPilotValue(results.B);
  return paidValueKeys.map(key => [paidValueLabels[key], showPaidValue(a[key]), showPaidValue(b[key])]);
}
