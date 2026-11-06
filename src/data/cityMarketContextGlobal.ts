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
    ],
    limitations: [
      'All figures describe New York City’s five boroughs, not Manhattan alone, New York State or the wider metropolitan area.',
      'Population estimates, multi-year household statistics and historical retail sales use different periods. Do not combine them as if they were measured on the same date.',
      'No commercially cleared city employment series or commercial-rent observation is included. The State Labor summary’s linked reuse notice required a separate permissions review.',
      'These aggregates do not measure address-level footfall, customer fit, attainable market share or current business demand. Preserve Census attribution and observation periods in exports.',
    ],
  },
};
