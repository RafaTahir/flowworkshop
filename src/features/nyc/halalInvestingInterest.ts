export const halalInvestingInterest = {
  title: 'What visitors to a halal finance site wanted to explore',
  publisher: 'HalalWallet',
  period: 'March 7–April 26, 2026',
  scope: 'New York State · 39 responses with a self-reported state',
  finding: 'Among 39 responses labeled New York in HalalWallet’s topic-selection table, 23% selected halal investing.',
  limit: 'Visitors chose to use a commercial comparison site. The table gives no borough breakdown, stock trades or paid subscriptions.',
  question: 'When you last looked for halal investing information, did you use a comparison site, a broker or another source?',
  dataset: {
    title: 'HalalWallet · The American Muslim Money Report – Data Tables (2026)',
    url: 'https://www.halalwallet.us/data/american-muslim-financial-behavior-2026',
  },
  table: {
    title: 'Published data · stateCategoryCrosstab, NY row (JSON)',
    url: 'https://www.halalwallet.us/api/data/american-muslim-financial-behavior-2026.json',
  },
  license: { title: 'Dataset license · CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
};

// HalalWallet, snapshot 2026-04-26_v1.2. The NY row reports rounded shares,
// while each investingWizardAnswers step reports its own count for the whole site.
export const topicShares = [
  { label: 'Vehicle financing', value: 31 },
  { label: 'Halal investing', value: 23 },
  { label: 'Home financing', value: 18 },
  { label: 'Bank accounts', value: 13 },
  { label: 'Financial health', value: 8 },
  { label: 'Business financing', value: 5 },
  { label: 'Estate planning', value: 3 },
  { label: 'Retirement', value: 0 },
] as const;

export const productPreferences = [
  {
    title: 'How much control did visitors want?',
    total: 46,
    points: [
      { label: 'Hands-off', value: 21 },
      { label: 'Some control', value: 17 },
      { label: 'Full control', value: 8 },
    ],
  },
  {
    title: 'Which screening approach did they choose?',
    total: 45,
    points: [
      { label: 'Strict AAOIFI', value: 24 },
      { label: 'Moderate', value: 10 },
      { label: 'Basic sector avoidance', value: 6 },
      { label: 'Need guidance', value: 5 },
    ],
  },
  {
    title: 'What was the investment goal?',
    total: 52,
    points: [
      { label: 'Passive income', value: 17 },
      { label: 'Long-term wealth', value: 13 },
      { label: 'Retirement', value: 13 },
      { label: 'Not sure', value: 6 },
      { label: 'Halal stocks specifically', value: 3 },
    ],
  },
  {
    title: 'Interest in picking individual stocks',
    total: 8,
    points: [{ label: 'Yes', value: 6 }, { label: 'No', value: 2 }],
  },
] as const;

export const preferenceSources = [
  halalInvestingInterest.dataset,
  { title: 'Published tables · NY topics and investing steps 1, 4, 5 and 8 (JSON)', url: halalInvestingInterest.table.url },
  halalInvestingInterest.license,
] as const;

const [, , goals, stocks] = productPreferences;
export const preferenceStudy = {
  title: 'Halal investing preferences',
  summary: '23% of 39 New York State responses selected investing. Explore goals, screening preferences and interest in picking stocks across the site.',
  topics: 'New York State · 39 responses',
  rounding: 'HalalWallet rounded each share separately. The eight shares total 101%.',
  scope: 'Sitewide · No New York breakdown',
  picking: `Halal stocks were the goal in ${goals.points[4].value} of ${goals.total} answers. On a separate question, ${stocks.points[0].value} of ${stocks.total} answers indicated interest in picking stocks.`,
  pickingLimit: 'Only eight answers were recorded at this step. The data cannot show whether the same visitors answered both questions.',
  ask: 'What was the last investment decision you made, and how did you choose?',
  caution: 'Visitors chose to use this site. Answers cannot be paired across questions. These figures do not measure NYC demand or willingness to pay.',
  method: 'AAOIFI is the Accounting and Auditing Organization for Islamic Financial Institutions. The options are HalalWallet’s own labels.',
  test: 'Show volunteers a plain-language stock result and a version with the screening rule and calculation. Ask which they would use first and why.',
  credit: 'Flow adapted labels and charts from HalalWallet’s 2026 report under CC BY 4.0.',
} as const;

export function preferenceReading() {
  return [
    preferenceStudy.title, halalInvestingInterest.period, preferenceStudy.topics,
    ...topicShares.map(row => row.label + ' · ' + row.value + '%'),
    preferenceStudy.rounding, '', preferenceStudy.scope,
    ...productPreferences.flatMap(group => [
      group.title, ...group.points.map(p => p.label + ' · ' + p.value + ' of ' + group.total),
    ]),
    preferenceStudy.pickingLimit, preferenceStudy.method, preferenceStudy.caution,
    'Test in New York City', preferenceStudy.ask, preferenceStudy.test,
    preferenceStudy.credit, ...preferenceSources.map(source => source.title + ' · ' + source.url),
  ];
}
