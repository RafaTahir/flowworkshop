/**
 * Selected official market observations read on 2026-11-06.
 * observedPeriod is the period measured; checkedAt is only the source-read date.
 * These are context indicators, not address-level demand, hiring quotes or rents.
 *
 * Data pages, their metadata and the following licences were read:
 * Singapore Open Data Licence v1.0: https://data.gov.sg/open-data-licence
 * CC BY 4.0: https://creativecommons.org/licenses/by/4.0/legalcode.en
 * Display the attribution/licence notices below with the data when integrating.
 * Do not imply government endorsement or restrict recipients' licensed data rights.
 *
 * Latest Singapore income/rental rows were also read through the public
 * data.gov.sg/api/action/datastore_search endpoint using the dataset IDs below.
 * Kuala Lumpur observations were read from these official CSVs:
 * https://storage.dosm.gov.my/population/population_state.csv
 * https://storage.dosm.gov.my/labour/formal_wages_state.csv
 * Population selection: state=W.P. Kuala Lumpur, sex=both, age=overall,
 * ethnicity=overall, date=2026-01-01. The date is an annual series key, not
 * the observation day: OpenDOSM describes non-census years as mid-year estimates.
 * Wage/employment selection: state=W.P. Kuala Lumpur, date=2026-06-01.
 * This monthly series key denotes June, not an observation on June 1.
 *
 * URA's release confirms Central Region coverage and quarterly rental changes:
 * https://www.ura.gov.sg/news/media/pr26-73/
 * Population reference date cross-check:
 * https://www.singstat.gov.sg/find-data/explore-data-themes/population/population-and-population-structure/latest-news-data
 */

const CHECKED_AT = '2026-11-06';

const SOURCE = {
  singaporePopulation: 'https://data.gov.sg/datasets/d_3d227e5d9fdec73f3bcadce671c333a6/view',
  singaporeIncome: 'https://data.gov.sg/datasets/d_9cd9c40f22a4e45cac8f8b9d895fd5ce/view',
  singaporeCommercialRents: 'https://data.gov.sg/datasets/d_862c74b13138382b9f0c50c68d436b95/view',
  kualaLumpurPopulation: 'https://open.dosm.gov.my/data-catalogue/population_state?state=w-p-kuala-lumpur&visual=table',
  kualaLumpurEmployment: 'https://open.dosm.gov.my/data-catalogue/formal_wages_state',
};

export const CITY_MARKET_CONTEXT_ASIA: Record<string, {
  facts: Array<{
    label: string;
    value: string;
    detail: string;
    scope: 'city' | 'country' | 'regional';
    sourceLabel: string;
    sourceUrl: string;
    observedPeriod: string;
    checkedAt: string;
  }>;
  limitations: string[];
}> = {
  singapore: {
    facts: [
      {
        label: 'Total population',
        value: '6,208,523 people',
        detail: 'Whole-country Singapore population at end-June 2026, including residents and non-residents. The resident subset was 4,231,524 citizens and permanent residents. This is a national market-size reference, not the catchment of a particular shop or office.',
        scope: 'country',
        sourceLabel: 'Singapore Department of Statistics · Indicators on Population',
        sourceUrl: SOURCE.singaporePopulation,
        observedPeriod: 'End-June 2026',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Median resident employment income',
        value: 'S$5,775 per month',
        detail: 'Full-time employed citizens and permanent residents, including employer or platform-operator CPF contributions. The measure covers employees and self-employed people, excluding full-time National Servicemen. It is an economy-wide income benchmark, not a role-specific salary or complete employer hiring cost.',
        scope: 'country',
        sourceLabel: 'Ministry of Manpower · Full-time resident income',
        sourceUrl: SOURCE.singaporeIncome,
        observedPeriod: 'June 2025',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Central Region office rental index',
        value: '203.4 index points',
        detail: 'Q4 1998 = 100. The Q3 2026 index rose 0.8% from Q2 2026. URA compiles the series from tenancy agreements recorded by IRAS. It measures rental movement across the Central Region, not a quoted rent per square metre.',
        scope: 'regional',
        sourceLabel: 'Urban Redevelopment Authority · Commercial Rental Index',
        sourceUrl: SOURCE.singaporeCommercialRents,
        observedPeriod: 'Q3 2026',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Central Region retail rental index',
        value: '81.2 index points',
        detail: 'Q4 1998 = 100. The Q3 2026 index rose 0.7% from Q2 2026. This is a broad retail-space trend, not an island-wide measure or a price for a specific unit. Office and retail index levels do not express their relative rent prices.',
        scope: 'regional',
        sourceLabel: 'Urban Redevelopment Authority · Commercial Rental Index',
        sourceUrl: SOURCE.singaporeCommercialRents,
        observedPeriod: 'Q3 2026',
        checkedAt: CHECKED_AT,
      },
    ],
    limitations: [
      'Population and income cover the whole country; commercial rental indices cover the Central Region. None measures neighbourhood footfall, available workers or customer spending for a particular business.',
      'The income observation is June 2025, not 2026. Its population and pay definition differ from Kuala Lumpur’s citizen formal-employee wage series, so do not rank the two figures as equivalent labour costs.',
      'Rent indices show change over time, not current asking rents, lease terms, service charges or fit-out budgets. A unit-specific quotation is still needed.',
      'Contains selected information from Indicators On Population, Annual (Singapore Department of Statistics), Median Gross Monthly Income From Employment of Full-Time Employed Residents (Total) (Ministry of Manpower), and Commercial Rental Index (Urban Redevelopment Authority), accessed on 2026-11-06 from data.gov.sg under the Singapore Open Data Licence v1.0: https://data.gov.sg/open-data-licence. Selected values are reformatted and descriptions summarised. The agencies do not endorse this product; data are supplied without warranties.',
    ],
  },
  'kuala-lumpur': {
    facts: [
      {
        label: 'Federal Territory population',
        value: 'Approximately 2,082,300 people',
        detail: 'DOSM reports 2,082.3 thousand people for W.P. Kuala Lumpur in its 2026 mid-year population estimates. This Federal Territory boundary excludes the surrounding Greater Kuala Lumpur/Klang Valley authorities. The value is converted from the published thousands-of-people unit, not an exact headcount.',
        scope: 'regional',
        sourceLabel: 'Department of Statistics Malaysia · Population Table: States',
        sourceUrl: SOURCE.kualaLumpurPopulation,
        observedPeriod: 'Mid-year 2026 estimate',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Median formal-employee wage',
        value: 'RM4,245 per month',
        detail: 'Malaysian citizen formal employees whose employer is located in W.P. Kuala Lumpur. Includes bonuses, commissions and allowances, but excludes overtime and several other payments. This is neither a resident-household income figure nor a salary quotation for a particular occupation.',
        scope: 'regional',
        sourceLabel: 'Department of Statistics Malaysia · Monthly Formal Sector Wages by State',
        sourceUrl: SOURCE.kualaLumpurEmployment,
        observedPeriod: 'June 2026',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Citizen formal employees',
        value: '1,470,589 employees',
        detail: 'Employees in the same W.P. Kuala Lumpur employer-location series; a person holding multiple jobs is counted once. Non-citizens and non-standard employment, including self-employment, gig work and unpaid family work, are outside the series. This is an employment-base indicator, not a count of available recruits.',
        scope: 'regional',
        sourceLabel: 'Department of Statistics Malaysia · Monthly Formal Sector Wages by State',
        sourceUrl: SOURCE.kualaLumpurEmployment,
        observedPeriod: 'June 2026',
        checkedAt: CHECKED_AT,
      },
    ],
    limitations: [
      'All observations refer to W.P. Kuala Lumpur, a Federal Territory reported in DOSM’s state-level tables. They are not Malaysia totals or Greater Kuala Lumpur/Klang Valley totals.',
      'Employment uses employer location rather than employee residence. Do not divide it by population to infer a resident employment rate. The wage and employee series exclude non-citizens and non-standard employment.',
      'DOSM says the latest 15 months of wage and employment observations may be revised as more contribution records arrive. These are dated observations, not live payroll quotes.',
      'No commercial rent value is included. NAPIC publishes office and shopping-centre rental series, but a suitable dataset reuse licence was not established in this bounded pass. Their geographic coverage and lease definitions also need separate review.',
      'Source: Department of Statistics Malaysia, Population Table: States and Monthly Formal Sector Wages by State, OpenDOSM, accessed on 2026-11-06. Data licensed under CC BY 4.0: https://creativecommons.org/licenses/by/4.0/. Selected rows are reformatted; population is converted from thousands to people and descriptions are summarised. No agency endorsement is implied. Data are supplied without warranties; preserve attribution, licence notices and recipients’ licensed rights when redistributing.',
    ],
  },
  manila: {
  "facts": [
    {
      "label": "City of Manila population",
      "value": "1,902,590 people",
      "detail": "2024 Census of Population count for City of Manila, PSGC 1380600000. This city is one part of the National Capital Region, not Metro Manila as a whole.",
      "scope": "city",
      "sourceLabel": "Philippine Statistics Authority · Philippine Standard Geographic Code",
      "sourceUrl": "https://psa.gov.ph/classification/psgc/submuni/1380600000",
      "observedPeriod": "1 July 2024, 12:01 AM",
      "checkedAt": "2026-11-06"
    },
    {
      "label": "City economic output",
      "value": "₱1,062.08bn · 2018 prices",
      "detail": "City of Manila GDP in the Provincial Product Accounts, valued at constant 2018 prices. It measures production within the city, not local customer demand, nominal revenue or company opportunity.",
      "scope": "city",
      "sourceLabel": "Philippine Statistics Authority NCR · City of Manila PPA",
      "sourceUrl": "https://rssoncr.psa.gov.ph/content/city-manilas-economy-grows-19-percent-2025",
      "observedPeriod": "Calendar year 2025",
      "checkedAt": "2026-11-06"
    },
    {
      "label": "Real city GDP growth",
      "value": "1.9% year on year",
      "detail": "City of Manila's 2025 output growth relative to 2024. This economy-wide change does not forecast sales growth for a particular business or neighbourhood. The growth is measured at constant 2018 prices, not current-price output.",
      "scope": "city",
      "sourceLabel": "Philippine Statistics Authority NCR · City of Manila PPA",
      "sourceUrl": "https://rssoncr.psa.gov.ph/content/city-manilas-economy-grows-19-percent-2025",
      "observedPeriod": "2025 compared with 2024",
      "checkedAt": "2026-11-06"
    }
  ],
  "limitations": [
    "All three observations use the City of Manila administrative boundary. They exclude neighbouring Makati, Quezon City, Taguig and the rest of Metro Manila/NCR.",
    "Population measures residents at a census reference time, not daytime commuters, visits, footfall, spending, or a shop catchment. Do not interpret it as customer demand.",
    "2025 economic figures are annual PPA estimates. GDP measures production within a territory, not household income, wages or business revenues. Constant-price peso values must not be treated as nominal current spending or converted into a current-dollar market-size comparison.",
    "The 2026 release revises historical figures: its 2024 growth is 5.4%, while the original October 2025 release said 5.2%. Use one consistent release vintage; do not silently mix them.",
    "Source: Philippine Statistics Authority, PSGC and City of Manila Provincial Product Accounts, accessed 2026-11-06. Reused under PSA's Creative Commons Attribution terms: https://psa.gov.ph/terms-of-use and https://rssoncr.psa.gov.ph/terms-use. Selected observations are reformatted and explanations summarised. No PSA endorsement is implied. Preserve the necessary technical notes, attribution, terms links and recipients' licensed rights; data are supplied as-is without warranties."
  ]
},
  bangkok: {
  "facts": [
    {
      "label": "Median household income",
      "value": "฿28,789 per month",
      "detail": "Historical 2023 household total-income median for Bangkok alone. It includes recurring and occasional income, not just wages. It is a household measure, not per-person pay, a hiring-cost estimate or a local customer-spending forecast.",
      "scope": "city",
      "sourceLabel": "Thailand National Statistical Office · Household Income and Income Distribution 2023, Table 3",
      "sourceUrl": "https://www.nso.go.th/public/e-book/Analytical-Reports/Income-2566/45/",
      "observedPeriod": "2023 household survey",
      "checkedAt": "2026-11-06"
    }
  ],
  "limitations": [
    "This is a historical 2023 household survey observation, not a current or 2026 income estimate. No inflation adjustment or foreign-exchange conversion is made.",
    "Bangkok means its administrative area only. The table separately reports Bangkok plus Nonthaburi, Pathum Thani and Samut Prakan; that larger area is not used here.",
    "Household total income includes recurring and occasional receipts, including money and in-kind income from work, property and transfers. It is not an individual employee salary, household spending or available business demand.",
    "Do not compare this household median with Singapore resident employment income or Kuala Lumpur citizen formal-employee wages as if they measure the same people or pay. No population, rent, hiring quote or demand series is connected in this bounded pack.",
    "Source: National Statistical Office of Thailand, Household Income and Income Distribution 2023 (provincial report), Table 3. Accessed 2026-11-06. Selected values reformatted and English descriptions summarised. Official data.go.th metadata labels the report Creative Commons Attributions (version not specified); use is also subject to DGA Open Government License v1.0: https://data.go.th/uploads/page_images/2021-06-11-053225.908526Terms-and-Conditions-for-DGA-Open-Government-LicenseEN04062021.pdf. No agency endorsement or warranty is implied."
  ]
},
};
