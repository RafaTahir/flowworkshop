import type { CityHubContent, CityHubSource } from './cityHubTypes.ts';

const inegi = 'INEGI';
const sat = 'Servicio de Administración Tributaria';
const source = (publisher: string, title: string, url: string): CityHubSource => ({ publisher, title, url });
const census = source(inegi, '2024 Economic Censuses, corrected Mexico City results', 'https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2025/ce/CE_2024_Def_CdMx.pdf');
const places = source(inegi, 'DENUE establishment directory', 'https://www.inegi.org.mx/app/mapa/denue/Default.aspx');
const geography = source(inegi, 'Mexico City economic census summary by demarcation', 'https://www.inegi.org.mx/contenidos/programas/ce/2024/doc/mcdmx_ce24.pdf#page=2');
const permits = source('SEDECO Ciudad de México', 'Notice for commercial establishments', 'https://www.sedeco.cdmx.gob.mx/tramites/aviso-de-ingreso-al-sistema-electronico-de-avisos-y-permisos-de-establecimientos-mercantiles');
const categories = [
  ['11','Agriculture, livestock, forestry, fishing and hunting'], ['21','Mining'],
  ['22','Electricity, water and piped gas'], ['23','Construction'], ['31-33','Manufacturing'],
  ['43','Wholesale trade'], ['46','Retail trade'], ['48-49','Transport, postal services and warehousing'],
  ['51','Information in mass media'], ['52','Finance and insurance'],
  ['53','Real estate and rental services'], ['54','Professional, scientific and technical services'],
  ['55','Management of companies and enterprises'], ['56','Administrative support, waste management and remediation'],
  ['61','Education'], ['62','Health care and social assistance'], ['71','Arts, entertainment, recreation and sport'],
  ['72','Accommodation and food and beverage services'], ['81','Other services except government'],
  ['93','Government, lawmaking and justice, and international organisations'],
];
const wage = {
  title: 'Mexico’s general wage floor',
  reading: 'CONASAMI set the 2026 general minimum at MXN 315.04 per workday. Mexico City uses the general zone.',
  scope: 'General minimum wage zone including Mexico City · MXN per workday', period: 'From January 1, 2026',
  limit: 'Use the applicable professional minimum and actual shift conditions. Price benefits, statutory contributions and role-specific pay separately.',
  sources: [source('CONASAMI', 'Minimum wage resolution for 2026', 'https://www.gob.mx/cms/uploads/attachment/file/1041936/Resoluci_n_SM_2026_DOF251209.pdf#page=4')],
};

export const mexicoCityHub: CityHubContent = {
  id: 'mexico-city',
  name: 'Mexico City',
  heading: 'Mexico City market-entry guide',
  description: 'Find local buyers and competitors across the capital, and choose a 90-day test for business software, retail or food service.',
  boundary: 'Mexico City here means Ciudad de México and its 16 demarcaciones territoriales. The wider metropolitan area extends into other states, with separate permitting authorities.',
  overview: [
    {
      title: 'Capital population', reading: 'INEGI counted 9,209,944 residents of Mexico City in the 2020 census.',
      scope: 'Ciudad de México · enumerated residents', period: '2020 population and housing census',
      limit: 'The historical population figure covers all 16 demarcations. For an offer, measure the actual trade area and trip pattern.',
      sources: [source(inegi, '2020 Mexico City census results', 'https://www.inegi.org.mx/contenidos/programas/ccpv/2020/doc/cpv2020_pres_res_cdmx.pdf#page=11')],
    },
    {
      title: 'Business base and concentration', reading: 'INEGI published 425,005 economic units and 3,556,589 people working for them in the city’s private and parastatal sector in 2023. The local profiles distinguish Iztapalapa’s higher business-unit share from the activity concentrated in Cuauhtémoc and Miguel Hidalgo.',
      scope: 'Ciudad de México · covered private and parastatal economic units and people employed', period: '2023 operations, collected in the 2024 Economic Censuses',
      limit: 'Some industries count enterprises while others count sites. Use the geographic directory for individual addresses and comparable operators.',
      sources: [census, geography],
    },
  ],
  industries: {
    heading: 'Mexico City industry directory', classification: 'SCIAN México 2023 · 20 sectors',
    scope: 'Short English labels for the Mexican national classification. Use the Mexican codes in DENUE and the city census. Their coverage and observation dates vary.',
    categories: categories.map(([code,name]) => ({ code, name })),
    source: source(inegi, 'SCIAN México 2023 classification', 'https://www.inegi.org.mx/app/scian/'),
    directory: { title: 'Find establishments in the official DENUE map', url: places.url },
  },
  priorities: [
    {
      id: 'digital-services', title: 'Test an invoice checker with sample data', scope: 'An invoicing or workflow product for small organisations in one buyer group.',
      demand: {
        title: 'Test a workflow buyers already use', reading: 'The tax authority uses version 4.0 of the digital fiscal receipt, including specified information about the recipient. Ask small businesses how they gather, validate and correct this information.',
        scope: 'Mexican electronic invoicing · an input topic for a local test', period: 'CFDI 4.0, only valid version from April 2023',
        limit: 'An invoicing rule establishes a workflow. Test actual switching costs and willingness to pay with local firms.',
        sources: [source(sat, 'CFDI 4.0 electronic invoicing', 'https://wwwmat.sat.gob.mx/aplicacion/75169/servicio-de-facturacion-cfdi-version-4.0-')],
      },
      competition: {
        title: 'Locate software sellers and public awards', reading: 'Use DENUE to identify computer-services businesses in the intended area. Compare active federal requests and decisions for comparable systems through Compras MX.',
        scope: 'Ciudad de México business locations and Mexican federal buyers', period: 'Publisher portals reviewed December 2026',
        limit: 'A directory listing establishes a location or industry code. Verify the product and award status before counting it as a competitor.',
        sources: [places, source('Secretaría Anticorrupción y Buen Gobierno', 'Compras MX federal contracts', 'https://comprasmx.buengobierno.gob.mx/compras-mx')],
      },
      cost: {
        title: 'Taxpayer registration is free', reading: 'SAT lists corporate taxpayer registration in the RFC as a free procedure.',
        scope: 'Mexican federal registration · MXN 0 for the procedure', period: 'SAT guidance reviewed December 2026',
        limit: 'Legal formation, accounting, systems and any certified billing provider are separate costs.',
        sources: [source(sat, 'Register your company in the RFC', 'https://wwwmat.sat.gob.mx/cs/Satellite?c=SATTramite&childpagename=SatTyR%2FSATTramite%2FSAT_LandingFichaTramite&cid=1462228433804&packedargs=d%3DTouch&pagename=TySWrapper')],
      },
      rules: {
        title: 'Specify the data and invoicing responsibilities', reading: 'Read SAT’s electronic invoicing annex. Set out who is the issuer and which validation or certification steps the service would perform.',
        scope: 'Mexican federal electronic invoice specification', period: 'Provider guidance reviewed December 2026',
        limit: 'Product scope determines which obligations apply. Check whether the service is merely workflow support or performs certified steps.',
        sources: [source(sat, 'Electronic invoice format, Annex 20', 'https://wwwmat.sat.gob.mx/consultas/35025/formato-de-factura-electronica-%28anexo-20%29')],
      },
      test: 'Show a sample workflow using fictional data. Run a small paid pilot with one buyer group and record invoice corrections, time saved and repeat use.',
    },
    {
      id: 'retail', title: 'Compare three shops before a pop-up', scope: 'A focused storefront or an approved pop-up in one Mexico City demarcation.',
      demand: {
        title: 'Compare candidate trading areas', reading: 'Iztapalapa represented 19.3% of the city’s economic units in the census summary. Test at a single street or local market before treating that count as a sales opportunity.',
        scope: 'Mexico City economic units by demarcation', period: '2023 reference, 2024 Economic Censuses',
        limit: 'The percentage covers economic units across industries. Measure potential shoppers for your own assortment.', sources: [geography],
      },
      competition: {
        title: 'Map shops selling the same assortment', reading: 'Use the DENUE map to filter retail locations by activity and area. Check actual opening hours, comparable products and prices in person.',
        scope: 'Mexico City locations, SCIAN México sector 46', period: 'Live directory reviewed December 2026',
        limit: 'Open, recently closed and informal competitors may not all appear in the extract for a given date.', sources: [places],
      },
      cost: wage,
      rules: {
        title: 'Check the premises and notice', reading: 'Use local commercial licensing guidance to confirm the activity category, address and operating notice before opening.',
        scope: 'Ciudad de México commercial establishment process', period: 'Official portal reviewed December 2026',
        limit: 'Impact level, operating conditions and the borough authority determine whether a notice or permit applies.', sources: [permits],
      },
      test: 'Compare three nearby stores and trial a narrow assortment at an approved venue. Record actual paid baskets, refunds, staffing and contribution.',
    },
    {
      id: 'food-service', title: 'Test a weekday lunch menu', scope: 'A short lunch trial near workplaces or places of study.',
      demand: {
        title: 'Pick a workday catchment', reading: 'Cuauhtémoc and Miguel Hidalgo together represented 39.5% of the people working in the covered census units. Use the location data to choose a few blocks and estimate how many people buy lunch there.',
        scope: 'Mexico City census employment by demarcation', period: '2023 reference, 2024 Economic Censuses',
        limit: 'Workplace employment sets context. Customer trips, price, and repeat orders require an offer test.', sources: [geography],
      },
      competition: {
        title: 'Walk the lunch market', reading: 'Use DENUE’s location and activity fields to compare restaurants selling the same type of meal. Record the posted price, wait and takeaway options for each.',
        scope: 'Mexico City locations, SCIAN México food-service subsector 722', period: 'Live directory reviewed December 2026',
        limit: 'The coded sites include different types of meal service. Actual offers may change without an immediate directory update.', sources: [places],
      },
      cost: wage,
      rules: {
        title: 'Confirm operating and sanitary requirements', reading: 'Check the establishment’s activity and impact category through the city. Confirm food handling and sanitary obligations for the specific site and format before a paid launch.',
        scope: 'Mexico City establishments and demarcation approval', period: 'Official portal reviewed December 2026',
        limit: 'Activity, premises and features such as alcohol can change the route. Verify them with the named authority.', sources: [permits],
      },
      test: 'Use an approved kitchen and test one menu over a defined lunch period. Track cost, wait time, paid repeat orders and contribution per dish.',
    },
  ],
  phases: [
    {day: 30, title: 'Identify the buyer', action: 'Choose one demarcation or buyer type. Map three actual alternatives, verify prices and write down a testable reason to switch.', outcome: 'A precise customer group, offer and comparison.'},
    {day: 60, title: 'Confirm approvals and make the first sales', action: 'Validate registration, venue conditions and operating costs. Run a small pilot with a measurable contribution threshold.', outcome: 'Verified compliance path and actual customer payments.'},
    {day: 90, title: 'Review repeat sales', action: 'Compare margin, repeat purchases and acquisition time before taking on additional staff or premises.', outcome: 'A dated decision to expand, revise or stop.'},
  ],
  links: [{ title: 'Open the original Mexico City guide', url: '/#/city/mexico-city' }],
};
