import type { CityHubContent, CityHubSource } from './cityHubTypes.ts';

const council = 'City of Sydney';
const abs = 'Australian Bureau of Statistics';
const floorSpace = 'https://www.cityofsydney.nsw.gov.au/-/media/corporate/files/publications/research-and-reports/floor-space-and-employment-survey-2022/floor-space-and-employment-survey.pdf';
const source = (publisher: string, title: string, url: string): CityHubSource => ({ publisher, title, url });

const sites = source(council, '2022 Floor Space and Employment Survey, Table 3', floorSpace + '#page=9');
const councilReport = source(council, 'Floor Space and Employment Survey', 'https://www.cityofsydney.nsw.gov.au/research-reports/floor-space-employment-survey-2022');
const supplier = source('NSW Government', 'Manage a buy NSW supplier account', 'https://buy.nsw.gov.au/help/supplier');
const wage = source('Fair Work Ombudsman', 'Award and agreement free wages and conditions', 'https://www.fairwork.gov.au/employment-conditions/awards/award-and-agreement-free-wages-and-conditions');

const industries = [
  'Agriculture, Forestry and Fishing', 'Mining', 'Manufacturing', 'Electricity, Gas, Water and Waste Services',
  'Construction', 'Wholesale Trade', 'Retail Trade', 'Accommodation and Food Services', 'Transport, Postal and Warehousing',
  'Information Media and Telecommunications', 'Financial and Insurance Services', 'Rental, Hiring and Real Estate Services',
  'Professional, Scientific and Technical Services', 'Administrative and Support Services', 'Public Administration and Safety',
  'Education and Training', 'Health Care and Social Assistance', 'Arts and Recreation Services', 'Other Services',
];

const wageFloor = {
  title: 'Check the applicable award before estimating payroll',
  reading: 'The national minimum was A$26.44/hour from July 1, 2026 for award- and agreement-free employees aged 21 and over.',
  scope: 'Australia · AUD per hour · general award-free floor',
  period: 'From July 1, 2026',
  limit: 'Identify the applicable award, classification, employment type and shift. The published general floor is insufficient for pricing a roster.',
  sources: [wage],
};

export const sydneyCityHub: CityHubContent = {
  id: 'sydney',
  name: 'Sydney',
  heading: 'Sydney market-entry guide',
  description: 'Compare an inner-city business services offer, retail space and a food-service pilot. Use the city evidence to decide where to test first.',
  boundary: 'Greater Sydney is the metropolitan context. The City of Sydney local government area covers the CBD and nearby inner-city precincts. Use the council governing the exact address for approvals.',
  overview: [
    {
      title: 'Greater Sydney’s population',
      reading: 'The ABS estimated 5,638,830 residents in Greater Sydney at June 2025, up 75,230 residents over the year.',
      scope: 'Greater Sydney capital city statistical area · estimated residents',
      period: 'June 30, 2025',
      limit: 'Use the metro estimate for scale and local catchment evidence for a particular offer.',
      sources: [source(abs, 'Regional population, 2024–25 financial year', 'https://www.abs.gov.au/statistics/people/population/regional-population/2024-25')],
    },
    {
      title: 'The inner city as a workday market',
      reading: 'The City’s 2022 business census recorded 519,839 jobs across local business premises, including part-time jobs.',
      scope: 'City of Sydney local government area · jobs at surveyed premises',
      period: '2022 Floor Space and Employment Survey',
      limit: 'The count captures jobs at workplaces. Locate your customer trip, working pattern or block before projecting weekly sales.',
      sources: [councilReport],
    },
  ],
  industries: {
    heading: 'Sydney industry directory',
    classification: 'ANZSIC 2006, Revision 2.0 · 19 national divisions',
    scope: 'Use these divisions to find Australian statistics. The City of Sydney survey groups activities differently, so follow its own sector names and tables for inner-city counts.',
    categories: industries.map((name, i) => ({ code: String.fromCharCode(65 + i), name })),
    source: source(abs, 'Australian and New Zealand Standard Industrial Classification', 'https://www.abs.gov.au/statistics/classifications/australian-and-new-zealand-standard-industrial-classification-anzsic'),
    directory: { title: 'Find City of Sydney employment and premises data', url: councilReport.url },
  },
  priorities: [
    {
      id: 'digital-services', title: 'Offer a fixed-price review of one task',
      scope: 'Choose one buyer role at an inner-city firm or a New South Wales public agency. Compare three briefs before quoting for the review.',
      demand: {
        title: 'Look up actual public requests', reading: 'Buy NSW gives suppliers a way to respond to tender opportunities and manage a supplier profile. Compare recent briefs for similar work before bidding.',
        scope: 'New South Wales public procurement', period: 'Published guidance reviewed December 2026',
        limit: 'A listing documents requested work. Look up awards separately to establish who actually won and what was purchased.', sources: [supplier],
      },
      competition: {
        title: 'Professional and business services sites', reading: 'The City counted 3,565 establishments in its broad professional and business services category in 2022.',
        scope: 'City of Sydney local government area, establishments', period: '2022', limit: 'IT and professional activities have different customer groups. Compare actual vendors for the one service you intend to sell.', sources: [sites],
      },
      cost: {
        title: 'Australian business number application', reading: 'The Australian Business Register handles direct ABN applications free of charge.',
        scope: 'Australia · direct ABN application', period: 'Official guidance reviewed December 2026',
        limit: 'Business names, a company, accounting, insurance and staff can have separate costs.', sources: [source('Australian Business Register', 'Applying for an ABN', 'https://www.abr.gov.au/business-super-funds-charities/applying-abn')],
      },
      rules: {
        title: 'Check ABN eligibility and buyer conditions', reading: 'Confirm whether you are entitled to an ABN. Check the tender and scheme requirements for the work, including insurances, experience and any relevant clearances.',
        scope: 'Australian registration and NSW procurement', period: 'Official guidance reviewed December 2026',
        limit: 'A supplier profile alone does not establish eligibility for a particular contract.', sources: [supplier, source('Australian Business Register', 'ABN entitlement', 'https://www.abr.gov.au/business-super-funds-charities/applying-abn/abn-entitlement')],
      },
      test: 'Compare three briefs and suppliers serving the same buyer role. Offer a small fixed-price diagnostic to one qualified buyer and measure delivery time and repeat interest.',
    },
    {
      id: 'retail', title: 'Measure sales per 100 passers-by',
      scope: 'Try one product range at a specialty shop or pop-up in one central precinct. Compare foot traffic and paid orders.',
      demand: {
        title: 'Estimate site traffic', reading: 'City walking surveys observe each selected location for ten minutes per hour and multiply the count by six to estimate hourly pedestrian flow.',
        scope: 'Selected City of Sydney walking-count locations', period: 'Publisher methodology reviewed December 2026',
        limit: 'Traffic varies with route, day and hour. Count people entering the specific venue and estimate conversion separately.',
        sources: [source(council, 'Walking counts and method', 'https://www.cityofsydney.nsw.gov.au/public-health-safety-programs/walking-counts')],
      },
      competition: {
        title: 'Retail and personal services locations', reading: 'The City’s detailed table reports 3,231 sites in its combined retail and personal services category.',
        scope: 'City of Sydney local government area, establishments', period: '2022', limit: 'This category also contains personal services. Visit stores aimed at the same customer for comparable prices and opening hours.', sources: [sites],
      },
      cost: wageFloor,
      rules: {
        title: 'Check approval before signing a lease', reading: 'Use the City’s development guide to check the extent of any consent already issued, proposed changes and whether you need a new approval.',
        scope: 'City of Sydney address and activity', period: 'Official guidance reviewed December 2026',
        limit: 'Your address, use and fit-out govern the route. A catchment outside the City has another council.',
        sources: [source(council, 'How to prepare your development application', 'https://www.cityofsydney.nsw.gov.au/development-applications/how-to-prepare-your-development-application')],
      },
      test: 'Check pedestrian activity at two comparable times. Test one product assortment at an approved venue and count paid conversions, returns and contribution per order.',
    },
    {
      id: 'food-service', title: 'Check the margin on one meal service',
      scope: 'Choose a lunch, takeaway or evening offer in one inner-city trading area. Include staff time and wasted food in the cost.',
      demand: {
        title: 'Compare spending and local trade times', reading: 'The ABS publishes state-level spending and a hotels, cafes and restaurants category. Survey nearby queues and paid orders yourself before deciding on the local menu or trading hours.',
        scope: 'Australian and state-level household spending figures', period: 'September 2026 release',
        limit: 'The aggregate spending categories can include accommodation. Match your customer and daypart locally.',
        sources: [source(abs, 'Monthly Household Spending Indicator, September 2026', 'https://www.abs.gov.au/statistics/economy/finance/monthly-household-spending-indicator/sep-2026')],
      },
      competition: {
        title: 'Food and drink locations', reading: 'The City’s detailed table reports 3,526 business sites in its food and drink category.',
        scope: 'City of Sydney local government area, establishments', period: '2022', limit: 'Compare competitors selling the same menu and daypart within walking distance.', sources: [sites],
      },
      cost: wageFloor,
      rules: {
        title: 'Confirm premises approval and register the food business', reading: 'The City asks food businesses to check the premises permissions and register. Registered premises are subject to inspections and applicable charges.',
        scope: 'City of Sydney food business approvals and registration', period: 'Official guidance reviewed December 2026',
        limit: 'Check the exact format and fee schedule for open preparation, mobile or temporary trading.',
        sources: [source(council, 'Get approval for a food business', 'https://www.cityofsydney.nsw.gov.au/business-permits-approvals-tenders/get-approval-for-food-business'),
          source(council, '2026–27 fees and charges', 'https://www.cityofsydney.nsw.gov.au/policies/revenue-policy-fees-charges')],
      },
      test: 'At an approved venue, sell one meal format in a single service window. Track paid orders, labour, waste and repeat purchase before committing to a kitchen.',
    },
  ],
  phases: [
    { day: 30, title: 'Pick the buyer and catchment', action: 'Define one catchment or public-sector workflow and compare three alternatives and recent receipts or tender requirements.', outcome: 'One buyer with a tested price range and channel.' },
    { day: 60, title: 'Price and run one small test', action: 'Confirm the activity and authority, obtain current cost quotes, and set a contribution threshold before the pilot.', outcome: 'A compliant route to test, actual paid orders and itemised costs.' },
    { day: 90, title: 'Decide whether repeat demand covers the costs', action: 'Compare repeat sales, delivery hours and customer acquisition costs against the threshold before a long lease or hiring.', outcome: 'A recorded expand, revise or stop decision.' },
  ],
  links: [{ title: 'Open the original Sydney city guide', url: '/#/city/sydney/market-context' }],
};
