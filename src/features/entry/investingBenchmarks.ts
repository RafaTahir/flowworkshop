import type { MetricSeries } from '../cities/marketSignals/types.ts';

const forum = {
  scope: 'IFN Investor Americas Forum · Manhattan',
  period: 'June 17, 2025 and June 16, 2026',
  sources: [
    { title: 'IFN Investor Americas Forum · 2025', url: 'https://redmoneyevents.com/event/ifninvestoramericas2025/' },
    { title: 'IFN Investor Americas Forum · 2026', url: 'https://redmoneyevents.com/event/ifninvestoramericas2026/' },
  ],
};

export const investingBenchmarks = [
  {
    ...forum,
    name: 'Delegates',
    title: 'Registered delegates',
    unit: 'People',
    points: [{ label: '2025', value: 157 }, { label: '2026', value: 188 }],
    note: 'The professional forum changed venues. Registrations measure interest in the event. Attendance and demand for a retail app require separate evidence.',
  },
  {
    ...forum,
    name: 'Companies',
    title: 'Registered companies',
    unit: 'Companies',
    points: [{ label: '2025', value: 71 }, { label: '2026', value: 159 }],
    note: 'The organizer counts companies registered for each forum. Use the delegate lists to identify potential partners.',
  },
  {
    ...forum,
    name: 'Introductions',
    title: 'Pre-arranged introductions',
    unit: 'Introductions',
    points: [{ label: '2025', value: 62 }, { label: '2026', value: 43 }],
    note: 'The organizer reports introductions arranged in advance. Whether a meeting took place or led to a partnership is unknown.',
  },
  {
    name: 'Subscriptions',
    title: 'Musaffa subscription revenue',
    unit: 'USD',
    scope: 'Company-wide · Business and consumer subscriptions',
    period: 'Years ended December 31, 2024 and 2025',
    points: [{ label: '2024', value: 171295 }, { label: '2025', value: 280818 }],
    note: 'Musaffa combines individual and business subscriptions in its audited accounts. The filing gives no New York City breakdown. A local price test can measure interest in the proposed $5 plan.',
    sources: [{
      title: 'Musaffa · SEC Form C/A, revenue recognition, FS-14',
      url: 'https://www.sec.gov/Archives/edgar/data/1966710/000187285626000313/musaffaformca091826.pdf#page=77',
    }],
  },
] as const satisfies readonly (MetricSeries & { name: string })[];

export const forumBenchmarks = investingBenchmarks.slice(0, 3);
export const subscriptionRevenue = investingBenchmarks[3];

export function benchmarkText() {
  return [
    forum.scope, forum.period,
    ...forumBenchmarks.map(row => row.title + ' · ' + row.points.map(p => p.label + ' — ' + p.value).join(' · ')),
    ...forumBenchmarks.map(row => row.note),
    ...forum.sources.map(source => source.title + ' · ' + source.url),
    '', subscriptionRevenue.title, subscriptionRevenue.scope, subscriptionRevenue.period,
    ...subscriptionRevenue.points.map(point => point.label + ' · $' + point.value.toLocaleString('en-US')),
    subscriptionRevenue.note,
    ...subscriptionRevenue.sources.map(source => source.title + ' · ' + source.url),
  ];
}
