export const screeningExampleViews = ['report', 'alert'] as const;
export type ScreeningExampleView = typeof screeningExampleViews[number];
export const screeningExamplePlan = 'Proposed $5 monthly plan';

export const screeningExampleOptions = {
  report: { label: 'Screening explanation', filename: 'flow-sample-screening-report.txt', downloadLabel: 'Download sample report' },
  alert: { label: 'Change alert', filename: 'flow-sample-change-alert.txt', downloadLabel: 'Download sample alert' },
} as const;

export function screeningExampleDownloadPath(view: ScreeningExampleView) {
  return '/nyc/investing/examples/' + screeningExampleOptions[view].filename;
}

export const screeningExampleSources = [
  {
    title: 'SEC guide to financial statements',
    url: 'https://www.sec.gov/about/reports-publications/beginners-guide-financial-statements',
    detail: 'Explains what a balance sheet records at the end of a reporting period.',
  },
  {
    title: 'Investor.gov glossary on market capitalization',
    url: 'https://www.investor.gov/introduction-investing/investing-basics/glossary/market-capitalization',
    detail: 'Explains how investors measure the stock market value of a company.',
  },
  {
    title: 'MSCI overview of Islamic equity indexes',
    url: 'https://www.msci.com/indexes/group/islamic-indexes',
    detail: 'Describes how indexes can use different financial ratios alongside business activity screens.',
  },
] as const;

const earlier = { date: 'March 31, 2026', debt: 18, assets: 120 };
const latest = { date: 'June 30, 2026', debt: 24, assets: 120, marketValue: 160 };

const earlierDebtShare = 100 * earlier.debt / earlier.assets;
const latestDebtShare = 100 * latest.debt / latest.assets;
const marketValueDebtShare = 100 * latest.debt / latest.marketValue;
const debtShareChange = latestDebtShare - earlierDebtShare;

const sharedExample = {
  company: 'Example Company',
  status: 'Pending human review',
  scope: 'This example illustrates one financial measure. A full review also checks business activity and applies the other criteria in the chosen rulebook. A stock can pass a Shariah screen and still lose value.',
  sourceNote: 'These references explain the concepts. Flow created the company, dates, and figures for this example.',
  sources: screeningExampleSources,
} as const;

const views = {
  report: {
    heading: 'Example screening report',
    period: `Fictional reporting date · ${latest.date}`,
    summary: `The latest report uses the same $${latest.debt} million of debt in both calculations. The market value is a fictional snapshot for that date.`,
    measures: [
      {
        label: 'Debt as a share of total assets',
        value: `${latestDebtShare}%`,
        detail: `$${latest.debt} million ÷ $${latest.assets} million in total assets`,
      },
      {
        label: 'Debt as a share of market value',
        value: `${marketValueDebtShare}%`,
        detail: `$${latest.debt} million ÷ $${latest.marketValue} million in stock market value`,
      },
    ],
    delivery: null,
  },
  alert: {
    heading: 'Example change alert',
    period: `Fictional reporting dates · ${earlier.date} to ${latest.date}`,
    summary: `Debt rose from $${earlier.debt} million to $${latest.debt} million. Total assets were $${latest.assets} million at both reporting dates.`,
    measures: [
      {
        label: 'Debt as a share of total assets',
        value: `${earlierDebtShare}% → ${latestDebtShare}%`,
        detail: `$${earlier.debt} million ÷ $${earlier.assets} million, then $${latest.debt} million ÷ $${latest.assets} million`,
      },
      {
        label: 'Change since earlier report',
        value: `+${debtShareChange} percentage points`,
        detail: `${latestDebtShare}% minus ${earlierDebtShare}%`,
      },
    ],
    delivery: 'This alert is a preview. Notification delivery is disabled.',
  },
} as const;

export function getScreeningExample(view: ScreeningExampleView) {
  return { ...sharedExample, ...views[view] };
}

export function formatScreeningExample(view: ScreeningExampleView) {
  const example = getScreeningExample(view);
  return [
    example.heading,
    `${example.company} · ${screeningExamplePlan}`,
    example.status,
    '',
    example.period,
    '',
    example.summary,
    ...example.measures.map(({ label, value, detail }) => `${label} · ${value} · ${detail}`),
    ...(example.delivery ? [example.delivery] : []),
    '',
    example.scope,
    '',
    example.sourceNote,
    ...example.sources.map(({ title, detail, url }) => `${title} · ${detail}\n${url}`),
    '',
  ].join('\n');
}
