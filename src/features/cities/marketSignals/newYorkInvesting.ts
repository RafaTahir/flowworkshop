import type { MetricSeries } from './types.ts';
import { pennyPro } from '../../nyc/pennyPro.ts';
import { halalSh } from '../../nyc/halalSh.ts';

export const screeningBenchmark = {
  title: 'U.S. prices for Shariah stock research',
  scope: 'Published subscription prices in USD · Four providers',
  unit: 'US$ per month',
  period: 'Published month-to-month rates checked December 2026',
  note: 'Penny Pro appears twice because its published prices differ. After signup, halal.sh offers free alerts for three stocks. Ask what would justify $5 a month. Check NYC eligibility and the final price with each provider.',
  points: [
    { label: 'Penny · US App Store list', value: pennyPro.purchases.monthly },
    { label: 'Penny · website', value: pennyPro.advertised.monthly },
    { label: halalSh.name, value: halalSh.monthly },
    { label: 'Zoya Pro', value: 14.99 }, { label: 'Musaffa Premium', value: 20 },
  ],
  sources: [
    pennyPro.apple, pennyPro.website, halalSh.home, halalSh.plans,
    { title: 'Zoya · U.S. Pro subscription pricing', url: 'https://help.zoya.finance/en/articles/8307704-how-much-does-zoya-pro-cost' },
    { title: 'Musaffa · U.S. brochure, Item 5C', url: 'https://musaffa.com/assets/Form-ADV-Part-2A.pdf#page=13' },
  ],
} satisfies MetricSeries;
