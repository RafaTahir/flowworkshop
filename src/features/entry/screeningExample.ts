export const screeningExampleViews = ['report', 'alert', 'rule-change'] as const;
export type ScreeningExampleView = typeof screeningExampleViews[number];
export const screeningExamplePlan = 'Proposed $5 monthly plan';
export const screeningRuleChangeLink = { title: 'See a screening rule change', url: '/nyc/investing#fi-example-rule-change' } as const;

export const screeningExampleOptions = {
  report: { label: 'Screening explanation', filename: 'flow-sample-screening-report.txt', downloadLabel: 'Download sample report' },
  alert: { label: 'Change alert', filename: 'flow-sample-change-alert.txt', downloadLabel: 'Download sample alert' },
  'rule-change': { label: 'Rule change', filename: 'flow-sample-rule-change.txt', downloadLabel: 'Download rule change example' },
} as const;

export function screeningExampleDownloadPath(view: ScreeningExampleView) {
  return '/nyc/investing/examples/' + screeningExampleOptions[view].filename;
}

export function screeningExamplePdfPath(view: ScreeningExampleView) {
  return screeningExampleDownloadPath(view).replace(/\.txt$/, '.pdf');
}

const backgroundSources = [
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

const spShariahMethodology = 'https://www.spglobal.com/spdji/en/documents/methodologies/methodology-sp-shariah-indices.pdf';
const ruleChangeSources = [
  {
    title: 'S&P DJI screening update announcement · August 20, 2026',
    url: 'https://www.spglobal.com/spdji/en/documents/indexnews/announcements/20260820-1484595/1484595_sp-shariah-indices-update-20260820.pdf#page=2',
    detail: 'Announces the rebalance before market open on September 21, 2026. In a July 2026 comparison of 21,299 stocks across the affected indexes, 11,661 met the previous criteria and 9,809 met the updated criteria after the leverage and cash changes.',
  },
  {
    title: 'S&P Shariah Indices Methodology · Accounting screens',
    url: spShariahMethodology + '#page=8',
    detail: 'The November 2026 rulebook explains the leverage and cash calculations and the two-percentage-point buffer.',
  },
  {
    title: 'S&P Shariah Indices Methodology · Change history',
    url: spShariahMethodology + '#page=33',
    detail: 'The appendix records the change effective after market close on September 18, 2026 and compares the previous and updated tests.',
  },
] as const;

export const screeningExampleSources = [...backgroundSources, ...ruleChangeSources] as const;

const earlier = { date: 'March 31, 2026', debt: 18, assets: 120 };
const latest = { date: 'June 30, 2026', debt: 24, assets: 120, marketValue: 160 };
const ruleChange = { debtBillions: 6.5, averageEquityBillions: 20, previousThreshold: 33, updatedThreshold: 30, bufferPoints: 2 };

const earlierDebtShare = 100 * earlier.debt / earlier.assets;
const latestDebtShare = 100 * latest.debt / latest.assets;
const marketValueDebtShare = 100 * latest.debt / latest.marketValue;
const debtShareChange = latestDebtShare - earlierDebtShare;
export const screeningDebtExample = {
  debtMillions: latest.debt, assetsMillions: latest.assets,
  earlierPercent: earlierDebtShare, latestPercent: latestDebtShare,
} as const;
const ruleChangeDebtShare = 100 * ruleChange.debtBillions / ruleChange.averageEquityBillions;
const ruleChangeBufferLimit = ruleChange.updatedThreshold + ruleChange.bufferPoints;

// Keep the screen and the printed examples on the same scale and source figures.
export const screeningCharts = {
  report: {
    title: 'Same debt, different comparison',
    unit: 'Debt as a percentage of each amount', scaleMax: 25,
    points: [
      { label: 'Total assets', value: latestDebtShare },
      { label: 'Stock market value', value: marketValueDebtShare },
    ],
    insight: { display: '$' + latest.debt + 'm', label: 'The same debt makes up a smaller share of the larger market value.' },
  },
  alert: {
    title: 'Debt rose while assets stayed level',
    unit: 'Debt as a percentage of total assets', scaleMax: 25,
    points: [
      { label: earlier.date, value: earlierDebtShare },
      { label: latest.date, value: latestDebtShare },
    ],
    insight: { display: '+' + debtShareChange, label: 'Percentage point increase in debt as a share of assets' },
  },
  'rule-change': {
    title: 'How the same company fares under each rule',
    unit: 'Debt as a percentage of 36-month average equity market value', scaleMax: 35,
    points: [
      { label: 'Example Company', value: ruleChangeDebtShare },
      { label: 'Previous threshold', value: ruleChange.previousThreshold },
      { label: 'Updated threshold', value: ruleChange.updatedThreshold },
      { label: 'Upper buffer limit', value: ruleChangeBufferLimit },
    ],
    insight: { display: ruleChangeDebtShare + '%', label: 'Above the upper buffer. The company fails this leverage test.' },
  },
} as const;

const sharedExample = {
  company: 'Example Company',
  status: 'Pending human review',
  scope: 'This example illustrates one financial measure. A full review also checks business activity and applies the other criteria in the chosen rulebook. A stock can pass a Shariah screen and still lose value.',
  sourceNote: 'These references explain the concepts. Flow created the company, dates, and figures for this example.',
  sources: backgroundSources,
} as const;

export const volunteerComparison = {
  title: 'Two explanations of one result',
  intro: 'Example Company, its figures and its previous screening result are fictional.',
  prompt: 'Which explanation would you use first, if either? What led you to that choice?',
  outcome: 'Example Company fails this debt check.',
  plain: 'Its debt is too high compared with its average stock market value, even with the allowance for a company that passed the last review.',
  calculation: '$' + ruleChange.debtBillions + ' billion in debt divided by $' + ruleChange.averageEquityBillions + ' billion in 36-month average equity market value is ' + ruleChangeDebtShare + '%. The rule requires less than ' + ruleChange.updatedThreshold + '%. The result also exceeds the ' + ruleChangeBufferLimit + '% upper limit for a company that passed the last review.',
  review: sharedExample.status,
  scope: 'This is one part of the S&P Shariah screening process. Business activity and cash still need separate checks.',
  sources: ruleChangeSources.slice(1),
} as const;

export function comparisonCards(calculationFirst = false) {
  const { plain, calculation } = volunteerComparison;
  return calculationFirst ? [calculation, plain] : [plain, calculation];
}

export function comparisonCardFile(calculationFirst = false) {
  const filename = 'flow-screening-explanations-' + (calculationFirst ? 'calculation' : 'summary') + '-first.pdf';
  return { title: 'Download both versions (PDF)', url: '/nyc/investing/examples/' + filename, download: filename };
}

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
  'rule-change': {
    heading: 'When the screening rule changes',
    period: 'Published rule change · Effective after market close September 18, 2026',
    summary: 'S&P Dow Jones Indices changed its leverage rule. Both comparisons use the same fictional inputs. Assume Example Company was compliant at the prior review and is subject to the accounting screens.',
    measures: [
      {
        label: 'Debt as a share of average market value of equity',
        value: `${ruleChangeDebtShare}%`,
        detail: `$${ruleChange.debtBillions} billion ÷ $${ruleChange.averageEquityBillions} billion in 36-month average market value of equity`,
      },
      {
        label: 'Previous leverage threshold',
        value: `Below ${ruleChange.previousThreshold}%`,
        detail: 'The fictional ratio clears the previous leverage test.',
      },
      {
        label: 'Updated leverage threshold',
        value: `Below ${ruleChange.updatedThreshold}%`,
        detail: `The fictional ratio fails the updated leverage test because it exceeds the ${ruleChangeBufferLimit}% upper buffer for a previously compliant stock.`,
      },
    ],
    scope: 'This example covers one leverage test. A full review checks business activity and the separate cash ratio. Index membership also depends on index eligibility and the provider’s decisions.',
    sourceNote: 'The rule and its effective date are published by S&P Dow Jones Indices. The company, prior review result, and financial inputs are fictional.',
    sources: ruleChangeSources,
    delivery: null,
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
