import type { CityHubContent, CityHubSource } from './cityHubTypes';

const ons = 'Office for National Statistics';
const gla = 'Greater London Authority';
const londonPopulation: CityHubSource = {
  title: 'ONS local area profile for London',
  url: 'https://www.ons.gov.uk/visualisations/areas/E12000007/',
  publisher: ons,
};
const londonIncome: CityHubSource = {
  title: 'Regional gross disposable household income, 1997 to 2024',
  url: 'https://www.ons.gov.uk/economy/regionalaccounts/grossdisposablehouseholdincome/bulletins/regionalgrossdisposablehouseholdincomegdhi/1997to2024',
  publisher: ons,
};
const ukSic2026: CityHubSource = {
  title: 'UK Standard Industrial Classification 2026',
  url: 'https://www.ons.gov.uk/methodology/classificationsandstandards/ukstandardindustrialclassificationofeconomicactivities/uksic2026',
  publisher: ons,
};
const localUnits: CityHubSource = {
  title: 'UK business activity, size and location, 2026 workbook · Table 18',
  url: 'https://www.ons.gov.uk/file?uri=%2Fbusinessindustryandtrade%2Fbusiness%2Factivitysizeandlocation%2Fdatasets%2Fukbusinessactivitysizeandlocation%2F2026%2Fukbusinessworkbook2026.xlsx',
  publisher: ons,
};
const londonEconomy: CityHubSource = {
  title: 'State of London · Economy',
  url: 'https://apps.london.gov.uk/state-of-london/report/economy',
  publisher: gla,
};
const foodSpending: CityHubSource = {
  title: 'Economic Uses Supply and Demand Study · Table 6-3',
  url: 'https://data.london.gov.uk/download/2nmd8/gze/GLA%20Economic%20Uses%20Supply%20and%20Demand%20Study%20-%20AMENDED%2001.09.26.pdf#page=71',
  publisher: gla,
};
const councilFinder: CityHubSource = {
  title: 'Find your local council by postcode',
  url: 'https://www.gov.uk/find-local-council',
  publisher: 'GOV.UK',
};
const findATender: CityHubSource = {
  title: 'Find a Tender · UK public procurement',
  url: 'https://www.find-tender.service.gov.uk/Search',
  publisher: 'Cabinet Office',
};
const foodRatings: CityHubSource = {
  title: 'Find a food hygiene rating',
  url: 'https://ratings.food.gov.uk/',
  publisher: 'Food Standards Agency',
};

const londonSections = [
  { code: 'A', name: 'Agriculture, forestry and fishing' },
  { code: 'B', name: 'Mining and quarrying' },
  { code: 'C', name: 'Manufacturing' },
  { code: 'D', name: 'Electricity, gas, steam and air conditioning' },
  { code: 'E', name: 'Water, sewerage, waste and remediation' },
  { code: 'F', name: 'Construction' },
  { code: 'G', name: 'Wholesale and retail trade' },
  { code: 'H', name: 'Transportation and storage' },
  { code: 'I', name: 'Accommodation and food services' },
  { code: 'J', name: 'Publishing, broadcasting and content production' },
  { code: 'K', name: 'Telecommunications, computing and information services' },
  { code: 'L', name: 'Finance and insurance' },
  { code: 'M', name: 'Real estate' },
  { code: 'N', name: 'Professional, scientific and technical services' },
  { code: 'O', name: 'Administrative and support services' },
  { code: 'P', name: 'Public administration, defence and compulsory social security' },
  { code: 'Q', name: 'Education' },
  { code: 'R', name: 'Health and social work' },
  { code: 'S', name: 'Arts, sports and recreation' },
  { code: 'T', name: 'Other services' },
  { code: 'U', name: 'Household employers and production for own use' },
  { code: 'V', name: 'Extraterritorial organisations' },
];

export const londonCityHub = {
  id: 'london',
  name: 'London',
  heading: 'London market-entry guide',
  description: 'Choose a borough, compare local buyers and competitors, and plan a 90-day test for digital services, retail or food service.',
  boundary: 'Greater London contains 32 boroughs and the City of London. Confirm the local authority by postcode before applying premises rules. UK company rules and England business rates cover different geographies.',
  overview: [
    {
      title: 'London’s residents',
      reading: 'The ONS estimated 9,122,909 residents and a median age of 36 in London in 2025.',
      scope: 'Greater London, ONS region E12000007.',
      period: 'Mid-2025 population estimates',
      limit: 'Resident totals exclude flows of commuters and visitors. Check the actual district and customer catchment.',
      sources: [londonPopulation],
    },
    {
      title: 'Household income context',
      reading: 'Gross disposable household income in London was £36,487 per resident in 2024.',
      scope: 'London region, ONS aggregate household income after taxes and transfers, divided by residents.',
      period: 'Calendar year 2024, current GBP',
      limit: 'This is a regional per-person average. Household budgets, take-home wages and current prices vary by customer and location.',
      sources: [londonIncome],
    },
  ],
  industries: {
    heading: 'Explore London industries',
    classification: 'UK Standard Industrial Classification 2026',
    scope: 'The 22 broad UK SIC 2026 sections are activity labels. The separate 2026 ONS Business Register workbook uses UK SIC 2007 divisions and includes operating locations by region in Table 18 and local authority by broader group in Table 16. Match the code version before comparing.',
    categories: londonSections,
    source: ukSic2026,
    directory: {
      title: 'Open the ONS business register tables for London',
      url: 'https://www.ons.gov.uk/businessindustryandtrade/business/activitysizeandlocation/datasets/ukbusinessactivitysizeandlocation',
    },
  },
  priorities: [
    {
      id: 'digital-services',
      title: 'Offer software setup for a fixed fee',
      scope: 'Software implementation and related business services in London.',
      demand: {
        title: 'Growth in London information and communication output',
        reading: 'GLA analysis shows over 15% growth in real information and communication output from 2019 to 2023.',
        scope: 'Greater London, gross value added for the broad industry adjusted for price changes.',
        period: '2019 to 2023',
        limit: 'Output includes activity beyond software consulting and gives no purchase volume or budget for a particular offer.',
        sources: [londonEconomy],
      },
      competition: {
        title: 'Computer programming and consultancy sites',
        reading: 'ONS counted 37,525 London operating locations in UK SIC 2007 division 62. Search recent Find a Tender notices by service and buyer to see which needs show up in public procurement.',
        scope: 'Greater London VAT or PAYE local units. The tender service has wider UK coverage and needs buyer and place filters.',
        period: 'March 13, 2026 register snapshot. Tender notices carry individual dates.',
        limit: 'ONS publishes site counts in multiples of five. Multiple sites can share a parent firm. The register can miss providers below VAT and PAYE coverage. A notice alone gives no buyer commitment.',
        sources: [localUnits, findATender],
      },
      cost: {
        title: 'Company incorporation fee',
        reading: 'Companies House lists £100 for digital incorporation from February 1, 2026.',
        scope: 'UK online company incorporation.',
        period: 'Fee schedule effective February 1, 2026',
        limit: 'The fee covers the filing. Quote delivery labour, software, insurance and ongoing filing costs separately.',
        sources: [{
          title: 'Companies House fees from February 2026',
          url: 'https://www.gov.uk/government/news/companies-house-fees-are-changing-from-1-february-2026',
          publisher: 'Companies House',
        }],
      },
      rules: {
        title: 'Who will access customer data?',
        reading: 'Use the ICO’s small-business guidance to identify your data role before handling a customer’s information. For a UK company, check Companies House identity verification obligations for each relevant role.',
        scope: 'UK data protection and company registration.',
        period: 'Current ICO and Companies House guidance',
        limit: 'Requirements depend on data use, entity and people’s roles. Check the ICO fee assessment and founder work permission for the proposed activity.',
        sources: [
          { title: 'Data protection for small organisations', url: 'https://ico.org.uk/for-organisations/advice-for-small-organisations/', publisher: 'Information Commissioner’s Office' },
          { title: 'Verifying your identity for Companies House', url: 'https://www.gov.uk/guidance/verifying-your-identity-for-companies-house', publisher: 'Companies House' },
        ],
      },
      test: 'Offer one fixed-price workflow setup to a specific type of London business. Interview the budget holder and record paid commitments and delivery hours before expanding the scope.',
    },
    {
      id: 'retail',
      title: 'Use pop-up sales to set a rent limit',
      scope: 'Physical retail, excluding motor vehicles and motorcycles.',
      demand: {
        title: 'Shoppers by retail area and time',
        reading: 'Daytime purchase counts rose from 2024 to 2025 in 63% of monitored Outer London retail areas and 59% of monitored Inner London retail areas.',
        scope: 'London high streets and town centres in the GLA analysis of Mastercard in-person purchases.',
        period: '2025 compared with 2024',
        limit: 'These are shares of areas with growth. The sample covers one card network and cannot predict turnover at an individual pitch.',
        sources: [londonEconomy],
      },
      competition: {
        title: 'Retail operating locations',
        reading: 'ONS counted 54,905 London operating locations in UK SIC 2007 division 47, excluding motor vehicle and motorcycle retail.',
        scope: 'Greater London VAT or PAYE retail local units.',
        period: 'March 13, 2026 register snapshot',
        limit: 'ONS publishes counts in multiples of five. This covers multiple retail categories and gives no neighbourhood-level competitor list.',
        sources: [localUnits],
      },
      cost: {
        title: 'Commercial premises and business rates',
        reading: 'For eligible retail, hospitality and leisure properties in England with rateable values below £51,000, the 2026/27 small-business multiplier is 38.2p per £1 of rateable value.',
        scope: 'England tax-year baseline. The City of London can add its own local premium.',
        period: '2026/27 rating year',
        limit: 'The permitted use, valuation, reliefs and local adjustments determine the actual bill. Obtain an address-specific estimate and separate rent and service charges.',
        sources: [{
          title: 'Estimate your business rates',
          url: 'https://www.gov.uk/business-rates-relief/small-business-rate-relief',
          publisher: 'GOV.UK',
        }],
      },
      rules: {
        title: 'Check the address before a deposit',
        reading: 'Find the council for the trading address and verify the permitted use and whether the change you propose needs planning permission. Ask the market operator about stall rules for a temporary test.',
        scope: 'Planning permission in England and the premises’ London local authority.',
        period: 'Current council and England planning guidance',
        limit: 'Permission depends on the address, use and format. A street pitch, shop and online operation can need different checks.',
        sources: [
          councilFinder,
          { title: 'When planning permission is required', url: 'https://www.gov.uk/guidance/when-is-permission-required', publisher: 'Ministry of Housing, Communities and Local Government' },
        ],
      },
      test: 'Compare two high streets at the same times, recording nearby prices and shopper counts. Run a permitted short pop-up or pre-order test and use completed purchases to set a rent ceiling.',
    },
    {
      id: 'food-service',
      title: 'Take prepaid orders for one meal',
      scope: 'Cafés, takeaway and other food-service premises.',
      demand: {
        title: 'Café and restaurant spending context',
        reading: 'The GLA’s study reports 2025 café and restaurant spending of £970 per head for London and £474 per head for Newham.',
        scope: 'Experian per-capita expenditure estimates for the London region and London Borough of Newham, published by the GLA. Takeaways and pubs/bars are a separate column.',
        period: '2025 expenditure estimates, obtained May 2026',
        limit: 'These estimates describe area spending. A location still needs evidence on daypart, price, visitors and willingness to buy.',
        sources: [foodSpending],
      },
      competition: {
        title: 'Food businesses serving the catchment',
        reading: 'ONS counted 35,475 London operating locations in UK SIC 2007 division 56. Search Food Standards Agency ratings by postcode to identify comparable premises, then verify menus and hours directly.',
        scope: 'Greater London VAT or PAYE food and beverage local units. Rating records apply to individual premises.',
        period: 'March 13, 2026 register snapshot. Check the inspection date on each result.',
        limit: 'ONS publishes counts in multiples of five. Hygiene records follow individual inspection dates and give no sales or dietary evidence.',
        sources: [localUnits, foodRatings],
      },
      cost: {
        title: 'Build a labour quote from the wage floor',
        reading: 'The UK National Living Wage for workers aged 21 and over is £12.71 per hour for April 2026 through March 2027.',
        scope: 'UK statutory minimum for covered workers aged 21 or older.',
        period: 'April 1, 2026 to March 31, 2027',
        limit: 'Add employer costs, ingredients, waste, kitchen hire and delivery charges when testing menu economics.',
        sources: [{
          title: 'National Minimum Wage and National Living Wage rates',
          url: 'https://www.gov.uk/national-minimum-wage-rates',
          publisher: 'GOV.UK',
        }],
      },
      rules: {
        title: 'Register the food business with the right authority',
        reading: 'Register a covered food business with the local authority at least 28 days before trading. Registration is free. An address in the City of London goes through the City of London Corporation.',
        scope: 'Food business registration in England, applied by the authority for the premises.',
        period: 'Current food business registration guidance',
        limit: 'Check separate approvals for your format, planning, allergens, alcohol and street trading as applicable.',
        sources: [
          { title: 'Food business registration', url: 'https://www.gov.uk/guidance/food-business-registration', publisher: 'Food Standards Agency' },
          { title: 'Food premises registration in the City of London', url: 'https://www.cityoflondon.gov.uk/services/business-standards/food-safety/food-premises-registration', publisher: 'City of London Corporation' },
        ],
      },
      test: 'Choose one meal and daypart, price it using actual kitchen and ingredient quotes, and test prepaid orders through suitable registered premises. Track contribution per order and repeat interest before taking a lease.',
    },
  ],
  phases: [
    { day: 30, title: 'Choose the buyer and postcode', action: 'Pick a London customer group, borough and trading format. Compare named providers and check which authority handles the address.', outcome: 'One offer and two locations or buyer groups to test.' },
    { day: 60, title: 'Run a small paid test', action: 'Get current GBP costs and complete checks for the chosen activity. Present a price and record what customers actually buy.', outcome: 'Observed paid demand, delivery cost and any permissions still needed.' },
    { day: 90, title: 'Decide what to repeat', action: 'Compare conversion, unit margin and repeat purchases by buyer group or catchment. Set a lease, hiring or expansion decision using the observed costs and approvals.', outcome: 'A specific offer to continue, revise or pause.' },
  ],
  links: [
    { title: 'Open London’s founder launch path', url: '/#/city/london/launch-path' },
    councilFinder,
    findATender,
    foodRatings,
  ],
} satisfies CityHubContent;
