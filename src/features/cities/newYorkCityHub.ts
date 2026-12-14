import { NYC_QCEW_PERIOD, NYC_SOURCES, getNYCSectorBrief } from '../nyc/index.ts';
import { NYC_SECTOR_CODES, NYC_SECTOR_NAMES } from '../nyc/sectorNames.ts';
import { nycStarterChecklist } from '../entry/planMetadata.ts';
import { procurementReport } from '../resources/procurement.ts';
import { investorParticipation } from '../nyc/investorParticipation.ts';
import { baruchMusaffa } from '../nyc/baruchScreeningPractice.ts';
import { pennyPriceNote, pennyPro } from '../nyc/pennyPro.ts';
import { halalSh } from '../nyc/halalSh.ts';
import { musaffaPremium, zoyaPro } from '../nyc/screeningPlans.ts';
import type { CityHubContent, CityHubEvidence, CityHubSource } from './cityHubTypes.ts';

const quickFacts: CityHubSource = { title: 'New York City QuickFacts', publisher: 'U.S. Census Bureau', url: 'https://www.census.gov/quickfacts/fact/table/newyorkcitynewyork/BPS030223' };
const foodPermit: CityHubSource = { title: 'Food Service Establishment Permit', publisher: 'NYC Department of Health and Mental Hygiene', url: 'https://nyc-business.nyc.gov/nycbusiness/description/food-service-establishment-permit' };
const zoyaPrice: CityHubSource = { ...zoyaPro.standardSource, publisher: 'Zoya' };
const musaffaPrice: CityHubSource = { ...musaffaPremium.feeSource, publisher: 'Musaffa' };

function industryEvidence(code: '44-45' | '72'): Pick<CityHubContent['priorities'][number], 'demand' | 'competition'> {
  const sector = getNYCSectorBrief(code);
  if (!sector) throw new Error(`Missing New York industry ${code}`);
  const { taxableSales, totals } = sector;
  const demand: CityHubEvidence = {
    title: taxableSales.title + ' · taxable activity',
    reading: taxableSales.amount === null ? 'No amount is published for this observation.'
      : `New York State recorded US$${taxableSales.amount.toLocaleString('en-US')} in taxable sales and purchases for NAICS ${taxableSales.code}.`,
    scope: 'New York City sales-tax jurisdiction, current USD',
    period: `${taxableSales.period} · ${taxableSales.status}`,
    limit: 'The total includes taxable transactions in this group. Exempt activity and the purchase intentions of your target buyers need separate evidence.',
    sources: [NYC_SOURCES.sales],
  };
  const competition: CityHubEvidence = {
    title: `${NYC_SECTOR_NAMES[code]} · payroll locations`,
    reading: totals.establishments === null ? 'A complete five-borough count is unavailable.'
      : `BLS records ${totals.establishments.toLocaleString('en-US')} private payroll establishments across the five boroughs in this broad industry.`,
    scope: `Five NYC counties, private payroll establishments, NAICS ${code}`,
    period: NYC_QCEW_PERIOD,
    limit: 'The broad count covers several business models and excludes businesses without payroll. Compare sellers serving the same buyer, place and price point.',
    sources: [NYC_SOURCES.qcew],
  };
  return { demand, competition };
}

export const newYorkCityHub: CityHubContent = {
  id: 'new-york',
  name: 'New York City',
  heading: 'New York City market-entry guide',
  description: 'Explore 20 industries, find City buyers and use borough evidence to choose a first 90-day market test.',
  boundary: 'New York City here covers the Bronx, Brooklyn, Manhattan, Queens and Staten Island. Check the named geography on each source. City, state and New York metropolitan evidence answer different questions.',
  overview: [
    {
      title: 'People and households', reading: 'Census estimates 8,584,629 city residents on July 1, 2025. It reports 3,334,088 households and median annual household income of US$80,483 in the 2020–2024 window, measured in 2024 dollars.',
      scope: 'New York City place 3651000, residents and households', period: 'Vintage 2025 population · 2020–2024 ACS household estimates',
      limit: 'The measures use different periods and units, and each hides variation across the five boroughs. Identify who will actually buy the offer and where.', sources: [quickFacts],
    },
    {
      title: 'NYC agencies as buyers', reading: `Mayoral agencies reported ${procurementReport.volume} with ${procurementReport.total} in contract value in FY 2026.`,
      scope: 'NYC mayoral agencies, transaction count and US dollar contract value', period: procurementReport.source.period,
      limit: 'Transactions include renewals and amendments. Use Checkbook NYC to verify actual payments on a specific contract.',
      sources: [procurementReport.source, { ...procurementReport.references[0], publisher: procurementReport.source.publisher }],
    },
  ],
  industries: {
    heading: 'New York City industry directory', classification: '2022 NAICS · 20 sectors',
    scope: 'Every sector links to its NYC brief. Those briefs distinguish payroll, businesses without employees, openings and closings, and selected taxable activity. Coverage and disclosure vary by sector and source.',
    categories: NYC_SECTOR_CODES.map(code => ({ code, name: NYC_SECTOR_NAMES[code], url: '/nyc/industries/' + code })),
    source: { title: '2022 North American Industry Classification System', publisher: 'U.S. Census Bureau', url: 'https://www.census.gov/naics/' },
    directory: { title: 'Open the NYC industry research directory', url: '/nyc/industries' },
  },
  priorities: [
    {
      id: 'finance', title: 'Shariah stock screening for New York investors', scope: 'Would Muslim investors in NYC pay for a report? Keep trading and personal advice outside the pilot.',
      demand: {
        title: 'Investment ownership', reading: investorParticipation.finding,
        scope: investorParticipation.scope, period: investorParticipation.period,
        limit: 'Statewide household holdings cannot establish local demand for Shariah screening.',
        sources: [{ ...investorParticipation.summary, publisher: investorParticipation.publisher }],
      },
      competition: {
        title: 'What would make an investor pay?', reading: 'In 2024, Baruch’s Muslim Business Association reported a Musaffa talk on Islamic principles in trading. Musaffa Premium covers stocks and ETFs. Zoya Pro explains screens. Penny has free tools and halal.sh offers free alerts for three stocks. NYPL offers remote access to Morningstar. Brooklyn Public Library offers Value Line stock screens.',
        scope: 'U.S. services and NYC alternatives', period: 'Checked December 2026',
        limit: 'Baruch’s recap gives no signup figures. Library listings do not establish Shariah coverage or usage. Ask what a paid alert would add.',
        sources: [zoyaPrice, musaffaPrice, { ...pennyPro.website, publisher: 'Penny' }, { ...halalSh.home, publisher: 'halal.sh' },
          { title: 'NYPL · Remote access to Morningstar', publisher: 'NYPL', url: 'https://libguides.nypl.org/Morningstar_Database_User_Guide/Getting_started' },
          { title: 'Brooklyn Public Library · Value Line Research Center', publisher: 'Brooklyn Public Library', url: 'https://www.bklynlibrary.org/online-resources/value-line-research' },
          { ...baruchMusaffa.sources[0], publisher: 'Baruch MBA' }],
      },
      cost: {
        title: 'Subscription price benchmarks', reading: 'Twelve US$5 payments would cost US$60, above both advertised Penny Pro annual prices. ' + pennyPriceNote.replace(/\$/g, 'US$') +
          ' halal.sh Plus lists US$' + halalSh.monthly + ' monthly or US$' + halalSh.annual + ' yearly. Zoya lists US$' + zoyaPro.standardMonthly + ' monthly or US$' + zoyaPro.standardAnnual + ' yearly. Musaffa lists US$' + musaffaPremium.monthly + ' monthly or US$' + musaffaPremium.prepaidAnnual + ' prepaid for one year.',
        scope: 'Publisher and storefront prices in USD, per subscription', period: 'Published terms checked December 14–15, 2026',
        limit: 'Compare features and billing periods. Budget for data, licensing, support and any brokerage partner separately.',
        sources: [zoyaPrice, musaffaPrice, { ...pennyPro.apple, publisher: 'Apple' }, { ...pennyPro.website, publisher: 'Penny' },
          { ...halalSh.plans, publisher: 'halal.sh' }],
      },
      rules: {
        title: 'Check advice, execution and custody', reading: 'Review the actual service and its compensation with qualified counsel. The New York Attorney General explains state adviser registration and notice filings. The SEC explains what activities can require broker-dealer registration.',
        scope: 'New York State adviser rules and U.S. brokerage rules', period: 'Official guidance checked December 6, 2026',
        limit: 'A screening-only pilot and a trading product have different activities. Check who gives advice, executes orders and holds assets.',
        sources: [{ title: 'Investment Advisers FAQ', publisher: 'New York Attorney General', url: 'https://ag.ny.gov/investment-advisers-faq' },
          { title: 'Broker-dealer registration overview', publisher: 'U.S. Securities and Exchange Commission', url: 'https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/broker-dealers' }],
      },
      test: 'Ask volunteers to choose free results or a proposed US$5 monthly report. Track paid signups and renewals separately from preferences.',
      links: [{ title: 'Open the NYC finance sector brief', url: '/nyc/industries/52' }, { title: 'Compare halal investing products', url: '/nyc/investing' }],
    },
    {
      id: 'retail', title: 'Grocery preorders in one neighborhood', scope: 'Compare stores serving one borough catchment. The tax data covers grocery and convenience retail.',
      ...industryEvidence('44-45'),
      cost: {
        title: 'General hourly wage floor', reading: 'New York’s general minimum wage in NYC is US$17 per hour in 2026. The state Department of Labor says the same general rate applies from January 1, 2027.',
        scope: 'NYC covered employment, USD per hour', period: '2026 and the announced January 2027 general rate',
        limit: 'Confirm the wage order for the role and account for payroll costs, seasonality and any premises or fit-out expense.',
        sources: [{ title: 'Minimum wage and January 2027 update', publisher: 'New York State Department of Labor', url: 'https://dol.ny.gov/minimum-wage' }],
      },
      rules: {
        title: 'Check the merchandise, premise and occupancy', reading: 'Use the NYC wizard for licences tied to the actual assortment. Check current building and occupancy records before agreeing to use a unit.',
        scope: 'NYC address and retail activity', period: 'Official guidance checked December 6, 2026',
        limit: 'Food, alcohol, signage and other activities may change the requirements. Confirm the exact unit and use.', sources: [NYC_SOURCES.wizard, NYC_SOURCES.premises],
      },
      test: 'Compare three stores in the same trade area, then test one assortment via approved pop-up sales or preorders. Track first and repeat purchases and margin after fulfilment and returns.',
      links: [{ title: 'Open the NYC retail sector brief', url: '/nyc/industries/44-45' }],
    },
    {
      id: 'food-service', title: 'A single menu before signing a lease', scope: 'A restaurant, shared kitchen or temporary food offer. The payroll coverage also includes accommodation.',
      ...industryEvidence('72'),
      cost: {
        title: 'NYC food establishment permit fee', reading: 'NYC lists a US$280 permit fee for most food service establishments and an additional US$25 when making frozen desserts.',
        scope: 'NYC, USD per qualifying permit', period: 'Official fee checked December 6, 2026',
        limit: 'Temporary food service and other formats can follow different requirements. Price the kitchen, insurance, equipment and service labour separately.', sources: [foodPermit],
      },
      rules: {
        title: 'Choose the permit that fits the format', reading: 'Check NYC Health’s restaurant, shared-kitchen, mobile and temporary routes. If an offer is advertised as halal, check the New York State filing and display requirements that apply to the operator or certifier.',
        scope: 'NYC food-service permits and New York State halal representation', period: 'Official guidance checked December 6, 2026',
        limit: 'A permit for one operator or format does not resolve the conditions for another.', sources: [NYC_SOURCES.foodPermit, NYC_SOURCES.halal, NYC_SOURCES.halalLaw],
      },
      test: 'Use an appropriate permitted venue to sell one menu at one time of day. Measure paid orders, waste, repeat orders and contribution per meal before taking a lease.',
      links: [{ title: 'Open the NYC accommodation and food services brief', url: '/nyc/industries/72' }],
    },
  ],
  phases: [
    { day: 30, title: 'Find the first buyer', action: 'Choose a sector and one borough catchment. Compare three alternatives and record recent prices paid. For an agency buyer, verify a comparable award and payment.', outcome: 'One defined buyer, price range and offer to test.' },
    { day: 60, title: 'Confirm permissions and run a small paid test', action: 'Check the actual activity and address through the NYC Business Wizard. Get operating quotes, set a minimum margin and run one limited pilot at an appropriate venue or channel.', outcome: 'A costed pilot and a dated record of who received the offer and who paid.' },
    { day: 90, title: 'Review repeat purchases and decide', action: 'Compare first and repeat purchases and contribution margin with the threshold you set. Expand, amend the offer or stop before increasing fixed commitments.', outcome: 'A decision with results, a named owner and a date for review.' },
  ],
  links: [
    { title: 'Download the unfilled NYC 90-day checklist', url: nycStarterChecklist.path },
    { title: 'Explore all 20 NYC industries', url: '/nyc/industries' },
    { title: 'Explore Muslim markets by borough', url: '/nyc/muslim-markets' },
    { title: 'Find City buyers', url: '/nyc/city-buyers' },
    { title: 'Research halal investing in NYC', url: '/nyc/investing' },
    { title: 'Choose a borough halal investing launch plan', url: '/nyc/investing/launch-plans' },
    { title: 'Open New York City on the globe', url: '/#/city/new-york' },
  ],
};
