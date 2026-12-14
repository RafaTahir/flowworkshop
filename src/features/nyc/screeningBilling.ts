import { halalSh } from './halalSh.ts';
import { pennyPro } from './pennyPro.ts';
import { musaffaPremium, zoyaPro } from './screeningPlans.ts';
import { numericTileValue } from '../voice/spokenValues.ts';
import { twelveScreeningPayments } from '../cities/marketSignals/newYorkInvesting.ts';

export const screeningPriceOptions = [3, 5, 7, 10] as const;
export const isScreeningPrice = (value: number) => screeningPriceOptions.some(price => price === value);

export function spokenScreeningPrice(answer: string) {
  const text = answer.trim().replace(/\s+(?:(?:a|per) month|monthly)[.!?]?$/i, '');
  const price = numericTileValue(text, { quantity: 'usd', step: '1' });
  return price !== null && isScreeningPrice(price) ? price : null;
}

export function annualPriceComparison(price: number) {
  if (!isScreeningPrice(price)) throw new RangeError('Choose a listed monthly screening price.');
  const total = twelveScreeningPayments(price);
  const lower = screeningBillingPlans.filter(plan => plan.annual < total).length;
  return { total, lower };
}

// Compare the two billing periods within each listed offer. A storefront can
// quote several prices without saying which one will apply at checkout.
export const screeningBillingPlans = [
  { name: 'Penny Pro · Apple purchases', monthly: pennyPro.purchases.monthly, annual: pennyPro.purchases.yearly, source: pennyPro.apple },
  { name: 'Penny Pro · website', monthly: pennyPro.advertised.monthly, annual: pennyPro.advertised.yearly, source: pennyPro.website },
  { name: halalSh.name, monthly: halalSh.monthly, annual: halalSh.annual, source: halalSh.plans },
  { name: 'Zoya Pro · website', monthly: zoyaPro.standardMonthly, annual: zoyaPro.standardAnnual, source: zoyaPro.standardSource },
  { name: 'Musaffa Premium · brochure', monthly: musaffaPremium.monthly, annual: musaffaPremium.prepaidAnnual, source: musaffaPremium.feeSource },
] as const;
