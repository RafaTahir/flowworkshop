import type { MetricSeries } from './types.ts';
import { pennyPro } from '../../nyc/pennyPro.ts';
import { halalSh } from '../../nyc/halalSh.ts';
import { musaffaPremium, zoyaPro } from '../../nyc/screeningPlans.ts';

export const screeningTestPrice = 5;
export const twelveScreeningPayments = (price: number) => Math.round(price * 1200) / 100;
export const screeningPriceGap = (price: number) => Math.round((price - screeningTestPrice) * 1200) / 100;

export const screeningBenchmark = {
  title: 'U.S. prices for Shariah stock research',
  scope: 'Published subscription prices in USD · Four providers',
  unit: 'US$ per month',
  period: 'Published month-to-month rates checked December 2026',
  note: 'Penny Pro appears twice because its published prices differ. Apple also lists multiple Zoya Pro and Musaffa Premium offers. Verify the price at checkout. With free alerts for three stocks on halal.sh, what would justify $5 a month?',
  points: [
    { label: 'Penny · US App Store list', value: pennyPro.purchases.monthly },
    { label: 'Penny · website', value: pennyPro.advertised.monthly },
    { label: halalSh.name, value: halalSh.monthly },
    { label: 'Zoya Pro · App Store', value: zoyaPro.storeMonthly[0] },
    { label: 'Zoya Pro · Store and site', value: zoyaPro.standardMonthly },
    { label: 'Musaffa · App Store low', value: musaffaPremium.storeMonthly[0] },
    { label: 'Musaffa · App Store high', value: musaffaPremium.storeMonthly[1] },
    { label: 'Musaffa · U.S. brochure', value: musaffaPremium.monthly },
  ],
  sources: [
    pennyPro.apple, pennyPro.website, halalSh.home, halalSh.plans,
    zoyaPro.storeSource, zoyaPro.standardSource, musaffaPremium.storeSource, musaffaPremium.feeSource,
  ],
} satisfies MetricSeries;
