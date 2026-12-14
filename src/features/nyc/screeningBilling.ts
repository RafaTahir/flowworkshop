import { halalSh } from './halalSh.ts';
import { pennyPro } from './pennyPro.ts';
import { musaffaPremium, zoyaPro } from './screeningPlans.ts';

// Compare the two billing periods within each listed offer. A storefront can
// quote several prices without saying which one will apply at checkout.
export const screeningBillingPlans = [
  { name: 'Penny Pro · Apple purchases', monthly: pennyPro.purchases.monthly, annual: pennyPro.purchases.yearly, source: pennyPro.apple },
  { name: 'Penny Pro · website', monthly: pennyPro.advertised.monthly, annual: pennyPro.advertised.yearly, source: pennyPro.website },
  { name: halalSh.name, monthly: halalSh.monthly, annual: halalSh.annual, source: halalSh.plans },
  { name: 'Zoya Pro · website', monthly: zoyaPro.standardMonthly, annual: zoyaPro.standardAnnual, source: zoyaPro.standardSource },
  { name: 'Musaffa Premium · brochure', monthly: musaffaPremium.monthly, annual: musaffaPremium.prepaidAnnual, source: musaffaPremium.feeSource },
] as const;
