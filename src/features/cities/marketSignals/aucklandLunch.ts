import type { MetricSeries } from './types.ts';

// October workbook, 12:00–12:59 and 13:00–13:59. Recheck all 264 cells with scripts/verify-auckland-lunch.mjs.
const weekdays = 22;
const totals = [
  ['45 Queen Street', 87_276],
  ['210 Queen Street', 73_258],
  ['261 Queen Street', 56_830],
  ['30 Queen Street', 52_138],
  ['205 Queen Street', 30_619],
  ['297 Queen Street', 28_038],
] as const;

export const aucklandLunch = {
  title: 'Weekday lunch traffic on Queen Street',
  unit: 'average crossings per lunch period',
  period: 'October 2026',
  scope: 'Six counters in central Auckland, noon to 2 pm',
  note: 'Flow added both hours at each counter and averaged all 22 weekdays, including holidays. Coverage varies and one person can pass several counters. Measure purchases separately.',
  points: totals.map(([label, total]) => ({ label, value: Math.round(total / weekdays) })),
  sources: [
    { title: 'Heart of the City · Pedestrian counts and coverage', url: 'https://www.hotcity.co.nz/city-centre/results-and-statistics/pedestrian-counts' },
    { title: 'Heart of the City · Hourly data through October 2026 (Excel)', url: 'https://www.hotcity.co.nz/sites/20180201.prod.hotcity.co.nz/files/2026-11/All%20pedestrian%20data%20day%20by%20hour%202026%20-%20October.xlsx' },
    { title: 'Data licence · CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  ],
} satisfies MetricSeries;
