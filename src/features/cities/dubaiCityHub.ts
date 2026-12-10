import type { CityHubContent, CityHubEvidence, CityHubSource } from './cityHubTypes.ts';

const population = { title: 'Dubai in figures, quarterly population', publisher: 'Dubai Data and Statistics Establishment', url: 'https://www.dsc.gov.ae/ar-ae/pages/dubainfigure-details.aspx' };
const nationalAccounts = { title: 'Dubai GDP, H1 2026', publisher: 'Dubai Public Debt Management Office', url: 'https://dmo.dof.gov.ae/en/news-and-publications/latest-press-releases/dubais-gdp-reaches-aed473-billion-129-billion-in-h1-2026/' };
const visitorBrief = { title: 'November 2026 city briefing and October arrivals', publisher: 'Dubai Department of Economy and Tourism', url: 'https://www.dubaidet.gov.ae/en/newsroom/press-releases/det-city-briefing-2026' };
const venueDemand = { title: 'Dubai tourism performance through August 2026', publisher: 'Dubai Department of Economy and Tourism', url: 'https://www.dubaidet.gov.ae/en/newsroom/press-releases/dubai-tourism-sector-september-2026' };
const digitalChamber = { title: '2025 digital startup programme results', publisher: 'Dubai Chambers', url: 'https://www.dubaichambers.com/documents/20119/0/DC%2BAR%2B2025%2B-%2BEnglish%2B1.pdf/bf2038f4-6774-354f-5305-b26261068d82?t=1777356463009#page=30' };
const odooPartners = { title: 'Implementation partner directory, UAE', publisher: 'Odoo', url: 'https://www.odoo.com/partners/country/united-arab-emirates-2' };
const chamberTrade = { title: 'Activities reported by new member companies in 2025', publisher: 'Dubai Chambers', url: 'https://www.dubaichambers.com/en/w/indian-businesses-top-list-of-foreign-new-companies-joining-dubai-chamber-of-commerce-during-2025-with-more-than-18-000-companies-registered-reflecting-11-growth' };
const license = { title: 'Dubai mainland business licence and fees', publisher: 'Invest in Dubai', url: 'https://app.invest.dubai.ae/kb/KA-09400' };
const activities = { title: 'Search business activities', publisher: 'Invest in Dubai', url: 'https://app.invest.dubai.ae/search-business-activities' };
const privacy = { title: 'Federal and DIFC data protection laws', publisher: 'UAE Government', url: 'https://u.ae/en/about-the-uae/digital-uae/data/data-protection-laws' };
const commerce = { title: 'Modern Technology-Based Trade and eCommerce licences', publisher: 'UAE Government', url: 'https://u.ae/en/information-and-services/business/ecommerce' };
const consumerLaw = { title: 'UAE consumer protection and Arabic product terms', publisher: 'UAE Government', url: 'https://u.ae/en/information-and-services/justice-safety-and-the-law/consumer-protection' };
const tax = { title: 'Register for VAT', publisher: 'Federal Tax Authority', url: 'https://www.tax.gov.ae/en/taxes/Vat/vat.topics/registration.for.vat.aspx' };
const paymentFees = { title: 'Standard UAE payment fees', publisher: 'Stripe', url: 'https://stripe.com/ae/pricing' };
const grocery = { title: 'Spinneys Business Bay delivery menu', publisher: 'Deliveroo', url: 'https://deliveroo.ae/en/menu/dubai/downtown-canal/spinneys-business-bay' };
const businessBayDelivery = { title: 'Business Bay grocery and restaurant options', publisher: 'Deliveroo', url: 'https://deliveroo.ae/en/restaurants/dubai/dubai-business-bay' };
const businessBayLunch = { title: 'Business Bay food delivery offers', publisher: 'Talabat', url: 'https://www.talabat.com/uae/restaurants/1252/business-bay' };
const emiratisationPay = { title: 'Private-sector minimum pay for Emirati nationals', publisher: 'Ministry of Human Resources and Emiratisation', url: 'https://www.mohre.gov.ae/ar/media-center/news/31/12/2025/mohre-raises-minimum-wage-for-emiratis-in-the-private-sector-to-aed-6000-per-month-effective-1' };
const wagePayments = { title: 'Wage Protection System and ministerial decisions', publisher: 'Ministry of Human Resources and Emiratisation', url: 'https://mohre.gov.ae/en/guidance-and-awareness-portal-new/wages-protection-system' };
const foodCode = { title: 'Food Code and requirements by activity', publisher: 'Dubai Municipality', url: 'https://www.dm.gov.ae/municipality-business/food-traders-establishments/' };
const premises = { title: 'Layout assessment and food establishment services', publisher: 'Dubai Municipality', url: 'https://www.dm.gov.ae/municipality-business/food-safety-department-2/important-information-to-food-establishment/' };
const classification = { title: 'ISIC Rev. 4 structure', publisher: 'United Nations Statistics Division', url: 'https://unstats.un.org/unsd/classifications/Econ/Structure/Detail/EN/27/27' };

const sectors = [
  'Agriculture, forestry and fishing', 'Mining and quarrying', 'Manufacturing',
  'Electricity, gas, steam and air conditioning', 'Water, sewerage, waste and remediation',
  'Construction', 'Wholesale, retail and vehicle repair', 'Transportation and storage',
  'Accommodation and food service', 'Information and communication', 'Finance and insurance',
  'Real estate', 'Professional, scientific and technical services', 'Administrative and support services',
  'Public administration and defence', 'Education', 'Health and social work', 'Arts, entertainment and recreation',
  'Other services', 'Household employment and own-use production', 'Extraterritorial organizations',
];

function evidence(title: string, reading: string, scope: string, period: string, limit: string, ...sources: CityHubSource[]): CityHubEvidence {
  return { title, reading, scope, period, limit, sources };
}

export const dubaiCityHub = {
  id: 'dubai',
  name: 'Dubai',
  heading: 'Dubai market-entry guide',
  description: 'Size up a Dubai launch, compare alternatives in one district, and decide what to test before you take on a lease or licences.',
  boundary: 'Economic, resident and tourism figures cover the Emirate of Dubai unless a smaller area is named. Dubai mainland, individual free zones and UAE federal rules may affect the same launch in different ways.',
  overview: [
    evidence('Dubai residents and peak-hour population',
      'Dubai reported about 4.471 million residents and 6.217 million people active at peak hours.',
      'Emirate of Dubai, two separate statistical counts', 'Q3 2025, rounded to thousands',
      'The peak-hour count includes people coming from elsewhere. Use a catchment, postcode-equivalent address or building list for a launch.', population),
    evidence('Real and nominal growth diverged',
      'The emirate reported about AED 473 billion in real value added, down 2.3% year over year. GDP at current prices was about AED 505 billion, up 0.2%.',
      'Emirate of Dubai, gross domestic product', 'H1 2026 against H1 2025, published October 18, 2026',
      'Aggregate value added is a comparison across industries. Customer spending, purchase volumes and opportunities for a single firm need their own evidence.', nationalAccounts),
  ],
  industries: {
    heading: 'Dubai industry directory', classification: 'ISIC Revision 4 · 21 broad sections',
    source: classification,
    directory: { title: 'Find a Dubai business activity and the exact licence code', url: activities.url },
    categories: sectors.map((name, index) => ({ code: String.fromCharCode(65 + index), name })),
    scope: 'The international sections organize market research. Use the Invest in Dubai activity lookup and the responsible authority to confirm the local licence code and approvals.',
  },
  priorities: [
    {
      id: 'digital-services', title: 'Inventory and returns for independent retailers', scope: 'Start with independent retailers in Business Bay selling online and in store.',
      demand: evidence('Information and communication activity grew',
        'Information and communication generated about AED 24.7 billion in H1 real value added, up 2.7% year over year.',
        'Emirate of Dubai, information and communication sector', 'H1 2026, at constant prices',
        'The category includes telecommunications. It cannot estimate merchants’ spending on stock reconciliation or returns software.', nationalAccounts),
      competition: evidence('ERP partners and a growing startup pipeline',
        'Odoo lists UAE implementation partners including Oakland and Plementus with wholesale or retail references. Dubai Chamber supported 1,690 digital startups to establish or expand in 2025.',
        'Named UAE vendor options and Dubai Chamber’s own startup participants', 'Directory reviewed December 2026; programme calendar year 2025',
        'The two measures overlap in unknown ways. Partner references and programme participation cannot establish market share or the number of Dubai retail integrators.', odooPartners, digitalChamber),
      cost: evidence('Request the complete mainland activity quote',
        'Dubai’s standard mainland licence fee varies by legal form, licence type and selected activities. The standard licence is valid for one year.',
        'Dubai mainland business licence', 'Invest in Dubai service guidance published June 2026',
        'Ask for an itemized annual fee and budget separately for implementation, support, staff, permits and premises.', license),
      rules: evidence('Confirm activity and data jurisdiction',
        'Identify the exact service activity and data role before processing real customer records. Dubai mainland firms should review the UAE federal personal-data law, while a DIFC establishment may fall under the DIFC data-protection regime.',
        'Dubai mainland activity codes, UAE federal privacy and DIFC-specific law', 'Government guidance reviewed December 2026',
        'Outcomes depend on establishment, role and data flows. Use test data until the client has reviewed the actual arrangement.', activities, privacy),
      test: 'Inspect the returns workflow with eight merchants. Measure time and error rate on one synthetic week of transactions, then seek two paid one-store pilots with an agreed saving per week.',
    },
    {
      id: 'retail', title: 'Preorder a compact convenience basket', scope: 'Start with a few buildings along the Dubai Canal in Business Bay.',
      demand: evidence('Trade volume fell despite nominal growth',
        'Wholesale and retail trade generated AED 96.9 billion in real value added, down 6% year over year. The sector grew 2% at current prices.',
        'Emirate of Dubai, combined wholesale and retail trade', 'H1 2026 versus H1 2025',
        'Industry value added includes wholesale and is separate from grocery purchases. Estimate frequency, substitutions and price tolerance in the exact blocks you can reach.', nationalAccounts),
      competition: evidence('Business Bay already has grocery choices',
        'Spinneys and Carrefour Market appear as delivery alternatives serving Business Bay. Wholesale and retail trade represented 34.5% of activity reported by new Dubai Chamber of Commerce members in 2025.',
        'Named Business Bay delivery listings and emirate-wide chamber-member activity', 'Listings reviewed December 2026; 2025 chamber cohort',
        'Delivery listings depend on address and time. The chamber share is of activity among new members, so it cannot give storefront counts or prove competition in a specific basket.', grocery, businessBayDelivery, chamberTrade),
      cost: evidence('A fixed card fee matters on small baskets',
        'Stripe lists 2.9% plus AED 1 for a successful UAE domestic-card transaction on its standard plan. That is AED 2.16 on an AED 40 purchase before any other costs.',
        'One publicly priced UAE processor and a worked example', 'Price checked December 2026',
        'Compare processor eligibility, platform charges, packaging, pickup labor, stock loss, refunds and applicable taxes separately.', paymentFees),
      rules: evidence('Verify online trading, disclosures and VAT',
        'Check that the seller’s activity covers online sales. UAE guidance covers Arabic product and contract information, invoices, and a mandatory AED 375,000 VAT threshold for covered UAE-based taxable supplies and imports.',
        'Dubai mainland licensing and UAE federal online commerce, consumer and VAT rules', 'Official guidance reviewed December 2026',
        'Check the exact goods, tax period and entity status. The ordinary AED 375,000 threshold has different treatment for some nonresident businesses.', activities, commerce, consumerLaw, tax),
      test: 'Use a properly licensed merchant for two preorder windows. Compare ten staple prices against local delivery alternatives and record conversion, substitutions and contribution per order before adding inventory.',
    },
    {
      id: 'food-service', title: 'Preordered weekday lunch', scope: 'Test delivery or pickup from a licensed kitchen serving offices in Business Bay.',
      demand: evidence('Visitor activity changed substantially through 2026',
        'Dubai reported about 1.15 million international overnight visitors in October and 9.68 million from January to October. Hotel occupancy rose from 36% in March to 66% in August.',
        'Dubai overnight visitor estimates and reported hotel occupancy, measured separately', '2026, latest cited visitor briefing November 24',
        'Visitor counts and occupancy do not directly measure office lunch demand. Observe office schedules, building access and purchasing behavior at your proposed handoff point.', visitorBrief, venueDemand),
      competition: evidence('Lunch competitors are visible at the delivery address',
        'Talabat lists Kamat and Gazebo serving Business Bay. Several listings advertise AED 20 order minimums, creating a comparison point for solo orders.',
        'Business Bay directory for a single delivery marketplace', 'Offer snapshot reviewed December 2026',
        'Confirm at the exact tower and time of day. Minimum-order figures are neither menu prices nor platform commission.', businessBayLunch),
      cost: evidence('Build a role-based staffing budget',
        'MOHRE raised minimum private-sector pay for Emirati nationals to AED 6,000 per month from January 1, 2026. Check the applicable Wage Protection System obligations and obtain role-specific kitchen and delivery quotes.',
        'UAE private sector, Emirati-national wage rule and WPS', '2026 policy and ministry guidance',
        'The AED 6,000 figure is scoped to Emirati nationals. Your actual payroll also depends on contracts, staffing pattern and applicable employment costs.', emiratisationPay, wagePayments),
      rules: evidence('Confirm the kitchen and delivery scope',
        'Dubai Municipality publishes food activity requirements, the Food Code and a layout-assessment service. Confirm that the host kitchen’s approvals cover the proposed cooking, packaging and delivery before taking orders.',
        'Dubai food establishments and proposed service activity', 'Municipal guidance reviewed December 2026',
        'An existing kitchen licence may have limits. Match the actual premises, food-handling workflow and delivery arrangements to the authority’s requirements.', foodCode, premises),
      test: 'Use a licensed kitchen to run two weekday pilots at one office tower. Record prepaid orders, dispatch timing, temperature controls, repeat sales and margin after packaging and delivery.',
    },
  ],
  phases: [
    { day: 30, title: 'Choose your buyers and activity', action: 'Pick one offer and one Business Bay catchment. Interview buyers and confirm mainland or free-zone scope, exact activity and quotes before taking payments.', outcome: 'One buyer group, a cost ceiling and a verified licensing route.' },
    { day: 60, title: 'Run a tightly scoped paid test', action: 'Apply the relevant approvals, use one local partner, and compare buyer response, contribution and operating problems against your initial thresholds.', outcome: 'A measured pilot and a clear account of who paid and why.' },
    { day: 90, title: 'Decide whether to expand', action: 'Check repeat demand and fully loaded costs against the pilot. Expand to one adjoining district only if the activity permissions and unit economics support it.', outcome: 'A documented decision to expand, change the offer or stop.' },
  ],
  links: [
    { title: 'Browse Dubai economy and tourism reports', url: 'https://www.dubaidet.gov.ae/en/research-and-insights' },
    { title: 'Check business licence fees directly', url: license.url },
    { title: 'Look up a Dubai business activity', url: activities.url },
    { title: 'Find market-entry support at Dubai Chambers', url: 'https://www.dubaichambers.com/en/web/dubai-chamber-of-digital-economy/home' },
  ],
} satisfies CityHubContent;
