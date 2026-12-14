import { malaysianIndustrySections } from './asiaIndustrySections.ts';
import type { CityHubContent, CityHubSource } from './cityHubTypes.ts';

const census: CityHubSource = {
  title: 'National Capital Region population by city, 2024 census', publisher: 'Philippine Statistics Authority',
  url: 'https://rssoncr.psa.gov.ph/system/files/publication/2026%20Regional%20Social%20Economic%20Trends%20%28RSET%29.pdf#page=14',
};
const enterprises: CityHubSource = {
  title: 'City of Manila enterprises by industry and size, Table 6.1e', publisher: 'Philippine Statistics Authority NCR',
  url: 'https://rssoncr.psa.gov.ph/system/files/publication/Final%202025%20RSET_10th_edition_NCR.pdf#page=202',
};
const cityOutput: CityHubSource = {
  title: 'City of Manila Provincial Product Accounts, 2025', publisher: 'Philippine Statistics Authority NCR',
  url: 'https://rssoncr.psa.gov.ph/content/city-manilas-economy-grows-19-percent-2025',
};
const maya: CityHubSource = { title: 'Maya Business QR Ph features and fees', publisher: 'Maya', url: 'https://www.maya.ph/business/qr-ph' };
const cityPermit: CityHubSource = {
  title: 'Manila Bureau of Permits, Citizen’s Charter', publisher: 'City of Manila',
  url: 'https://www.manila.gov.ph/wp-content/uploads/2021/10/2021-CITIZENS-CHARTER-HANDBOOK-BOP.pdf#page=21',
};

const localSectionNames: Readonly<Record<string, string>> = {
  G: 'Wholesale and retail trade',
  K: 'Telecommunications and information services',
  L: 'Finance and insurance',
  V: 'Extraterritorial organizations',
};

export const manilaCityHub: CityHubContent = {
  id: 'manila',
  name: 'Manila',
  heading: 'Manila market-entry guide',
  description: 'Compare a digital service for merchants, a neighborhood shop and a prepared-meal business. Choose one City of Manila launch test.',
  boundary: 'The City of Manila is one local government in Metro Manila. Manila permits apply to eligible city addresses. Metro Manila (the National Capital Region) and national figures are labeled separately.',
  overview: [
    {
      title: 'City of Manila population',
      reading: 'The census counted 1,902,590 people in the City of Manila.',
      scope: 'City of Manila, people', period: 'July 1, 2024 census',
      limit: 'Check how many of the people who live, work or study near the site fit the offer.', sources: [census],
    },
    {
      title: 'City economic output',
      reading: 'The City of Manila produced an estimated ₱1.06 trillion of output at constant 2018 prices. Real GDP grew 1.9% from 2024.',
      scope: 'City of Manila, 2018 Philippine pesos and annual real growth', period: '2025, released October 6, 2026',
      limit: 'GDP measures production within the city. Estimate actual selling prices and customer volumes for your offer.', sources: [cityOutput],
    },
  ],
  industries: {
    heading: 'Philippine industry directory', classification: 'PSIC Revision 5 · 22 broad sections',
    scope: 'These are shortened names for the Philippines’ national classification. Manila’s historical establishment and output tables use the groupings stated in each release. Check the official code before applying it to an older figure or registration.',
    categories: malaysianIndustrySections.map(({ code, name }) => ({ code, name: localSectionNames[code] ?? name })),
    source: { title: 'Philippine Standard Industrial Classification Revision 5', publisher: 'Philippine Statistics Authority', url: 'https://psa.gov.ph/classification/psic' },
    directory: { title: 'Browse the City of Manila provincial accounts', url: 'https://rssoncr.psa.gov.ph/statistics/ppa' },
  },
  priorities: [
    {
      id: 'digital-services',
      title: 'Check cash and QR sales at closing',
      scope: 'Use fictional transactions to help an independent shop owner compare two ways of checking sales at the end of a shift.',
      demand: {
        title: 'Digital payments in retail',
        reading: 'Digital methods accounted for 64.7% of the number of monthly retail payment transactions in 2025, up from 57.4% in 2024.',
        scope: 'Philippines, share of payment transaction volume', period: '2025 compared with 2024',
        limit: 'This national share cannot establish a Manila shop’s payment mix or whether it will pay for reconciliation.',
        sources: [{ title: '2025 BSP Annual Report for the Filipino People, pp. 16–17', publisher: 'Bangko Sentral ng Pilipinas', url: 'https://www.bsp.gov.ph/Media_And_Research/Annual%20Report%20for%20the%20Layman/2025%20Layman%20Annual%20Report.pdf#page=18' }],
      },
      competition: {
        title: 'Compare the merchant’s existing tools',
        reading: 'The PSA table lists 316 information and communication enterprises in the city. A shop could also keep its spreadsheet and use payment notifications from Maya Business Manager.',
        scope: 'City of Manila enterprise count and a Philippine payment provider', period: '2024 enterprise table; provider checked December 2026',
        limit: 'The industry count covers more than shop software. Ask what the specific shop already uses and when it still has to reconcile by hand.',
        sources: [enterprises, { title: 'Receive QR Ph transaction notifications', publisher: 'Maya', url: 'https://businesssupport.maya.ph/s/article/How-can-I-accept-payments-using-QR-Ph-via-Maya-QR' }],
      },
      cost: {
        title: 'Estimate the cost of closing a shift',
        reading: 'Measure setup and staff minutes with the current workflow, then quote onboarding, support, and each payment integration separately.',
        scope: 'One City of Manila shop, PHP per outlet and staff minutes', period: 'Before a paid pilot',
        limit: 'Maya publishes channel-specific payment fees. Ask the merchant for its actual statement and separate payment fees from your service price.', sources: [maya],
      },
      rules: {
        title: 'Set limits on transaction records',
        reading: 'Start with synthetic transactions. Before handling identifiable records, agree on the processing purpose, retention and safeguards with the merchant under the Philippine Data Privacy Act rules.',
        scope: 'Philippines, processing or outsourcing personal data', period: 'Data Privacy Act implementing rules',
        limit: 'Confirm responsibility for each data field and whether additional requirements apply before using live records.',
        sources: [{ title: 'Implementing rules of the Data Privacy Act', publisher: 'National Privacy Commission', url: 'https://privacy.gov.ph/implementing-rules-regulations-data-privacy-act-2012/' }],
      },
      test: 'Compare three shift closes using the existing workflow and a prototype with synthetic data. Record time, errors the owner needed to resolve and whether the owner accepts a written paid-pilot offer.',
    },
    {
      id: 'retail',
      title: 'Find the household goods people buy again',
      scope: 'Offer a small range in one barangay. Track which items sell again before extending the lease.',
      demand: {
        title: 'Start with a specific catchment',
        reading: 'The census records 1,902,590 residents citywide. Identify who can reach the chosen pickup point at the time you will trade, then check the items they already buy.',
        scope: 'City of Manila, census population', period: 'July 1, 2024 census',
        limit: 'The city total is much wider than a store’s walkable catchment. Use the specific barangay and item category for the pilot.', sources: [census],
      },
      competition: {
        title: 'Existing retail and trade activity',
        reading: 'PSA lists 17,165 city enterprises in wholesale and retail trade and motor-vehicle repair, including 15,921 with one to nine employees.',
        scope: 'City of Manila, enterprises in the published broad group', period: '2024, Table 6.1e',
        limit: 'This count covers wholesalers and vehicle repair as well as retailers. Compare three shops selling the same items at the selected location.', sources: [enterprises],
      },
      cost: {
        title: 'Budget the checkout fee and local charges',
        reading: 'Maya’s public QR Ph schedule lists 1.25% for its in-store channels and 1.60% for online channels. Manila also publishes a revised business garbage collection fee schedule.',
        scope: 'Provider terms, plus City of Manila local charges', period: 'Provider schedule checked December 2026; Manila Ordinance 9151 dated December 2025',
        limit: 'Confirm the merchant agreement and current City assessment. Add replenishment, spoilage, shrinkage and the quoted stall or shop cost.',
        sources: [maya, { title: 'Ordinance 9151, revised garbage collection fees', publisher: 'City Council of Manila', url: 'https://citycouncilofmanila.com.ph/city_ordinances/ordinance-no-9151-2/' }],
      },
      rules: {
        title: 'Check the site and foreign retail rules',
        reading: 'Verify the City of Manila permit for the activity and address. Foreign retailers should check RA 11595, which sets a ₱25 million minimum paid-up capital and other qualification conditions.',
        scope: 'City of Manila premises and Philippine foreign-retail law', period: 'Manila Citizen’s Charter and RA 11595',
        limit: 'The law adds a separate rule for multiple physical stores. Confirm ownership, activity and any exception before accepting premises or inventory commitments.',
        sources: [cityPermit, { title: 'Retail Trade Liberalization Act amendment, RA 11595', publisher: 'Republic of the Philippines', url: 'https://www.lawphil.net/statutes/repacts/ra2021/ra_11595_2021.html' }],
      },
      test: 'Compare like-for-like basket prices at three stores and record pickup access and stockouts. Once permitted, use a short sales window for one small assortment. Track paid orders, returns, basket margin and repeat sales before extending the lease.',
    },
    {
      id: 'food-service',
      title: 'Take lunch preorders near workplaces',
      scope: 'Try one weekday lunch menu near a workplace cluster using an appropriately permitted kitchen.',
      demand: {
        title: 'Formal food and lodging sales near Manila',
        reading: 'The PSA business survey estimates ₱392.58 billion in total formal accommodation and food-service revenue across Metro Manila.',
        scope: 'National Capital Region, current PHP, formal accommodation and food service', period: '2024 survey reference year',
        limit: 'The figure includes lodging and all other NCR cities. Use actual rival menu prices and observed orders for the lunch delivery area.',
        sources: [{ title: '2024 accommodation and food service business survey, Table 3', publisher: 'Philippine Statistics Authority', url: 'https://psa.gov.ph/content/2024-annual-survey-philippine-business-and-industry-aspbi-accommodation-and-food-service' }],
      },
      competition: {
        title: 'City businesses and delivery alternatives',
        reading: 'PSA lists 5,107 city enterprises in accommodation and food service. GrabFood also gives participating merchants a marketplace channel.',
        scope: 'City of Manila enterprise count and a Philippine marketplace', period: '2024 enterprise table; provider checked December 2026',
        limit: 'The count includes accommodation. Compare actual nearby kitchens serving the same lunch period, including delivery fees and available portions.',
        sources: [enterprises, { title: 'GrabFood merchant partner information', publisher: 'Grab Philippines', url: 'https://www.grab.com/ph/merchant/food/' }],
      },
      cost: {
        title: 'Price labor for the actual format',
        reading: 'NCR Wage Order 28 lists ₱755 daily for general non-agriculture and ₱718 for service or retail establishments with 15 employees or fewer.',
        scope: 'National Capital Region, PHP daily basic minimum wage', period: 'Effective September 26, 2026, per the wage board',
        limit: 'Check the applicable category and latest wage-board notices before hiring. Budget actual shift costs, statutory benefits, kitchen time, ingredients, packaging and marketplace fees.',
        sources: [{ title: 'NCR daily minimum wage rates and wage orders', publisher: 'National Wages and Productivity Commission', url: 'https://nwpc.dole.gov.ph/ncr/' }],
      },
      rules: {
        title: 'Confirm sanitation and the selling arrangement',
        reading: 'The Sanitation Code requires a sanitary permit from the local health office for food establishments. Verify with Manila whether the proposed kitchen, delivery arrangement and food handlers are covered.',
        scope: 'Philippines food-establishment rule and City of Manila permit process', period: 'PD 856, Chapter III, and local permit guidance',
        limit: 'A host venue’s permit may cover a different operator, activity or premises. Confirm the arrangement before accepting orders.',
        sources: [{ title: 'Code on Sanitation, PD 856, sections 14–15', publisher: 'Republic of the Philippines', url: 'https://www.lawphil.net/statutes/presdecs/pd1975/pd_856_1975.html' }, cityPermit],
      },
      test: 'Through a confirmed permitted kitchen, cap portions and take paid lunch preorders for two service windows. Compare meal contribution after ingredients, labor, packaging and fees. Count waste and orders from returning buyers.',
    },
  ],
  phases: [
    { day: 30, title: 'Choose a Manila barangay and one buyer', action: 'Map the service address and sample three alternatives during the intended buying window. Write down who paid, what they chose and the price.', outcome: 'One buyer type and a price or workflow baseline for the chosen area.' },
    { day: 60, title: 'Confirm costs and permission to operate', action: 'Check the city permit and national registrations for your entity. Obtain real supplier, labor and premises quotes before running a short paid test.', outcome: 'A permitted pilot, an itemized budget and a record of offers and purchases.' },
    { day: 90, title: 'Review paid results and repeat purchases', action: 'Compare measured payment, margin and repeat purchases with your starting targets. Book a second small test, change the offer or stop before new fixed costs.', outcome: 'A written decision tied to the results and the next cost commitment.' },
  ],
  links: [
    { title: 'Check the full City of Manila launch route', url: '/#/city/manila/launch-path' },
    { title: 'Open Manila’s globe guide', url: '/#/city/manila' },
    { title: 'PSIC Revision 5 adoption guidance', url: 'https://psa.gov.ph/system/files/psa-board/MC-2026-08.pdf' },
    { title: 'PSA data reuse terms', url: 'https://psa.gov.ph/terms-of-use' },
  ],
};
