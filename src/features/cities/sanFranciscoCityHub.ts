import { NYC_SECTOR_CODES, NYC_SECTOR_NAMES } from '../nyc/sectorNames.ts';
import type { CityHubContent, CityHubSource } from './cityHubTypes.ts';

const payroll: CityHubSource = {
  title: 'San Francisco County 2025 annual employer data', publisher: 'U.S. Bureau of Labor Statistics',
  url: 'https://data.bls.gov/cew/data/api/2025/a/area/06075.csv',
};
const square: CityHubSource = {
  title: 'U.S. retail point-of-sale features and pricing', publisher: 'Square',
  url: 'https://squareup.com/us/en/point-of-sale/retail/pricing',
};
const registration: CityHubSource = {
  title: 'San Francisco business registration', publisher: 'San Francisco Treasurer & Tax Collector',
  url: 'https://sftreasurer.org/business/register-business',
};
const planning: CityHubSource = {
  title: 'Find a location and check its permitted use', publisher: 'San Francisco Office of Small Business',
  url: 'https://www.sf.gov/resource--2022--find-location-your-business',
};
const sellerPermit: CityHubSource = {
  title: 'California seller’s permit application and fees', publisher: 'California Department of Tax and Fee Administration',
  url: 'https://cdtfa.ca.gov/formspubs/pub107/applying-for-a-sellers-permit.htm',
};
const payrollFootnote = 'Private payroll establishments are business locations in the covered unemployment-insurance system. The figures are annual averages.';

export const sanFranciscoCityHub: CityHubContent = {
  id: 'san-francisco',
  name: 'San Francisco',
  heading: 'San Francisco market-entry guide',
  description: 'Compare inventory services for shops, household goods for pickup, and quick-service lunches. Choose one San Francisco offer to test.',
  boundary: 'Local counts refer to the City and County of San Francisco, county FIPS 06075. Oakland, San Mateo and the rest of the Bay Area have their own figures and local requirements.',
  overview: [
    {
      title: 'City and county population',
      reading: 'The City reports a July 2025 U.S. Census Bureau estimate of 826,079 residents.',
      scope: 'City and County of San Francisco, people', period: 'July 1, 2025 population estimate',
      limit: 'Choose a particular service area or pickup site, then count customers who can actually reach it.',
      sources: [{
        title: 'June 2026 proposed budget book, demographic statistics, p. 31', publisher: 'City and County of San Francisco',
        url: 'https://media.api.sf.gov/documents/Mayors_June_1st_Proposed_FY27_and_FY28_Budget_Budget_Book.pdf#page=31',
      }, {
        title: 'San Francisco County QuickFacts', publisher: 'U.S. Census Bureau',
        url: 'https://www.census.gov/quickfacts/sanfranciscocountycalifornia',
      }],
    },
    {
      title: 'Private payroll locations by industry',
      reading: 'The county averaged 2,658 private retail trade establishments and 4,089 in accommodation and food services.',
      scope: 'San Francisco County, private establishment counts, NAICS 44–45 and 72', period: '2025 annual average',
      limit: payrollFootnote + ' Self-employed businesses without paid staff require a separate source.',
      sources: [payroll],
    },
  ],
  industries: {
    heading: 'United States industry directory', classification: 'U.S. NAICS 2022 · 20 top-level sectors',
    scope: 'These are national industry definitions. The county figures in this guide use the BLS private payroll cohort. See the named industry group where the figure refers to a finer category.',
    categories: NYC_SECTOR_CODES.map(code => ({ code, name: NYC_SECTOR_NAMES[code] })),
    source: {
      title: '2022 Economic Census NAICS sector definitions', publisher: 'U.S. Census Bureau',
      url: 'https://www.census.gov/programs-surveys/economic-census/year/2022/guidance/understanding-naics.html',
    },
    directory: { title: 'Open the U.S. NAICS code search', url: 'https://www.census.gov/naics/' },
  },
  priorities: [
    {
      id: 'digital-services',
      title: 'Inventory setup for independent shops',
      scope: 'Help an owner who sells in-store and online reconcile one product list and pickup stock.',
      demand: {
        title: 'Work from a defined list of possible buyers',
        reading: 'The county averaged 2,658 private retail establishments in 2025. Look for independent shops whose owners currently reconcile separate in-store and online stock lists.',
        scope: 'San Francisco County, NAICS 44–45 private retail establishments', period: '2025 annual average',
        limit: 'The count includes chains and unrelated retail formats. Confirm the owner, workflow and budget before counting a qualified prospect.',
        sources: [payroll],
      },
      competition: {
        title: 'Check the existing software and local service alternatives',
        reading: 'BLS reports 2,211 private custom computer programming establishments in the county. Square also offers inventory management and stock intake in its retail software.',
        scope: 'County private payroll locations, NAICS 541511, and one U.S. software offer', period: '2025 annual average; provider checked December 2026',
        limit: 'Custom programmers serve many industries. Compare the merchant’s current software, setup support and an independent implementer.',
        sources: [payroll, square],
      },
      cost: {
        title: 'Separate subscription and implementation costs',
        reading: 'Square lists Plus at US$49 per month per location. Price your product-data cleanup, setup time and follow-up support separately.',
        scope: 'U.S. provider list price per location in USD per month', period: 'Provider pricing checked December 2026',
        limit: 'Confirm the existing plan, the features that the store needs and any separate hardware or payment-processing charges.',
        sources: [square],
      },
      rules: {
        title: 'Register the business and minimize the data you need',
        reading: 'San Francisco generally requires business registration within 30 days of starting local business. Use synthetic stock and orders for the demo. Before live setup, agree on which data the shop can share and check the applicable California privacy rules.',
        scope: 'San Francisco business registration and California privacy obligations', period: 'Guidance checked December 2026',
        limit: 'Check where the service operates, the client’s applicable privacy obligations and which records the integration needs. Transfer permissions and payment credentials require separate review.',
        sources: [registration, { title: 'California Consumer Privacy Act guidance', publisher: 'California Department of Justice', url: 'https://oag.ca.gov/privacy/ccpa' }],
      },
      test: 'Run the same pickup, return and stock-correction cases in the current system and a sample catalogue. Measure setup minutes and discrepancies, then offer a fixed-scope paid setup to one shop.',
    },
    {
      id: 'retail',
      title: 'Household essentials pickup',
      scope: 'Test a small basket of nonfood household supplies from a permitted pickup point in South of Market.',
      demand: {
        title: 'Taxable activity in the test neighborhood',
        reading: 'The Controller’s dataset records about US$3.03 million in sales tax for the South of Market analysis neighborhood in Q2 2026.',
        scope: 'South of Market, San Francisco, reported sales tax in current USD', period: '2026 Q2, data as of November 23, 2026',
        limit: 'Sales tax collected is a tax measure across activities. Compare actual category prices, nearby stock and pickup demand before ordering inventory.',
        sources: [{ title: 'Sales Tax by Analysis Neighborhood', publisher: 'San Francisco Controller / DataSF', url: 'https://data.sf.gov/Economy-and-Community/Sales-Tax-by-Analysis-Neighborhood/w6qv-daq5/about_data' }],
      },
      competition: {
        title: 'Compare shoppers’ existing pickup options',
        reading: 'Target lists its San Francisco Central store at 789 Mission Street with Order Pickup. Compare the same items and handoff time with that store and nearby independents.',
        scope: 'A specific retailer in San Francisco’s South of Market area', period: 'Store listing checked December 2026',
        limit: 'Confirm current stock, price and pickup time for the same pack size. One retailer provides a comparison point for your own catchment.',
        sources: [{ title: 'Target San Francisco Central store and services', publisher: 'Target', url: 'https://www.target.com/sl/san-francisco-central-store/2766' }],
      },
      cost: {
        title: 'Check permit cost and the unit budget',
        reading: 'California charges no application fee for a seller’s permit. Check for a possible security deposit and obtain written inventory, pickup space and packaging quotes.',
        scope: 'California permit charge and the shop’s San Francisco costs', period: 'State guidance checked December 2026',
        limit: 'The permit charge is one item. Budget city fees, payment costs, returns, stock losses and wages for the actual arrangement.',
        sources: [sellerPermit, registration],
      },
      rules: {
        title: 'Confirm the exact pickup site',
        reading: 'California generally requires registration for sales of taxable goods even when trading temporarily. Confirm city registration and whether the address allows the proposed pickup and retail use.',
        scope: 'California seller’s permit and City and County of San Francisco zoning', period: 'Guidance checked December 2026',
        limit: 'Check how sales will be made and which operator holds the approvals before accepting payments.',
        sources: [{
          title: 'California seller’s permit guidance for retail and temporary sales', publisher: 'California Department of Tax and Fee Administration',
          url: 'https://cdtfa.ca.gov/formspubs/pub107/',
        }, registration, planning],
      },
      test: 'Price an identical five-item basket at three shops. Once the format is cleared, offer one pickup window and a limited number of baskets. Count paid orders, completed pickups, returns and contribution after stock and handoff costs.',
    },
    {
      id: 'food-service',
      title: 'Quick-service weekday lunch',
      scope: 'Test a short menu near a downtown worksite or convention corridor using a permitted kitchen.',
      demand: {
        title: 'Visitors spend in the city',
        reading: 'SF Travel estimates 23.7 million visitors and US$9.4 billion in visitor spending across San Francisco in 2025.',
        scope: 'San Francisco visitors and their estimated current USD spending', period: '2025 results released May 2026',
        limit: 'Spending spans lodging, retail and other activities. Check paid orders for one daypart and consider non-event days separately.',
        sources: [{
          title: '2025 San Francisco visitor impact results', publisher: 'San Francisco Travel Association',
          url: 'https://www.sftravel.com/media/press-release/san-francisco-travel-reports-visitor-spending-milestone-projects-continued',
        }],
      },
      competition: {
        title: 'Count the relevant restaurant format',
        reading: 'The county averaged 3,132 private restaurants and other eating places, including 928 limited-service restaurant establishments.',
        scope: 'San Francisco County, private establishment counts, NAICS 7225 and 722513', period: '2025 annual average',
        limit: 'These are countywide payroll locations. Compare nearby lunchtime menus, lines and delivered prices within the proposed walkable area.',
        sources: [payroll],
      },
      cost: {
        title: 'Set a wage and kitchen cost baseline',
        reading: 'The general city minimum wage is US$19.61 per hour effective July 1, 2026. Get quotes for kitchen time, ingredients and packaging.',
        scope: 'Covered employment in San Francisco, USD hourly minimum', period: 'Effective July 1, 2026',
        limit: 'Check the rules that apply to your workforce and separately budget payroll charges, actual shift costs, food waste and platform fees.',
        sources: [{
          title: 'City minimum wage rates effective July 1, 2026', publisher: 'San Francisco Office of Labor Standards Enforcement',
          url: 'https://media.api.sf.gov/documents/2026_Historical_San_Francisco_Minimum_Wage_Rates_M9ynRNo.pdf#page=1',
        }],
      },
      rules: {
        title: 'Verify the food permit and kitchen arrangement',
        reading: 'San Francisco’s opening guide routes food operations to the Department of Public Health for a health permit to operate. Check whether your kitchen build-out also needs plan review.',
        scope: 'San Francisco retail food operations and the proposed premises', period: 'City guidance checked December 2026',
        limit: 'Confirm which operator, site and activity the approvals cover before taking orders through a shared or host kitchen.',
        sources: [{
          title: 'City opening guide and health permit to operate', publisher: 'City and County of San Francisco',
          url: 'https://www.sf.gov/guide-opening-multi-use-business-one-location',
        }, {
          title: 'Check if your project requires public health plan review', publisher: 'San Francisco Department of Public Health',
          url: 'https://www.sf.gov/check-if-your-project-requires-health-plan-review',
        }],
      },
      test: 'After confirming permits, use one lunch slot and a capped preorder batch. Record preparation time, paid portions, repeat buyers and contribution after hourly labor and kitchen charges.',
    },
  ],
  phases: [
    { day: 30, title: 'Find a buyer in one San Francisco area', action: 'Select a pickup site, buyer role or service area. Compare three alternatives for the same item, daypart or workflow.', outcome: 'A defined buyer and a recorded price or workflow baseline.' },
    { day: 60, title: 'Confirm operating cost and run a small test', action: 'Check the entity, site and permit route. Get written labor, inventory, venue or software quotes and run one capped test, with orders only after the required approvals.', outcome: 'A costed test and a dated record of offers, payments or written pilot commitments.' },
    { day: 90, title: 'Decide whether to repeat the offer', action: 'Compare purchases, repeat buyers and contribution with the targets set before the pilot. Repeat, revise or stop before extending a lease or staffing commitment.', outcome: 'A next decision grounded in the observed results and cost limit.' },
  ],
  links: [
    { title: 'Open San Francisco’s globe guide', url: '/#/city/san-francisco' },
    { title: 'Explore San Francisco’s small business permit guidance', url: 'https://www.sf.gov/check-what-forms-you-need-your-business-permits' },
    { title: 'Read the BLS employer data methodology', url: 'https://www.bls.gov/cew/overview.htm' },
  ],
};
