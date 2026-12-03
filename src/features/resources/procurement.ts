export const procurementReport = {
  source: {
    title: 'FY 2026 Citywide Indicators Report',
    publisher: 'NYC Mayor’s Office of Contract Services',
    url: 'https://www.nyc.gov/site/mocs/resources/citywide-indicator-reports.page',
    scope: 'NYC mayoral agencies',
    period: 'July 1, 2025–June 30, 2026',
    question: 'How much procurement value did mayoral agencies award by category?',
    limit: 'The amounts describe awarded procurement value. Use the agency breakdown and the city’s procurement categories to narrow your search.',
  },
  total: '$35.9B',
  volume: 'More than 209,000 procurement transactions',
  note: 'Values and shares are rounded as published. Categories follow the city’s procurement classifications.',
  categories: [
    { name: 'Human Services', value: '$17.8B', share: '50%' },
    { name: 'Professional Services', value: '$6.8B', share: '19%' },
    { name: 'Construction', value: '$3.8B', share: '11%' },
    { name: 'Goods', value: '$3.6B', share: '10%' },
    { name: 'Standardized Services', value: '$2.3B', share: '6%' },
    { name: 'Architecture and Engineering', value: '$1.6B', share: '4%' },
  ],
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
  const { categories, note, source, total, volume } = procurementReport;
  return [
    'CITY BUYERS · FY 2026',
    source.scope + ' · ' + source.period,
    total + ' in awarded procurement value (USD) · ' + volume,
    ...categories.map(row => row.name + ' · ' + row.value + ' · ' + row.share + ' of awarded value'),
    note,
    source.url,
    '',
    ...buyerTools.flatMap(tool => [tool.heading, tool.instructions, tool.source.url, '']),
    awardExample.source.period,
    awardExample.reading,
    awardExample.source.url,
    repeatPurchaseCheck,
  ];
}
