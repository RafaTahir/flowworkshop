import type { CityHubContent, CityHubSource } from './cityHubTypes.ts';

const statisticsOffice = 'Amt für Statistik Berlin-Brandenburg';
const serviceBerlin = 'ServicePortal Berlin';
const population: CityHubSource = {
  title: 'Berlin population on December 31, 2025',
  url: 'https://www.statistik-berlin-brandenburg.de/a-i-3-j/',
  publisher: statisticsOffice,
};
const enterpriseRegister: CityHubSource = {
  title: 'Berlin statistical enterprise register · 2024 overview and tables',
  url: 'https://www.statistik-berlin-brandenburg.de/d-ii-1-j/',
  publisher: statisticsOffice,
};
const registerTable: CityHubSource = {
  title: 'Berlin enterprise register · 2024 results, Tables 13 and 14',
  url: 'https://download.statistik-berlin-brandenburg.de/aad45170a3996b75/c7434c225f52/SB_D02-01-00_2024j01_BE.pdf#page=43',
  publisher: statisticsOffice,
};
const salesSurvey: CityHubSource = {
  title: 'Berlin 2025 retail and hospitality turnover survey',
  url: 'https://www.statistik-berlin-brandenburg.de/presse/2026/21-berlin-umsatzzuwaechse-im-einzelhandel-rueckgaenge-im-gastgewerbe/',
  publisher: statisticsOffice,
};
const tradeRegistration: CityHubSource = {
  title: 'Registering a trade in Berlin',
  url: 'https://service.berlin.de/dienstleistung/121921/en/',
  publisher: serviceBerlin,
};
const hospitalityPermit: CityHubSource = {
  title: 'Berlin restaurant and alcohol licence requirements',
  url: 'https://service.berlin.de/dienstleistung/327483/',
  publisher: serviceBerlin,
};

const berlinSections = [
  { code: 'A', name: 'Agriculture, forestry and fishing' },
  { code: 'B', name: 'Mining and quarrying' },
  { code: 'C', name: 'Manufacturing' },
  { code: 'D', name: 'Energy supply' },
  { code: 'E', name: 'Water, sewerage and waste management' },
  { code: 'F', name: 'Construction' },
  { code: 'G', name: 'Trade and motor vehicle repair' },
  { code: 'H', name: 'Transport and storage' },
  { code: 'I', name: 'Accommodation and food service' },
  { code: 'J', name: 'Information and communication' },
  { code: 'K', name: 'Finance and insurance' },
  { code: 'L', name: 'Real estate' },
  { code: 'M', name: 'Professional, scientific and technical services' },
  { code: 'N', name: 'Other business support services' },
  { code: 'O', name: 'Public administration, defence and social security' },
  { code: 'P', name: 'Education' },
  { code: 'Q', name: 'Health and social work' },
  { code: 'R', name: 'Arts, entertainment and recreation' },
  { code: 'S', name: 'Other services' },
  { code: 'T', name: 'Household employers and own-use production' },
  { code: 'U', name: 'Extraterritorial organisations' },
];

const registerPeriod = '2024 results from the register dated September 30, 2025';
const registerScope = 'Operating locations within the Berlin city-state with employee records or turnover covered by the register.';

export const berlinCityHub = {
  id: 'berlin',
  name: 'Berlin',
  heading: 'Berlin market-entry guide',
  description: 'Choose a Berlin district and plan a 90-day test for digital services, retail or food service.',
  boundary: 'This guide covers the city-state of Berlin and its 12 districts. Brandenburg has separate statistics and authorities. Check the district and operating address for Berlin permits.',
  overview: [
    {
      title: 'Berlin’s resident population',
      reading: 'Berlin’s official population estimate was 3,700,577 residents at the end of 2025.',
      scope: 'Census-based population estimate for the Berlin city-state, excluding Brandenburg.',
      period: 'December 31, 2025, based on the 2022 census',
      limit: 'This is the statistical population series. The separate resident registration system uses a different method.',
      sources: [population],
    },
    {
      title: 'Berlin operating locations in the enterprise register',
      reading: 'The register counted 196,449 Berlin establishments and 188,834 Berlin-based legal units in 2024.',
      scope: 'Local establishments and legal units based in the city-state with reportable employment or taxable turnover.',
      period: registerPeriod,
      limit: 'Several establishments can belong to one legal unit. Use the location figures for a site count and the legal-unit measures for recorded firm turnover.',
      sources: [enterpriseRegister],
    },
  ],
  industries: {
    heading: 'Explore Berlin industries',
    classification: 'Klassifikation der Wirtschaftszweige (WZ 2008)',
    scope: 'These 21 sections match the 2024 Berlin register. Table 14 gives establishment counts at available industry levels. The official classification guide also links to WZ 2025 and explains the transition. Check the code version and keep Berlin and Brandenburg results separate.',
    categories: berlinSections,
    source: { title: 'Official WZ 2008 and WZ 2025 classifications', url: 'https://www.statistik-berlin-brandenburg.de/wirtschaftsnachweis/', publisher: statisticsOffice },
    directory: { title: 'Browse Berlin’s enterprise register and district tables', url: enterpriseRegister.url },
  },
  priorities: [
    {
      id: 'digital-services',
      title: 'Track approval time for a software change',
      scope: 'Software implementation and related IT services for Berlin businesses.',
      demand: {
        title: 'Turnover of Berlin-based IT services organisations',
        reading: 'Berlin-based legal units in IT services, WZ division 62, recorded €16.40 billion in 2024 turnover.',
        scope: 'Legal units based in Berlin, selected activities in enterprise register Table 13. The source reports thousands of euros.',
        period: 'Calendar year 2024',
        limit: 'Berlin-based suppliers can serve customers elsewhere. The total gives no buyer-level budget or measure of purchases within Berlin.',
        sources: [registerTable],
      },
      competition: {
        title: 'IT services operating locations',
        reading: 'Berlin counted 10,385 operating locations in WZ 2008 division 62.',
        scope: registerScope,
        period: registerPeriod,
        limit: 'The register covers multiple IT services and does not identify providers that serve a particular customer or are trading today.',
        sources: [registerTable],
      },
      cost: {
        title: 'Berlin IT services labour-cost benchmark',
        reading: 'The Berlin statistics office reports €62.09 in net employer labour costs per hour worked in IT services for 2024.',
        scope: 'Berlin IT services in the official labour cost survey. The figure is an employer-cost measure per hour worked by a full-time equivalent.',
        period: '2024 labour cost survey, published November 2026',
        limit: 'This is a surveyed sector average. Quote the roles and hours needed for the proposed work.',
        sources: [{ title: 'Berlin labour costs per hour worked by industry', url: 'https://www.statistik-berlin-brandenburg.de/news/2026/arbeitskosten-2024-wirtschaftszweige/', publisher: statisticsOffice }],
      },
      rules: {
        title: 'Check trade status and customer data responsibilities',
        reading: 'Check whether the activity needs a trade notification or falls under the liberal-profession exception. If the pilot uses client personal data, define the data-processing role and apply GDPR requirements.',
        scope: 'Berlin trade registration, German activity classification and EU data protection.',
        period: 'Current official guidance',
        limit: 'The classification depends on the work you actually perform. Check tax registration and any residence or work permission separately.',
        sources: [
          tradeRegistration,
          { title: 'GDPR guidance for small businesses', url: 'https://www.edpb.europa.eu/sme-data-protection-guide/home_en', publisher: 'European Data Protection Board' },
        ],
      },
      test: 'Offer one fixed-price workflow improvement to a defined Berlin buyer group. Ask how it buys the service today, then measure approval time, paid conversions and delivery hours.',
    },
    {
      id: 'retail',
      title: 'Test a product range before renting a shop',
      scope: 'Physical retail or short market trials, excluding motor vehicle trade.',
      demand: {
        title: 'Berlin retail sales rose in 2025',
        reading: 'The official annual survey reported that Berlin retail turnover increased 3.8% after price adjustment in 2025 compared with 2024.',
        scope: 'Berlin city-state retail sales survey.',
        period: 'Calendar year 2025 compared with 2024',
        limit: 'The annual change covers the surveyed sector. Demand at a street, product price or daypart needs direct testing.',
        sources: [salesSurvey],
      },
      competition: {
        title: 'Retail operating locations',
        reading: 'Berlin counted 16,021 operating locations in WZ 2008 division 47, retail excluding motor vehicle trade.',
        scope: registerScope,
        period: registerPeriod,
        limit: 'The sector count spans several store formats. Compare current prices, footfall and seller mix in the actual catchment.',
        sources: [registerTable],
      },
      cost: {
        title: 'Online trade notification fee',
        reading: 'Berlin lists a €15 fee for its electronic trade notification.',
        scope: 'Berlin online Gewerbeanmeldung for activities that require trade notification.',
        period: 'Published city fee schedule',
        limit: 'This filing fee excludes premises, inventory and any separate permit or entity formation costs.',
        sources: [tradeRegistration],
      },
      rules: {
        title: 'Check the address, storefront or temporary pitch',
        reading: 'Notify Berlin of a covered commercial trade when starting. Check with the district about permission to display goods on the public pavement and with the market organiser about a temporary stall.',
        scope: 'Berlin city-state trade registration and district-level public-space approvals.',
        period: 'Current city service guidance',
        limit: 'A market operator, private landlord or building authority may have separate requirements for the format.',
        sources: [
          tradeRegistration,
          { title: 'Permission to display goods on public pavement outside a shop', url: 'https://service.berlin.de/dienstleistung/326868/', publisher: serviceBerlin },
        ],
      },
      test: 'Compare neighbouring prices and shopper counts in two Berlin catchments at the same time of day. Run a short authorised test with one assortment before taking on ongoing rent.',
    },
    {
      id: 'food-service',
      title: 'Track repeat orders for one meal',
      scope: 'Restaurants, cafés and takeaway formats in Berlin.',
      demand: {
        title: 'Restaurant turnover after adjusting for prices',
        reading: 'Berlin’s restaurants, inns and similar businesses recorded 3.1% lower real turnover in 2025 than in 2024, while nominal turnover rose 0.6%.',
        scope: 'Berlin city-state, restaurant and similar establishments subgroup of the official hospitality turnover survey.',
        period: 'Calendar year 2025 compared with 2024',
        limit: 'This is a sector-level year comparison. Revenue and orders for a specific menu or location remain to be tested.',
        sources: [salesSurvey],
      },
      competition: {
        title: 'Food-service operating locations',
        reading: 'Berlin counted 12,160 operating locations in WZ 2008 division 56, food and beverage service.',
        scope: registerScope,
        period: registerPeriod,
        limit: 'The division includes catering and drinking establishments. Compare actual hours, menus and service formats around the trial location.',
        sources: [registerTable],
      },
      cost: {
        title: 'German minimum wage for covered paid hours',
        reading: 'The federal minimum wage is €13.90 gross per hour in 2026 and is set to rise to €14.60 on January 1, 2027.',
        scope: 'German federal statutory wage floor for covered employees working in Berlin.',
        period: '2026 and 2027 rates',
        limit: 'The statutory floor excludes additional employer costs. Quote staffing, kitchen use, ingredients, waste and delivery separately.',
        sources: [{
          title: 'German federal minimum wage rates',
          url: 'https://www.bmas.de/DE/Arbeit/Arbeitsrecht/Mindestlohn/Informationen-zum-Mindestlohn/informationen-zum-mindestlohn-deutsch.html',
          publisher: 'Federal Ministry of Labour and Social Affairs (BMAS)',
        }],
      },
      rules: {
        title: 'Check food-business requirements and alcohol service',
        reading: 'Contact the food safety authority in the district of the premises before opening. Berlin’s restaurant-licence route applies to alcohol served on site, while businesses serving only prepared foods or non-alcoholic drinks may be exempt from that specific licence.',
        scope: 'Berlin district food oversight and Berlin restaurant licensing under German trade law.',
        period: 'Current Berlin service and district guidance',
        limit: 'Verify trade registration, food safety and premises requirements for the chosen format even where an alcohol licence is unnecessary.',
        sources: [
          hospitalityPermit,
          { title: 'Berlin-Mitte guidance for food businesses', url: 'https://www.berlin.de/ba-mitte/politik-und-verwaltung/aemter/ordnungsamt/veterinaer-und-lebensmittelaufsicht/merkblatt-fuer-unternehmer-die-lebensmittel-in-den-verkehr-bringen.pdf', publisher: 'Berlin-Mitte Food Safety Authority' },
        ],
      },
      test: 'Price one meal for a specific daypart and test paid orders from suitable premises. Record repeat orders and margin after actual labour, ingredients and waste.',
    },
  ],
  phases: [
    { day: 30, title: 'Choose a district and buyer', action: 'Pick one customer group, one offer and two relevant trading areas. Compare current providers and identify the district authority for the address.', outcome: 'A buyer, an offer and a short list of comparable sites or providers.' },
    { day: 60, title: 'Run a priced offer', action: 'Get quotes in euros and complete the checks for the intended activity. Measure actual paid demand and unit costs.', outcome: 'Paid results, delivery cost and any remaining permissions.' },
    { day: 90, title: 'Decide what to repeat', action: 'Review margin, repeat orders and capacity before taking on a lease, staff or permanent costs.', outcome: 'A documented decision to repeat, adjust or pause.' },
  ],
  links: [
    { title: 'Open Berlin’s founder launch path', url: '/#/city/berlin/launch-path' },
    enterpriseRegister,
    tradeRegistration,
    hospitalityPermit,
  ],
} satisfies CityHubContent;
