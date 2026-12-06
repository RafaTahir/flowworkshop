import { schoolFoodExample, schoolMealRequests } from '../nyc/schoolFoodPurchase.ts';
import { summerHalalMeals } from '../nyc/summerHalalMeals.ts';

export const buyerBriefPath = '/nyc/city-buyers';
export const buyerBriefFilename = 'flow-nyc-city-buyers.txt';
export const buyerBriefDownloadPath = buyerBriefPath + '/' + buyerBriefFilename;

const appendixC = {
  title: 'MOCS Appendix C · Procurement by industry (Excel)',
  url: 'https://www.nyc.gov/assets/mocs/downloads/Resources/citywide-indicator-reports/2026/AppendixC_2026.xlsx',
};
const appendixA = {
  title: 'MOCS Appendix A · Procurement by method (Excel)',
  url: 'https://www.nyc.gov/assets/mocs/downloads/Resources/citywide-indicator-reports/2026/AppendixA_2026.xlsx',
};
const procurementGlossary = {
  title: 'MOCS procurement glossary',
  url: 'https://www.nyc.gov/site/mocs/about/glossary.page',
};
const totalCount = 209_352;
const goods = { name: 'Goods', value: '$3.6B', share: '10%', count: 119_174 };

export const procurementReport = {
  source: {
    title: 'FY 2026 Citywide Indicators Report',
    publisher: 'NYC Mayor’s Office of Contract Services',
    url: 'https://www.nyc.gov/site/mocs/resources/citywide-indicator-reports.page#ProcurementbyIndustry',
    scope: 'NYC mayoral agencies',
    period: 'July 1, 2025–June 30, 2026',
    question: 'How many procurement transactions did mayoral agencies report by category, and what was their contract value?',
    limit: 'Counts include procurement transactions such as renewals and amendments. The amounts are contract values. Use Checkbook NYC to verify payments against a specific contract.',
  },
  total: '$35.9B',
  totalCount,
  totalContractValue: 35_885_679_948.48,
  volume: totalCount.toLocaleString('en-US') + ' procurement transactions',
  note: 'Category values and shares are rounded as published. MOCS groups purchases by City procurement classifications. Use the glossary to match a specific product or service.',
  references: [appendixC, appendixA, procurementGlossary],
  categories: [
    { name: 'Human Services', value: '$17.8B', share: '50%', count: 5516 },
    { name: 'Professional Services', value: '$6.8B', share: '19%', count: 22606 },
    { name: 'Construction', value: '$3.8B', share: '11%', count: 19397 },
    goods,
    { name: 'Standardized Services', value: '$2.3B', share: '6%', count: 42094 },
    { name: 'Architecture and Engineering', value: '$1.6B', share: '4%', count: 565 },
  ],
};

export const goodsBuyerExample = {
  title: 'Compare two City buyers for one product',
  reading: 'In FY 2026, NYC Public Schools recorded 109,174 Goods transactions and $945.0 million in contract value. The Department of Citywide Administrative Services (DCAS) recorded 465 Goods transactions and $1.386 billion in contract value.',
  action: 'Choose one product. Compare specifications and delivery terms in the school bids and DCAS listings, then check payments on comparable contracts in Checkbook NYC.',
  sources: [
    appendixC,
    {
      title: 'NYC Public Schools · Requests for bids',
      url: 'https://infohub.nyced.org/in-our-schools/working-with-the-doe/contracts-and-purchasing/open-doe-solicitations/request-for-bids',
    },
    {
      title: 'DCAS · What we buy citywide',
      url: 'https://www.nyc.gov/site/dcas/business/what-we-buy-citywide.page',
    },
  ],
};

export const cityBuyerFinding = {
  title: 'City agencies as buyers',
  reading: `In FY 2026, goods accounted for ${goods.count.toLocaleString('en-US')} of ${procurementReport.volume} by NYC mayoral agencies and ${goods.value} in contract value.`,
  period: 'FY 2026 · ' + procurementReport.source.period,
  gap: procurementReport.source.limit,
  action: goodsBuyerExample.action,
  source: appendixC.title,
  url: appendixC.url,
};

export const buyerTools = [
  {
    heading: 'Find solicitations',
    instructions: 'Search by commodity, keyword or agency. Filter for Released and check the solicitation’s deadline, eligibility and subcontracting options. Viewing is public. Submitting requires a PASSPort account.',
    source: {
      title: 'PASSPort Procurement Navigator',
      publisher: 'NYC Mayor’s Office of Contract Services',
      url: 'https://passport.cityofnewyork.us/page.aspx/en/rfp/request_browse_public',
      scope: 'Published NYC solicitations in PASSPort',
      period: 'Live publisher listings',
      question: 'Which agencies have published solicitations that match my offer?',
      limit: 'Confirm the listing status, deadline and eligibility in PASSPort before preparing a response.',
    },
  },
  {
    heading: 'Trace contract payments',
    instructions: 'Use Contracts to find the agency and contract identifier. In Spending, compare recorded payments for that contract across fiscal years. For a master agreement, look for its delivery orders and review the detail available.',
    source: {
      title: 'Checkbook NYC',
      publisher: 'NYC Comptroller',
      url: 'https://www.checkbooknyc.com/',
      scope: 'City contracts and spending records',
      period: 'Multiple fiscal years',
      question: 'How much did the agency pay on comparable contracts?',
      limit: 'Master agreement values can be estimates. Delivery-order records can omit quantities and product detail.',
    },
  },
];

export const awardExample = {
  source: {
    title: 'DHS Central Warehouse janitorial services renewal',
    publisher: 'The City Record Online',
    url: 'https://a856-cityrecord.nyc.gov/RequestDetail/20260625008',
    scope: 'Department of Homeless Services · Brooklyn warehouse',
    period: 'Published July 1, 2026',
    question: 'What does a renewal look like in the City Record?',
    limit: 'This notice describes one two-year renewal. Check earlier awards and recorded payments to assess repeat purchasing.',
  },
  reading: 'The City Record lists a $715,309 janitorial renewal for the Brooklyn warehouse from July 1, 2026–June 30, 2028 (PIN 07124M0001001R001).',
};

export const repeatPurchaseCheck = 'Before treating an award as recurring demand, check its contract term and renewal options. Look for comparable awards and recorded payments across several fiscal years.';

export function procurementNotes() {
  const { categories, note, references, source, totalContractValue, volume } = procurementReport;
  const exactValue = totalContractValue.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  return [
    'CITY BUYERS · FY 2026',
    source.scope + ' · ' + source.period,
    volume + ' · ' + exactValue + ' total contract value (USD)',
    ...categories.map(row =>
      row.name + ' · ' + row.value + ' · ' + row.share + ' of contract value · ' + row.count.toLocaleString('en-US') + ' procurement transactions'),
    note,
    source.limit,
    source.url,
    ...references.flatMap(reference => [reference.title, reference.url]),
    '',
    goodsBuyerExample.title,
    goodsBuyerExample.reading,
    goodsBuyerExample.action,
    ...goodsBuyerExample.sources.flatMap(reference => [reference.title, reference.url]),
    '',
    schoolFoodExample.title,
    schoolFoodExample.period,
    schoolFoodExample.reading,
    schoolFoodExample.action,
    schoolFoodExample.source.title,
    schoolFoodExample.source.url,
    '',
    summerHalalMeals.title,
    summerHalalMeals.period,
    `${summerHalalMeals.total} listed summer halal meal locations citywide.`,
    summerHalalMeals.supplierCheck,
    summerHalalMeals.limit,
    ...summerHalalMeals.sources.flatMap(reference => [reference.title, reference.url]),
    '',
    schoolMealRequests.title,
    schoolMealRequests.reading,
    schoolMealRequests.action,
    ...[schoolMealRequests.report, schoolMealRequests.source].flatMap(reference => [reference.title, reference.url]),
    '',
    ...buyerTools.flatMap(tool => [tool.heading, tool.instructions, tool.source.url, '']),
    awardExample.source.period,
    awardExample.reading,
    awardExample.source.url,
    repeatPurchaseCheck,
  ];
}
