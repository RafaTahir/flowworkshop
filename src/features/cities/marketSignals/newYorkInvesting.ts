import type { MetricSeries } from './types.ts';
import { pennyPro } from '../../nyc/pennyPro.ts';

export const screeningBenchmark = {
  title: 'U.S. prices for Shariah stock research',
  scope: 'U.S. research subscriptions · Three providers',
  unit: 'US$ per month',
  period: 'Published month-to-month rates checked December 2026',
  note: 'Penny Pro appears twice because its published prices differ. Check the offer at checkout. New Yorkers’ willingness to pay still needs testing.',
  points: [
    { label: 'Penny · US App Store list', value: pennyPro.purchases.monthly },
    { label: 'Penny · website', value: pennyPro.advertised.monthly },
    { label: 'Zoya Pro', value: 14.99 }, { label: 'Musaffa Premium', value: 20 },
  ],
  sources: [
    pennyPro.apple, pennyPro.website,
    { title: 'Zoya · U.S. Pro subscription pricing', url: 'https://help.zoya.finance/en/articles/8307704-how-much-does-zoya-pro-cost' },
    { title: 'Musaffa · U.S. brochure, Item 5C', url: 'https://musaffa.com/assets/Form-ADV-Part-2A.pdf#page=13' },
  ],
} satisfies MetricSeries;
