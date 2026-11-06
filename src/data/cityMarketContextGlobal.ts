/**
 * Bounded official-source market context, checked on 2026-11-06.
 * Observation periods are separate from the date on which a source was read.
 * These aggregates describe a geography, not demand for a particular business.
 *
 * Reuse review:
 * - ONS/Nomis explicitly permits commercial reuse under the Open Government
 *   Licence, with ONS attribution and third-party/confidentiality exclusions:
 *   https://www.nomisweb.co.uk/home/copyright.asp
 *   Preserve the source attribution in displays and exports. This is not an
 *   endorsement by ONS. The linked National Archives licence page could not
 *   be fetched during this pass; the Nomis reuse statement itself was read.
 * - Census aggregate facts are presented with source, vintage/period and access
 *   date, following its public-use/citation guidance:
 *   https://www.census.gov/about/policies/citation.html
 *   No Census API, imagery or logos were used. Future API ingestion has separate
 *   terms and a required non-endorsement notice:
 *   https://www.census.gov/data/developers/about/terms-of-service.html
 * - NY State Labor's city summary was deliberately excluded: its linked grant
 *   notice requires authorization for uses beyond internal/non-commercial use:
 *   https://dol.ny.gov/DOLETA
 *
 * Boundary references, also read:
 * https://www.ons.gov.uk/explore-local-statistics/areas/E12000007-london
 * https://www.ons.gov.uk/methodology/geography/ukgeographies/administrativegeography/england
 * NYC QuickFacts identifies Census place FIPS 3651000, not the metropolitan area.
 */

export interface CityMarketContextGlobalEntry {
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
}

const checkedAt = '2026-11-06';
const londonProfile = 'https://www.nomisweb.co.uk/reports/lmp/gor/2013265927/report.aspx';
const nycQuickFacts = 'https://www.census.gov/quickfacts/fact/table/newyorkcitynewyork/POP815224';

export const CITY_MARKET_CONTEXT_GLOBAL: Record<string, CityMarketContextGlobalEntry> = {
  london: {
    facts: [
      {
        label: 'Resident population',
        value: '9,122,909 people',
        detail: 'London statistical region E12000007: the 32 boroughs plus the City of London. This resident estimate is not the wider commuter area or the City of London alone.',
        scope: 'regional',
        sourceLabel: 'Source: Office for National Statistics · Nomis population estimates',
        sourceUrl: londonProfile,
        observedPeriod: '2025',
        checkedAt,
      },
      {
        label: 'Workforce jobs',
        value: '6,436,000 jobs',
        detail: 'Seasonally adjusted London-region jobs, including employee and self-employment jobs. This measures jobs, not unique people, vacancies or the number of employed London residents.',
        scope: 'regional',
        sourceLabel: 'Source: Office for National Statistics · Nomis workforce jobs',
        sourceUrl: londonProfile,
        observedPeriod: 'June 2026',
        checkedAt,
      },
      {
        label: 'Registered enterprises',
        value: '552,505 enterprises',
        detail: 'London-region enterprises on the VAT/PAYE-based Inter-Departmental Business Register. This excludes unregistered businesses and differs from the count of individual operating sites.',
        scope: 'regional',
        sourceLabel: 'Source: Office for National Statistics · Nomis UK Business Counts',
        sourceUrl: londonProfile,
        observedPeriod: 'March 2026',
        checkedAt,
      },
      {
        label: 'Median full-time pay',
        value: '£958.20 gross per week',
        detail: 'Median weekly earnings of full-time employees working in the London region. This is a workplace-based pay benchmark, not a role-specific salary or total employer cost.',
        scope: 'regional',
        sourceLabel: 'Source: Office for National Statistics · Nomis ASHE workplace analysis',
        sourceUrl: londonProfile,
        observedPeriod: '2025',
        checkedAt,
      },
    ],
    limitations: [
      'The London statistical region is the boundary for all four facts. Boroughs, neighbourhoods and individual catchments can differ substantially.',
      'Different observation periods and statistical definitions prevent a single current-market snapshot. Estimates may be revised; checkedAt is not an observation date.',
      'No commercial rent, footfall, customer-spend forecast or business-specific demand estimate was verified in this bounded pass.',
      'Keep ONS attribution in commercial displays and exports. Nomis permits commercial reuse under the Open Government Licence, subject to its conditions; this product is not endorsed by ONS.',
    ],
  },
  'new-york': {
    facts: [
      {
        label: 'Resident population',
        value: '8,584,629 people',
        detail: 'Census Vintage 2025 estimate for New York City, covering its five boroughs, place FIPS 3651000. This is the city boundary, not the New York metropolitan area.',
        scope: 'city',
        sourceLabel: 'U.S. Census Bureau · QuickFacts, population estimates',
        sourceUrl: nycQuickFacts,
        observedPeriod: '1 July 2025 · Vintage 2025',
        checkedAt,
      },
      {
        label: 'Households',
        value: '3,334,088 households',
        detail: 'Citywide household estimate for the 2020–2024 period. This is a multi-year estimate, not the number of households at a single point in 2024 or today.',
        scope: 'city',
        sourceLabel: 'U.S. Census Bureau · QuickFacts, households',
        sourceUrl: nycQuickFacts,
        observedPeriod: '2020–2024',
        checkedAt,
      },
      {
        label: 'Median household income',
        value: 'US$80,483 per year',
        detail: 'Citywide median household income for 2020–2024, expressed in 2024 dollars. This is household income, not individual pay, disposable spending or a local customer-budget estimate.',
        scope: 'city',
        sourceLabel: 'U.S. Census Bureau · QuickFacts, household income',
        sourceUrl: nycQuickFacts,
        observedPeriod: '2020–2024 · 2024 dollars',
        checkedAt,
      },
      {
        label: 'Retail sales',
        value: 'US$169.24 billion',
        detail: 'Citywide 2022 retail sales, rounded from the published US$169,239,957 thousand. Historical sector sales are not a forecast of revenue available to a new business.',
        scope: 'city',
        sourceLabel: 'U.S. Census Bureau · QuickFacts, retail sales',
        sourceUrl: nycQuickFacts,
        observedPeriod: '2022',
        checkedAt,
      },
      {
        label: '2023 metro pay: software developers',
        value: 'US$152,100 annual mean',
        detail: 'Historical OEWS estimate for software developers, SOC 15-1252, in the New York–Newark–Jersey City, NY–NJ–PA metro, not NYC alone. BLS annualises the mean hourly wage using 2,080 hours; this is not observed full-year earnings. The population includes full- and part-time employees. It is not a current offer or total employer cost.',
        scope: 'regional',
        sourceLabel: 'U.S. Bureau of Labor Statistics · OEWS',
        sourceUrl: 'https://www.bls.gov/oes/2023/may/oes_35620.htm',
        observedPeriod: 'May 2023 · historical survey estimate',
        checkedAt,
      },
      {
        label: '2023 metro pay: management analysts',
        value: 'US$131,980 annual mean',
        detail: 'Historical OEWS estimate for management analysts, SOC 13-1111, in the same NY–NJ–PA metro. The occupation includes organisational-efficiency consultants, not computer systems or operations research analysts. BLS annualises using 2,080 hours; full- and part-time employees are included. This is not a consultancy billing rate, contractor quote or current salary offer.',
        scope: 'regional',
        sourceLabel: 'U.S. Bureau of Labor Statistics · OEWS',
        sourceUrl: 'https://www.bls.gov/oes/2023/may/oes_35620.htm',
        observedPeriod: 'May 2023 · historical survey estimate',
        checkedAt,
      },
    ],
    limitations: [
      'The four Census facts describe New York City’s five boroughs. The two BLS pay observations instead cover the May 2023 New York–Newark–Jersey City, NY–NJ–PA metropolitan area, including surrounding counties and Pike County, Pennsylvania. These are different boundaries; the 2023 metro also differs from newer NY–NJ definitions.',
      'Population estimates, multi-year household statistics and historical retail sales use different periods. Do not combine them as if they were measured on the same date.',
      'The May 2023 BLS wages are historical cross-industry statistical estimates, not current hiring quotes or small-business-only salaries. Six survey panels from November 2020 through May 2023 were combined, with older wages adjusted to the reference period. Larger establishments are more likely to be sampled.',
      'OEWS includes full-time and part-time wage/salary employees. Gross straight-time wages include commissions and production bonuses, but exclude overtime, shift differentials, nonproduction bonuses, severance and supplementary employer benefit costs. Self-employed people and unincorporated owners/partners are excluded.',
      'No current citywide employment series, commercial-rent quote or role-specific hiring offer was verified. The historical pay statistics are not total employer costs and do not automatically fill the budget.',
      'These aggregates do not measure address-level footfall, customer fit, attainable market share or current business demand. Preserve Census attribution and observation periods in exports.',
    ],
  },
  sydney: {
    facts: [
      {
        label: 'Median main-job employee earnings',
        value: 'A$1,500 per week',
        detail: 'Employees living in Greater Sydney, including full-time and part-time workers, in the ABS household survey. Pay is before tax, salary sacrifice and other deductions; non-weekly amounts are converted to a weekly basis. Main job means the job with the most usual hours. This is not a role-specific offer or total employer cost.',
        scope: 'regional',
        sourceLabel: 'Australian Bureau of Statistics · Employee earnings',
        sourceUrl: 'https://www.abs.gov.au/statistics/labour/earnings-and-working-conditions/employee-earnings/aug-2025',
        observedPeriod: 'August 2025',
        checkedAt,
      },
      {
        label: '2021 computer-system-design industry employment',
        value: '75,278 employed residents · 3.1%',
        detail: 'Historical 2021 Census count of Greater Sydney residents aged 15+ whose main job was in Computer System Design and Related Services. The share is of employed residents. This is an industry count, not a count of software developers, businesses, local workplaces or available recruits.',
        scope: 'regional',
        sourceLabel: 'Australian Bureau of Statistics · 2021 Census QuickStats',
        sourceUrl: 'https://www.abs.gov.au/census/find-census-data/quickstats/2021/1GSYD',
        observedPeriod: '2021 Census · week before Census night',
        checkedAt,
      },
    ],
    limitations: [
      'These observations describe Greater Sydney, not the City of Sydney local government area or the CBD. ABS capital-city earnings estimates use greater capital cities; Census area 1GSYD is the Greater Capital City Statistical Area, a functional region including surrounding areas.',
      'The August 2025 earnings figure includes full-time and part-time employees and excludes owner-managers of incorporated enterprises. It is a household-survey measure, not employer payroll reporting. Geography follows usual residence, not workplace location. Back pay, prepaid leave and bonuses are not adjusted out. It must not be compared with London full-time-only pay or New York occupation-specific annual means as if the definitions matched.',
      'The 2021 industry count is based on place of usual residence, not workplace location. Census reporting included special instructions for people affected by lockdowns, and small privacy adjustments mean cells may not sum exactly. It does not establish current workforce supply or hiring availability.',
      'The earnings and employment observations use different years and populations. No current business count, commercial rent quote, vacancy measure, customer-demand estimate or attainable market share was verified for this pack. None of these statistics automatically fills a user budget.',
    ],
  },
};
