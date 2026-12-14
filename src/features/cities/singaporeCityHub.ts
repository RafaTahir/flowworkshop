import { singaporeIndustrySections } from './asiaIndustrySections.ts';
import type { CityHubContent, CityHubSource } from './cityHubTypes.ts';

const population: CityHubSource = { title: 'Population Trends 2026 · population and planning areas', publisher: 'Singapore Department of Statistics', url: 'https://www.singstat.gov.sg/publication-resources/population-trends-2026' };
const sales: CityHubSource = { title: 'September 2026 retail and foodservice sales', publisher: 'Singapore Department of Statistics', url: 'https://www.singstat.gov.sg/news/monthly-retail-sales-index-and-food-beverage-services-index-sep2026' };
const landUse: CityHubSource = { title: 'Check the approved use of a specific unit', publisher: 'Urban Redevelopment Authority', url: 'https://eservice.ura.gov.sg/EnquiryOnApprovedUse/' };
const formation: CityHubSource = { title: 'Requirements and eligibility', publisher: 'Accounting and Corporate Regulatory Authority', url: 'https://www.acra.gov.sg/register/business/requirements-eligibility/' };
const foodLicence: CityHubSource = { title: 'Food retail licence types and fees', publisher: 'Singapore Food Agency', url: 'https://www.sfa.gov.sg/food-retail/licence-permit/businesses-that-need-licence-permit-for-food-retail' };

export const singaporeCityHub: CityHubContent = {
  id: 'singapore',
  name: 'Singapore',
  heading: 'Singapore market-entry guide',
  description: 'Compare digital services, a retail shop and food service in Singapore. Check the evidence and pick one 90-day launch test.',
  boundary: 'Singapore is a city-state. Population and sales here cover the country. Use the Central Region for the rent series and an exact unit for premises checks.',
  overview: [
    {
      title: 'Population and trading areas', reading: 'Singapore had 6.21 million people, including 4.23 million resident citizens and permanent residents. Tampines, the most populous planning area, had 296,060 residents.',
      scope: 'Singapore total population and Tampines planning area residents', period: 'End-June 2026',
      limit: 'The national total includes non-residents. Estimate footfall and customer travel around the proposed unit separately from the Tampines resident count.', sources: [population],
    },
    {
      title: 'Commercial rents in the Central Region', reading: 'The URA rental index was 203.4 for office space and 81.2 for retail space, with Q4 1998 set to 100 for each series.',
      scope: 'Singapore Central Region, index points', period: 'Q3 2026',
      limit: 'Each index measures change in its own rental series. Obtain rent, service-charge and fit-out quotes for the unit.',
      sources: [{ title: 'Q3 2026 real-estate statistics and rent changes', publisher: 'Urban Redevelopment Authority', url: 'https://www.ura.gov.sg/news/media/pr26-73/' },
        { title: 'Commercial Rental Index data', publisher: 'Urban Redevelopment Authority via data.gov.sg', url: 'https://data.gov.sg/datasets/d_862c74b13138382b9f0c50c68d436b95/view' }],
    },
  ],
  industries: {
    heading: 'Singapore industry directory', classification: 'SSIC 2025 · 22 broad sections',
    scope: 'National activity categories with shortened names. See the official definitions before choosing a code. Industry tables can have a different classification vintage and measure.',
    categories: singaporeIndustrySections,
    source: { title: 'Singapore Standard Industrial Classification 2025', publisher: 'Singapore Department of Statistics', url: 'https://www.singstat.gov.sg/standard-classifications/national-classifications/singapore-standard-industrial-classification-ssic' },
    directory: { title: 'Browse official statistics by industry', url: 'https://www.singstat.gov.sg/find-data/explore-data-themes/industry' },
  },
  priorities: [
    {
      id: 'digital-services', title: 'Would a buyer switch to your software?', scope: 'Ask one business buyer to compare an everyday task using their current tool and your software or IT service.',
      demand: {
        title: 'SME digital adoption', reading: 'IMDA reported that 95.1% of Singapore SMEs adopted technology in at least one digital area in 2024, up from 94.5% in 2023.',
        scope: 'Singapore SMEs, share of enterprises measured by IMDA', period: '2024 compared with 2023',
        limit: 'Adoption shows that many firms already use technology. Ask what they still need, who pays and what would make them switch.',
        sources: [{ title: 'Singapore Digital Economy Report 2025, p. 4', publisher: 'Infocomm Media Development Authority', url: 'https://www.imda.gov.sg/-/media/imda/files/about/resources/corporate-publications/annual-report/imda-sgde-report-fy2024-2025.pdf#page=4' }],
      },
      competition: {
        title: 'Search public-sector buyers and awards', reading: 'Search GeBIZ for opportunities matching the workflow. Compare buying agencies, requirements and published award information for comparable work.',
        scope: 'Singapore public procurement', period: 'Portal checked December 6, 2026',
        limit: 'Public procurement describes a separate buyer channel and may have eligibility requirements. Check private buyers and incumbents independently.',
        sources: [{ title: 'Government procurement supplier guide', publisher: 'Singapore Ministry of Finance via GeBIZ', url: 'https://www.gebiz.gov.sg/singapore-government-procurement-regime.html' },
          { title: 'Search opportunities', publisher: 'GeBIZ', url: 'https://www.gebiz.gov.sg/' }],
      },
      cost: {
        title: 'Company filing fees', reading: 'ACRA lists S$15 to reserve a company name and S$300 to register a new company.',
        scope: 'Singapore company filings, SGD per transaction', period: 'ACRA schedule updated January 29, 2026',
        limit: 'Budget separately for a service provider, accounting, wages, software and any premises.',
        sources: [{ title: 'Company service and transaction fees', publisher: 'Accounting and Corporate Regulatory Authority', url: 'https://www.acra.gov.sg/manage/companies/service-transaction-fees/' }],
      },
      rules: {
        title: 'Check the founder and operating model', reading: 'ACRA says foreign founders need a corporate service provider to register and must meet local residency requirements. Working in Singapore calls for a separate work-pass check.',
        scope: 'Singapore registration and founder work rights', period: 'Official guidance checked December 6, 2026',
        limit: 'The intended activity, business structure and each founder’s status determine which route applies.', sources: [formation],
      },
      test: 'Offer a small paid trial to a buyer already running the workflow. Measure time saved, what they currently pay and whether they would replace their existing tool.',
      links: [{ title: 'Read Singapore’s detailed launch paths', url: '/#/city/singapore/launch-path' }],
    },
    {
      id: 'retail', title: 'Try a pop-up before signing a lease', scope: 'Choose one specialist product range and shopping area. Use a short pop-up or preorders to measure paid demand.',
      demand: {
        title: 'Retail sales excluding vehicles', reading: 'Singapore retail sales excluding motor vehicles, parts and accessories increased 2.5% year over year at current prices, while mini-marts and convenience stores declined 5.6%.',
        scope: 'Singapore retail establishments, sales value excluding product taxes', period: 'September 2026 versus September 2025',
        limit: 'Price and volume both influence the results. Use the matching category and verify demand around the actual venue.', sources: [sales],
      },
      competition: {
        title: 'Check named stores in the intended trade area', reading: 'Build a short list from a walk of the shopping area and use ACRA’s free entity search to verify registered names, live status and registered addresses.',
        scope: 'Singapore registered entities, checked by name', period: 'Official search guidance checked December 6, 2026',
        limit: 'A registered address may be different from a storefront. Verify whether each shop actually sells the same merchandise.',
        sources: [{ title: 'Free entity search and address checks', publisher: 'Accounting and Corporate Regulatory Authority', url: 'https://www.acra.gov.sg/resources/buying-business-information/basic-risk-assessment/' }],
      },
      cost: {
        title: 'Retail assistant gross wage floor', reading: 'The retail Progressive Wage Model lists at least S$2,435 gross per month excluding overtime for covered full-time retail assistants and cashiers working 35–44 hours per week.',
        scope: 'Covered Singapore citizen and permanent-resident retail workers, SGD per month', period: 'September 1, 2026 to August 31, 2027',
        limit: 'Check worker and employer coverage, training, overtime and other payroll costs. Get a separate rent and fit-out quote.',
        sources: [{ title: 'Retail Progressive Wage Model and schedule', publisher: 'Singapore Ministry of Manpower', url: 'https://www.mom.gov.sg/employment-practices/progressive-wage-model/retail-sector' }],
      },
      rules: {
        title: 'Check the exact premises and merchandise', reading: 'Check a unit’s existing authorised use before signing. Confirm whether a change of use or a product-specific permit is needed for the intended assortment.',
        scope: 'Singapore unit-level premises and activity checks', period: 'Official guidance checked December 6, 2026',
        limit: 'An approved-use enquiry tells you the existing use. Store formats and product categories may have separate conditions.',
        sources: [landUse, { title: 'Changing the use of a property', publisher: 'Urban Redevelopment Authority', url: 'https://www.ura.gov.sg/guidelines/property-and-business-owners/business-owners/change-use-of-property-for-business/' }],
      },
      test: 'Test one product range through an approved short-format venue or preorder. Record visits, paid orders, returns and margin before comparing two lease proposals.',
    },
    {
      id: 'food-service', title: 'Track repeat orders for one menu', scope: 'Choose a prepared-food service or restaurant format before comparing sellers and costs. Focus on one meal period.',
      demand: {
        title: 'Different food formats sold differently', reading: 'Reported restaurant sales increased 2.6% from a year earlier, while food court and other eating-place sales declined 4.2%.',
        scope: 'Singapore food and beverage establishments, sales value excluding product taxes', period: 'September 2026 versus September 2025',
        limit: 'This is countrywide sales context. A venue, menu and serving period still need a paid test.', sources: [sales],
      },
      competition: {
        title: 'Licensed retail food locations', reading: 'SFA reported 50,416 licensed retail food establishments in 2025, covering food shops, stalls, NEA hawker stalls and supermarkets.',
        scope: 'Singapore, licensed retail food establishments', period: '2025',
        limit: 'Licence coverage changed for certain market stalls. The total covers multiple formats, so compare sellers within the proposed catchment.',
        sources: [{ title: 'Singapore Food Statistics 2025, figure 3.4b', publisher: 'Singapore Food Agency', url: 'https://www.sfa.gov.sg/docs/default-source/publication/sg-food-statistics/sgfs-2025-publication_060526-fa.pdf#page=17' }],
      },
      cost: {
        title: 'Food shop and stall licence fees', reading: 'SFA lists S$195 a year for a Food Shop Licence and S$32 a year for a standard Food Stall Licence. Some school and hawker stalls have different fees.',
        scope: 'Singapore food retail licensing, SGD per year', period: 'Listed fees checked December 6, 2026',
        limit: 'Add rent, equipment, utilities and payroll for the proposed format before budgeting.', sources: [foodLicence],
      },
      rules: {
        title: 'Confirm the type of licence before operating', reading: 'Use the SFA format guide, then check the unit’s approved use and apply for the appropriate licence or permit before operating if required.',
        scope: 'Singapore food service at the exact address', period: 'Official guidance checked December 6, 2026',
        limit: 'Food shops, stalls and temporary fairs follow different processes. Buying an existing operation can require a new licence.', sources: [foodLicence, landUse],
      },
      test: 'Through an appropriately licensed venue, test one menu at one meal period. Record orders, customers who return, ingredient waste and the margin after packaging and venue fees.',
    },
  ],
  phases: [
    { day: 30, title: 'Choose a buyer and a format', action: 'Pick one workflow, retail assortment or menu. Compare three alternatives used by prospective buyers and identify the exact area or channel you can serve.', outcome: 'One buyer segment and one offer to test, with observed prices and buying habits.' },
    { day: 60, title: 'Confirm costs and permissions', action: 'Obtain actual quotes. Check ACRA and founder work status for the entity, and confirm approved use and activity permissions for any proposed unit.', outcome: 'A documented cost ceiling, the applicable checks and a small pilot you can run legally.' },
    { day: 90, title: 'Use paid evidence to decide', action: 'Compare paid orders, repeat purchase and margin with your starting thresholds. Decide whether to repeat, revise or stop before taking a longer lease or hiring.', outcome: 'A decision with the dated results, the next cost commitment and the condition for making it.' },
  ],
  links: [
    { title: 'Open Singapore’s globe guide and checklist', url: '/#/city/singapore' },
    { title: 'Explore Singapore launch routes', url: '/#/city/singapore/launch-path' },
    { title: 'Singapore Open Data Licence v1.0', url: 'https://data.gov.sg/open-data-licence' },
  ],
};
