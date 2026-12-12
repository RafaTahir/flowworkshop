import type { MetricSeries } from './types.ts';

export const screeningBenchmark = {
  title: 'U.S. prices for Shariah stock research',
  scope: 'U.S. plans available to New Yorkers',
  unit: 'US$ per month',
  period: 'Published month-to-month rates checked December 2026',
  note: 'These are advertised prices for research subscriptions. Local willingness to pay still needs testing with prospective users.',
  points: [{ label: 'Zoya Pro', value: 14.99 }, { label: 'Musaffa Premium', value: 20 }],
  sources: [
    { title: 'Zoya · U.S. Pro subscription pricing', url: 'https://help.zoya.finance/en/articles/8307704-how-much-does-zoya-pro-cost' },
    { title: 'Musaffa · U.S. brochure, Item 5C', url: 'https://musaffa.com/assets/Form-ADV-Part-2A.pdf#page=13' },
  ],
} satisfies MetricSeries;
