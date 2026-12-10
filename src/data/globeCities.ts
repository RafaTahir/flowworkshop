/**
 * A curated research directory, not a city ranking or investment recommendation.
 * Industries are suggested research lenses, not measured local strengths.
 * Coordinates are approximate city centres; IANA zones supply local clock rules.
 * Sources point to official government, statistical or investment-support portals.
 * Selected setup/city links were checked on 2026-11-06, but not every page was
 * retrievable. No claim is made that linked guidance is complete or current.
 * Verify dates, geographic boundaries, eligibility and address-specific rules.
 */

export type GlobeRegion =
  | 'Americas'
  | 'Europe'
  | 'Africa'
  | 'Middle East'
  | 'Asia'
  | 'Oceania';

export interface GlobeCitySource {
  label: string;
  url: string;
  scope: string;
}

export interface GlobeCity {
  id: string;
  name: string;
  country: string;
  /** Existing six-market guide ID, when a deeper SEA guide is available. */
  countryId?: string;
  region: GlobeRegion;
  lat: number;
  lng: number;
  timezone: string;
  tagline: string;
  /** Research themes only. These do not imply a ranking or proven demand. */
  industries: readonly [string, string, string];
  sources: readonly GlobeCitySource[];
  /** Questions to investigate, not a definitive legal launch checklist. */
  launchChecklist: readonly [string, string, string];
}

export const GLOBE_RESEARCH_NOTE =
  'Curated research starting points, not market rankings. Industry themes are prompts, not measured opportunities. Verify current guidance, geographic scope and requirements for your activity and address.';

const cityDirectory = [
  {
    id: 'new-york', name: 'New York City', country: 'United States', region: 'Americas',
    lat: 40.7128, lng: -74.006, timezone: 'America/New_York',
    tagline: 'Explore demand borough by borough.',
    industries: ['Business services', 'Retail & hospitality', 'Media & creative work'],
    sources: [
      { label: 'NYC Small Business Services', url: 'https://www.nyc.gov/site/sbs/businesses/start-a-business.page', scope: 'City business-starting guide; check activity-specific steps.' },
      { label: 'US Census Bureau', url: 'https://data.census.gov/', scope: 'US statistics; distinguish city, borough and metro geography.' },
      { label: 'NYC Planning', url: 'https://www.nyc.gov/site/planning/index.page', scope: 'City planning directory; investigate the specific premises.' },
    ],
    launchChecklist: [
      'Which borough and neighbourhood contain your first customers?',
      'What do actual premises, staffing and delivery quotes imply for your budget?',
      'Which city, state and federal steps fit the activity and proposed address?',
    ],
  },
  {
    id: 'san-francisco', name: 'San Francisco', country: 'United States', region: 'Americas',
    lat: 37.7749, lng: -122.4194, timezone: 'America/Los_Angeles',
    tagline: 'Separate a city launch from a Bay Area plan.',
    industries: ['Software & digital services', 'Professional services', 'Neighbourhood retail'],
    sources: [
      { label: 'San Francisco business registration', url: 'https://sftreasurer.org/register-business', scope: 'City registration information; not a complete operating-permit guide.' },
      { label: 'SF Planning small businesses', url: 'https://sfplanning.org/small-businesses', scope: 'Planning and premises questions within San Francisco.' },
      { label: 'US Census Bureau', url: 'https://data.census.gov/', scope: 'US statistics; keep San Francisco separate from wider Bay Area totals.' },
    ],
    launchChecklist: [
      'Are you serving San Francisco customers or a wider Bay Area catchment?',
      'Does the proposed site support the intended use and operating hours?',
      'Which registrations, permits and current costs apply to the business model?',
    ],
  },
  {
    id: 'toronto', name: 'Toronto', country: 'Canada', region: 'Americas',
    lat: 43.6532, lng: -79.3832, timezone: 'America/Toronto',
    tagline: 'Map the city separately from the GTA.',
    industries: ['Business services', 'Food & hospitality', 'Digital products'],
    sources: [
      { label: 'Toronto new businesses & startups', url: 'https://www.toronto.ca/business-economy/new-businesses-startups/', scope: 'City starting-business, support and licensing directory.' },
      { label: 'Toronto licences & permits', url: 'https://www.toronto.ca/business-economy/new-businesses-startups/business-regulations/', scope: 'Local operating questions; verify the activity and address.' },
      { label: 'Statistics Canada', url: 'https://www.statcan.gc.ca/', scope: 'National statistics; check city versus metropolitan boundaries.' },
    ],
    launchChecklist: [
      'Is your target catchment Toronto itself or the Greater Toronto Area?',
      'Which neighbourhood, transit access and premises costs fit your customers?',
      'Which municipal, Ontario and federal registrations need separate checks?',
    ],
  },
  {
    id: 'mexico-city', name: 'Mexico City', country: 'Mexico', region: 'Americas',
    lat: 19.4326, lng: -99.1332, timezone: 'America/Mexico_City',
    tagline: 'Define the borough and customer catchment.',
    industries: ['Consumer services', 'Food & hospitality', 'Trade & distribution'],
    sources: [
      { label: 'Mexico City economic development', url: 'https://www.sedeco.cdmx.gob.mx/', scope: 'City economic-development directory; verify current support and scope.' },
      { label: 'INEGI', url: 'https://www.inegi.org.mx/', scope: 'National statistics; distinguish Mexico City from the wider metro area.' },
      { label: 'Mexico City government', url: 'https://www.cdmx.gob.mx/', scope: 'City and borough service discovery for the intended address.' },
    ],
    launchChecklist: [
      'Which alcaldía and local customer segment does your plan actually cover?',
      'What do delivery journeys, premises and supplier quotes show at that address?',
      'Which national, city and borough authorities cover the proposed activity?',
    ],
  },
  {
    id: 'sao-paulo', name: 'São Paulo', country: 'Brazil', region: 'Americas',
    lat: -23.5505, lng: -46.6333, timezone: 'America/Sao_Paulo',
    tagline: 'Distinguish municipality, metro and state.',
    industries: ['Business services', 'Consumer retail', 'Trade & logistics'],
    sources: [
      { label: 'Brazil businesses & entrepreneurship', url: 'https://www.gov.br/empresas-e-negocios/pt-br', scope: 'National business directory; Portuguese-language guidance.' },
      { label: 'São Paulo city government', url: 'https://prefeitura.sp.gov.br/', scope: 'Municipal services; not the whole state of São Paulo.' },
      { label: 'IBGE', url: 'https://www.ibge.gov.br/', scope: 'National statistics; verify municipality, metro or state coverage.' },
    ],
    launchChecklist: [
      'Are your customer estimates for the municipality, metro area or state?',
      'Which district and delivery radius fit the offer and operating budget?',
      'Which registration, tax and municipal premises questions need local advice?',
    ],
  },
  {
    id: 'london', name: 'London', country: 'United Kingdom', region: 'Europe',
    lat: 51.5074, lng: -0.1278, timezone: 'Europe/London',
    tagline: 'Connect national setup with borough-level research.',
    industries: ['Professional services', 'Creative businesses', 'Retail & hospitality'],
    sources: [
      { label: 'GOV.UK business setup', url: 'https://www.gov.uk/set-up-business', scope: 'UK business-structure guide; check the route for your circumstances.' },
      { label: 'London Datastore', url: 'https://data.london.gov.uk/', scope: 'London datasets; inspect publication dates and borough definitions.' },
      { label: 'Greater London Authority', url: 'https://www.london.gov.uk/', scope: 'London-wide directory; locate the relevant borough for local decisions.' },
    ],
    launchChecklist: [
      'Which London borough and customer segment does the initial offer serve?',
      'What do actual rent, business-rates and staffing estimates imply?',
      'Which national setup steps and borough permissions fit the intended use?',
    ],
  },
  {
    id: 'paris', name: 'Paris', country: 'France', region: 'Europe',
    lat: 48.8566, lng: 2.3522, timezone: 'Europe/Paris',
    tagline: 'Keep Paris and Île-de-France evidence distinct.',
    industries: ['Creative & design services', 'Retail & hospitality', 'Business services'],
    sources: [
      { label: 'Service Public Entreprendre', url: 'https://entreprendre.service-public.gouv.fr/', scope: 'French national business guidance; select the relevant legal structure.' },
      { label: 'City of Paris', url: 'https://www.paris.fr/', scope: 'Municipal services and local premises enquiries.' },
      { label: 'INSEE', url: 'https://www.insee.fr/', scope: 'French statistics; distinguish Paris from Île-de-France.' },
    ],
    launchChecklist: [
      'Is the first customer catchment one arrondissement, Paris or the wider region?',
      'Which premises, language and supplier requirements need testing locally?',
      'Which national registration and municipal activity rules fit the proposal?',
    ],
  },
  {
    id: 'berlin', name: 'Berlin', country: 'Germany', region: 'Europe',
    lat: 52.52, lng: 13.405, timezone: 'Europe/Berlin',
    tagline: 'Explore the district behind the city-wide story.',
    industries: ['Digital products', 'Creative services', 'Local hospitality'],
    sources: [
      { label: 'Berlin Partner business services', url: 'https://www.berlin-partner.de/en/business-services', scope: 'Business-location and investment support; not the registration authority.' },
      { label: 'Berlin service portal', url: 'https://service.berlin.de/', scope: 'City administrative services; verify the responsible district and procedure.' },
      { label: 'Berlin-Brandenburg statistics', url: 'https://www.statistik-berlin-brandenburg.de/', scope: 'Regional statistics; distinguish Berlin from Brandenburg.' },
    ],
    launchChecklist: [
      'Which district and customer community would you serve first?',
      'What do local premises, staffing and service quotes show about costs?',
      'Which entity, trade-registration and address-specific routes apply?',
    ],
  },
  {
    id: 'lagos', name: 'Lagos', country: 'Nigeria', region: 'Africa',
    lat: 6.5244, lng: 3.3792, timezone: 'Africa/Lagos',
    tagline: 'Define the catchment within a wider urban area.',
    industries: ['Consumer services', 'Digital commerce', 'Trade & distribution'],
    sources: [
      { label: 'Corporate Affairs Commission', url: 'https://www.cac.gov.ng/', scope: 'Nigeria-wide business registry; separate registration from operating licences.' },
      { label: 'Lagos State government', url: 'https://lagosstate.gov.ng/', scope: 'State services; confirm the relevant local government area.' },
      { label: 'National Bureau of Statistics', url: 'https://www.nigerianstat.gov.ng/', scope: 'National and subnational statistics; verify Lagos geography and period.' },
    ],
    launchChecklist: [
      'Which local government area and customer journeys define your catchment?',
      'What do site-specific power, connectivity and delivery quotes show?',
      'Which federal, state and local operating questions need confirmation?',
    ],
  },
  {
    id: 'nairobi', name: 'Nairobi', country: 'Kenya', region: 'Africa',
    lat: -1.2921, lng: 36.8219, timezone: 'Africa/Nairobi',
    tagline: 'Match the address to county-level research.',
    industries: ['Business services', 'Digital commerce', 'Trade & logistics'],
    sources: [
      { label: 'Kenya Business Registration Service', url: 'https://brs.go.ke/', scope: 'National business registration directory; check the appropriate structure.' },
      { label: 'Nairobi City County', url: 'https://nairobi.go.ke/', scope: 'County service discovery; verify the proposed address and activity.' },
      { label: 'Kenya National Bureau of Statistics', url: 'https://www.knbs.or.ke/', scope: 'National statistics; distinguish county figures from wider metro demand.' },
    ],
    launchChecklist: [
      'Is your intended operating address inside Nairobi City County?',
      'Which customer interviews and premises quotes support the launch budget?',
      'Which national registration and county operating steps fit the activity?',
    ],
  },
  {
    id: 'cape-town', name: 'Cape Town', country: 'South Africa', region: 'Africa',
    lat: -33.9249, lng: 18.4241, timezone: 'Africa/Johannesburg',
    tagline: 'Research the metro, the neighbourhood and the site.',
    industries: ['Visitor services', 'Creative & digital work', 'Neighbourhood retail'],
    sources: [
      { label: 'CIPC enterprise registration', url: 'https://www.cipc.co.za/?page_id=149', scope: 'South African entity-registration routes; check the intended structure.' },
      { label: 'City of Cape Town', url: 'https://www.capetown.gov.za/', scope: 'Municipal services, planning and business directory.' },
      { label: 'Statistics South Africa', url: 'https://www.statssa.gov.za/', scope: 'National statistics; distinguish metro and Western Cape coverage.' },
    ],
    launchChecklist: [
      'Which neighbourhood and resident or visitor segment will you test first?',
      'What do the site, seasonal demand and utility arrangements imply for costs?',
      'Which national registration and municipal land-use or activity checks apply?',
    ],
  },
  {
    id: 'dubai', name: 'Dubai', country: 'United Arab Emirates', region: 'Middle East',
    lat: 25.2048, lng: 55.2708, timezone: 'Asia/Dubai',
    tagline: 'Start with the activity and setup jurisdiction.',
    industries: ['Trade & logistics', 'Business services', 'Retail & hospitality'],
    sources: [
      { label: 'Invest in Dubai business setup', url: 'https://www.investindubai.gov.ae/en/business-setup', scope: 'Dubai mainland and free-zone setup directory; compare relevant routes.' },
      { label: 'Dubai government', url: 'https://www.dubai.ae/', scope: 'Emirate service directory; confirm the responsible authority.' },
      { label: 'UAE government business guidance', url: 'https://u.ae/en/information-and-services/business', scope: 'Federal overview; not a substitute for the chosen licensing authority.' },
    ],
    launchChecklist: [
      'What exact activity and customer geography will the business serve?',
      'Which mainland or free-zone route should you compare for that model?',
      'What are the current licence, premises, staffing and renewal costs?',
    ],
  },
  {
    id: 'mumbai', name: 'Mumbai', country: 'India', region: 'Asia',
    lat: 19.076, lng: 72.8777, timezone: 'Asia/Kolkata',
    tagline: 'Separate the city address from the wider region.',
    industries: ['Business services', 'Media & creative work', 'Consumer retail'],
    sources: [
      { label: 'Ministry of Corporate Affairs', url: 'https://www.mca.gov.in/', scope: 'India-wide corporate affairs; confirm the route for the legal structure.' },
      { label: 'Brihanmumbai Municipal Corporation', url: 'https://portal.mcgm.gov.in/irj/portal/anonymous', scope: 'Municipal service directory; not the entire Mumbai Metropolitan Region.' },
      { label: 'Ministry of Statistics', url: 'https://www.mospi.gov.in/', scope: 'National statistics directory; check whether the needed local data exists.' },
    ],
    launchChecklist: [
      'Is the proposed address within Mumbai municipal jurisdiction or elsewhere?',
      'Which customer catchment and actual rent or transport quotes fit the model?',
      'Which national, Maharashtra and local activity registrations need checking?',
    ],
  },
  {
    id: 'bangkok', name: 'Bangkok', country: 'Thailand', countryId: 'thailand', region: 'Asia',
    lat: 13.7563, lng: 100.5018, timezone: 'Asia/Bangkok',
    tagline: 'Build a district-level customer and premises plan.',
    industries: ['Food & hospitality', 'Consumer services', 'Trade & distribution'],
    sources: [
      { label: 'Thailand Board of Investment', url: 'https://www.boi.go.th/', scope: 'National investment enquiries; not a complete business-registration route.' },
      { label: 'National Statistical Office', url: 'https://www.nso.go.th/', scope: 'Thailand statistics; verify Bangkok and district coverage.' },
      { label: 'Bangkok city portal', url: 'https://www.bangkok.go.th/', scope: 'City and district-office discovery for the actual address.' },
    ],
    launchChecklist: [
      'Which Bangkok district contains the customers you can reach first?',
      'Does the proposed address support the activity, hours and delivery model?',
      'Which ownership, registration and local-office questions apply to your plan?',
    ],
  },
  {
    id: 'kuala-lumpur', name: 'Kuala Lumpur', country: 'Malaysia', countryId: 'malaysia', region: 'Asia',
    lat: 3.139, lng: 101.6869, timezone: 'Asia/Kuala_Lumpur',
    tagline: 'Keep Kuala Lumpur separate from the Klang Valley.',
    industries: ['Business services', 'Consumer retail', 'Food & hospitality'],
    sources: [
      { label: 'Malaysian Investment Development Authority', url: 'https://www.mida.gov.my/', scope: 'National investment guidance; confirm entity-registration routes separately.' },
      { label: 'Department of Statistics Malaysia', url: 'https://www.dosm.gov.my/', scope: 'Malaysia statistics; distinguish Kuala Lumpur from the Klang Valley.' },
      { label: 'Kuala Lumpur City Hall', url: 'https://www.dbkl.gov.my/', scope: 'DBKL services for addresses within its jurisdiction.' },
    ],
    launchChecklist: [
      'Are the target customers in Kuala Lumpur itself or the wider Klang Valley?',
      'Does DBKL cover the exact address you are evaluating?',
      'Which national setup and local premises questions fit your business activity?',
    ],
  },
  {
    id: 'singapore', name: 'Singapore', country: 'Singapore', countryId: 'singapore', region: 'Asia',
    lat: 1.3521, lng: 103.8198, timezone: 'Asia/Singapore',
    tagline: 'Connect entity setup with a precise local catchment.',
    industries: ['Business services', 'Trade & logistics', 'Food & hospitality'],
    sources: [
      { label: 'ACRA business registration', url: 'https://www.acra.gov.sg/register/business/', scope: 'Singapore entity-registration guidance; check structure and eligibility.' },
      { label: 'Singapore Department of Statistics', url: 'https://www.singstat.gov.sg/', scope: 'National and area statistics; verify dataset definitions and dates.' },
      { label: 'Urban Redevelopment Authority', url: 'https://www.ura.gov.sg/', scope: 'Planning and premises-use research; inspect the actual address.' },
    ],
    launchChecklist: [
      'Which customer segment and neighbourhood would you validate first?',
      'Does the intended premises use fit the proposed activity?',
      'Which ACRA structure, eligibility and separate activity-licensing checks apply?',
    ],
  },
  {
    id: 'jakarta', name: 'Jakarta', country: 'Indonesia', countryId: 'indonesia', region: 'Asia',
    lat: -6.2088, lng: 106.8456, timezone: 'Asia/Jakarta',
    tagline: 'Distinguish Jakarta from the wider commuter region.',
    industries: ['Consumer services', 'Digital commerce', 'Trade & logistics'],
    sources: [
      { label: 'OSS business portal', url: 'https://oss.go.id/', scope: 'National business-licensing portal; check activity and ownership route.' },
      { label: 'Statistics Indonesia', url: 'https://www.bps.go.id/', scope: 'National statistics; separate Jakarta-province and Greater Jakarta figures.' },
      { label: 'Jakarta government portal', url: 'https://www.jakarta.go.id/', scope: 'Local-office discovery; confirm the operating address and jurisdiction.' },
    ],
    launchChecklist: [
      'Does your customer evidence cover Jakarta province or Greater Jakarta?',
      'What do real premises and delivery-route quotes show for the proposed site?',
      'Which OSS activity route and Jakarta address-specific steps need verification?',
    ],
  },
  {
    id: 'manila', name: 'Manila', country: 'Philippines', countryId: 'philippines', region: 'Asia',
    lat: 14.5995, lng: 120.9842, timezone: 'Asia/Manila',
    tagline: 'Start with the City of Manila, not all Metro Manila.',
    industries: ['Consumer services', 'Food & hospitality', 'Trade & distribution'],
    sources: [
      { label: 'Department of Trade and Industry', url: 'https://www.dti.gov.ph/', scope: 'National business guidance; the registration body depends on structure.' },
      { label: 'Philippine Statistics Authority', url: 'https://psa.gov.ph/', scope: 'National statistics; distinguish City of Manila from Metro Manila.' },
      { label: 'City of Manila portal', url: 'https://manila.gov.ph/', scope: 'City services for a confirmed City of Manila address.' },
    ],
    launchChecklist: [
      'Is the intended address in the City of Manila or another Metro Manila city?',
      'Which local customer interviews and site quotes support the business model?',
      'Which entity-registration body and city-specific operating steps apply?',
    ],
  },
  {
    id: 'ho-chi-minh-city', name: 'Ho Chi Minh City', country: 'Vietnam', countryId: 'vietnam', region: 'Asia',
    lat: 10.8231, lng: 106.6297, timezone: 'Asia/Ho_Chi_Minh',
    tagline: 'Check current boundaries before comparing evidence.',
    industries: ['Consumer retail', 'Business services', 'Trade & distribution'],
    sources: [
      { label: 'National Business Registration Portal', url: 'https://dangkykinhdoanh.gov.vn/', scope: 'Vietnam registration directory; confirm current entity and ownership routes.' },
      { label: 'Vietnam statistics portal', url: 'https://www.gso.gov.vn/', scope: 'National statistics directory; check dates and current geographic definitions.' },
      { label: 'Ho Chi Minh City portal', url: 'https://hochiminhcity.gov.vn/', scope: 'City administration; confirm current jurisdiction for the intended address.' },
    ],
    launchChecklist: [
      'Which boundary and observation period does your customer dataset use?',
      'Which current local authority covers the intended premises?',
      'Which registration and activity-specific steps apply under current guidance?',
    ],
  },
  {
    id: 'shanghai', name: 'Shanghai', country: 'China', region: 'Asia',
    lat: 31.2304, lng: 121.4737, timezone: 'Asia/Shanghai',
    tagline: 'Research the district and intended business activity.',
    industries: ['Business services', 'Consumer retail', 'Trade & logistics'],
    sources: [
      { label: 'International Services Shanghai', url: 'https://english.shanghai.gov.cn/', scope: 'Municipal business and service directory; verify activity and ownership scope.' },
      { label: 'National Bureau of Statistics of China', url: 'https://www.stats.gov.cn/english/', scope: 'National statistics; select appropriate Shanghai and district evidence.' },
      { label: 'Ministry of Commerce', url: 'https://english.mofcom.gov.cn/', scope: 'National commerce information; confirm current rules for the intended activity.' },
    ],
    launchChecklist: [
      'Which Shanghai district and customer segment will you investigate first?',
      'What do local premises, staffing and distribution quotes imply for your plan?',
      'Which ownership, activity and local setup questions need specialist confirmation?',
    ],
  },
  {
    id: 'seoul', name: 'Seoul', country: 'South Korea', region: 'Asia',
    lat: 37.5665, lng: 126.978, timezone: 'Asia/Seoul',
    tagline: 'Compare district demand with national setup guidance.',
    industries: ['Digital products', 'Consumer brands', 'Creative services'],
    sources: [
      { label: 'Invest KOREA', url: 'https://www.investkorea.org/ik-en/index.do', scope: 'National investment support; verify eligibility and the relevant setup route.' },
      { label: 'Seoul Metropolitan Government', url: 'https://english.seoul.go.kr/', scope: 'Municipal services and district discovery; not all of the capital region.' },
      { label: 'Korean Statistical Information Service', url: 'https://kosis.kr/eng/', scope: 'National statistics; distinguish Seoul from the wider capital area.' },
    ],
    launchChecklist: [
      'Are the target customers in Seoul or the wider capital region?',
      'Which district, language requirements and supplier relationships fit the offer?',
      'Which national registration and district-level premises questions apply?',
    ],
  },
  {
    id: 'tokyo', name: 'Tokyo', country: 'Japan', region: 'Asia',
    lat: 35.6762, lng: 139.6503, timezone: 'Asia/Tokyo',
    tagline: 'Separate a ward-level launch from Greater Tokyo.',
    industries: ['Business services', 'Consumer products', 'Food & hospitality'],
    sources: [
      { label: 'JETRO setting up business', url: 'https://www.jetro.go.jp/en/invest/setting_up.html', scope: 'Japan-wide setup guidance; check the current route for your circumstances.' },
      { label: 'Tokyo Metropolitan Government', url: 'https://www.english.metro.tokyo.lg.jp/top', scope: 'Metropolitan services; identify the relevant ward or municipality.' },
      { label: 'Statistics Bureau of Japan', url: 'https://www.stat.go.jp/english/', scope: 'National statistics; distinguish wards, Tokyo Metropolis and Greater Tokyo.' },
    ],
    launchChecklist: [
      'Which ward or municipality contains your first customer catchment?',
      'What premises, language and staffing arrangements need local validation?',
      'Which national setup and local operating steps fit the activity and ownership?',
    ],
  },
  {
    id: 'sydney', name: 'Sydney', country: 'Australia', region: 'Oceania',
    lat: -33.8688, lng: 151.2093, timezone: 'Australia/Sydney',
    tagline: 'Match the premises to the right local council.',
    industries: ['Business services', 'Food & hospitality', 'Digital products'],
    sources: [
      { label: 'Australian business starting guide', url: 'https://business.gov.au/guide/starting', scope: 'National setup guide; investigate state and local requirements separately.' },
      { label: 'City of Sydney', url: 'https://www.cityofsydney.nsw.gov.au/', scope: 'City of Sydney council services; not the whole Greater Sydney area.' },
      { label: 'Australian Bureau of Statistics', url: 'https://www.abs.gov.au/', scope: 'National statistics; check local-government and Greater Sydney boundaries.' },
    ],
    launchChecklist: [
      'Which council covers the proposed Sydney address?',
      'What do neighbourhood demand and actual premises or staffing quotes show?',
      'Which federal, New South Wales and council requirements fit the activity?',
    ],
  },
  {
    id: 'auckland', name: 'Auckland', country: 'New Zealand', region: 'Oceania',
    lat: -36.8509, lng: 174.7645, timezone: 'Pacific/Auckland',
    tagline: 'Define the neighbourhood within the Auckland region.',
    industries: ['Business services', 'Consumer retail', 'Trade & distribution'],
    sources: [
      { label: 'Business.govt.nz', url: 'https://www.business.govt.nz/', scope: 'National small-business guidance; select the relevant business structure.' },
      { label: 'Auckland Council', url: 'https://www.aucklandcouncil.govt.nz/', scope: 'Regional council services; investigate the specific address and use.' },
      { label: 'Stats NZ', url: 'https://www.stats.govt.nz/', scope: 'National statistics; distinguish Auckland region from the intended catchment.' },
    ],
    launchChecklist: [
      'Which local customer catchment sits behind an Auckland-wide estimate?',
      'What do premises, staffing and delivery quotes show for the intended location?',
      'Which national setup and Auckland Council activity or premises checks apply?',
    ],
  },
] as const satisfies readonly GlobeCity[];

export type GlobeCityId = typeof cityDirectory[number]['id'];
export const GLOBE_CITIES: readonly (GlobeCity & { id: GlobeCityId })[] = cityDirectory;

export const GLOBE_REGIONS: readonly GlobeRegion[] = [
  'Asia', 'Europe', 'Americas', 'Africa', 'Oceania', 'Middle East',
];
