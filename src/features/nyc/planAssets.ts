const report = 'https://www.nyc.gov/assets/olr/downloads/pdf/deferred/2025-annual-report.pdf';

export const fundCheckFile = {
  title: 'Fund check (PDF)',
  url: '/nyc/investing/fund-check.pdf',
  download: 'flow-nyc-fund-check.pdf',
};

export const planAssetSources = [
  { title: 'NYC Deferred Compensation Plan · 2025 financial statements, p. 32', url: report + '#page=32' },
  { title: 'NYC Deferred Compensation Plan · Brokerage option, p. 27', url: report + '#page=27' },
];

// Both dollar columns are in thousands in the fiduciary net position statements.
export const planAssetRows = [
  { year: 2024, plan: '457', selfDirected: 90_779, investments: 26_637_286 },
  { year: 2024, plan: '401(k)', selfDirected: 21_509, investments: 6_091_842 },
  { year: 2025, plan: '457', selfDirected: 117_085, investments: 29_323_125 },
  { year: 2025, plan: '401(k)', selfDirected: 27_866, investments: 6_957_190 },
] as const;

export const planAssetInfo = {
  title: 'Self-directed brokerage in NYC employee plans',
  period: 'December 31, 2024 and 2025',
  scope: 'NYC and related agencies offer a brokerage option for mutual funds and ETFs in two retirement plans.',
  limit: 'Balances reflect market movements as well as deposits and withdrawals. They cannot tell us how many investors live in NYC, follow Shariah screens or would pay for an app.',
  test: 'Show volunteers a sample fund. Can they find which holdings met the screening criteria and when the provider last checked them?',
};

export const planAssetTotals = [2024, 2025].map(year => {
  const items = planAssetRows.filter(row => row.year === year);
  const selfDirected = items.reduce((sum, row) => sum + row.selfDirected, 0);
  const investments = items.reduce((sum, row) => sum + row.investments, 0);
  return { year, selfDirected, investments, share: selfDirected / investments };
});

export const assetComparison = planAssetTotals.map(row => ({
  year: row.year,
  balance: '$' + (row.selfDirected / 1000).toFixed(1) + 'm',
  share: (row.share * 100).toFixed(2) + '%',
  percent: 100 * row.selfDirected / Math.max(...planAssetTotals.map(point => point.selfDirected)),
}));
export const assetReading = {
  summary: 'At the end of 2025, ' + assetComparison[1].share + ' of investments in these two retirement plans were in self-directed brokerage accounts.',
  caption: '457 and 401(k) plans combined · December 31 · USD millions',
  note: 'The share uses the full investment balance of both plans each year.',
  example: 'Use these two funds for a separate exercise. The NYC plan figures above do not tell us whether either plan held these funds.',
  question: 'Which fund held a larger share of its assets in these three stocks combined?',
  check: 'A list of holdings alone cannot establish Shariah compliance. Ask which screening rules the provider used and when it last reviewed the holdings.',
};
