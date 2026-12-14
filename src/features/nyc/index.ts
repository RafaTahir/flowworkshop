import { NYC_SECTORS } from './sectors.ts';
import { boroughGeography } from './boroughAtlasRoute.ts';
import { getCertifiedSupplierLookup } from './certifiedSuppliers.ts';
import { getBusinessDynamics } from './businessDynamics.ts';
import { businessDynamicsHeading, businessDynamicsReading } from './businessDynamicsReading.ts';
import { getJobsTrend, jobsTrendCurrentLabel, jobsTrendHeading, jobsTrendPriorLabel, jobsTrendReading } from './jobsTrend.ts';
import { habibiTechSummit } from './habibiTechSummit.ts';
import { statenIslandFinancialEducation } from './statenIslandFinancialEducation.ts';
import { statenIslandInvestHalal } from './statenIslandInvestHalal.ts';
import { baruchMusaffa, baruchScreeningPractice } from './baruchScreeningPractice.ts';
import { brooklynFinancialEducation } from './brooklynFinancialEducation.ts';
import { schoolFoodExample } from './schoolFoodPurchase.ts';
import { summerHalalMealCount, summerHalalMeals } from './summerHalalMeals.ts';
import { queensLanguageAccess } from './queensLanguageAccess.ts';
import { boroughInvestingPlansPath } from '../entry/boroughInvestingRoute.ts';
import { queensMuseumWorkshop } from './queensMuseumWorkshop.ts';
import { householdSpending } from './householdSpending.ts';
import { affiliationSummary } from './boroughAffiliation.ts';
import { ACS_HOUSEHOLDS_2025, QCEW_2025, TAXABLE_2026 } from './snapshot.ts';
import { NYC_SOURCES, type NYCSource, type NYCSourceKey } from './sources.ts';
import { getNYCNonemployerSector, NYC_NES_METHOD_SOURCES, NYC_NES_NOISE, NYC_NES_NOTES, NYC_NES_SOURCE, NYC_NES_YEAR, type NYCNesSector } from './nonemployer.ts';
import type { NYCSector } from './sectors.ts';

export { NYC_SECTORS, NYC_SECTOR_CODES } from './sectors.ts';
export { NYC_SOURCES } from './sources.ts';
export { NYC_NES_NOISE, NYC_NES_NOTES, NYC_NES_SOURCE, NYC_NES_YEAR } from './nonemployer.ts';
export type { NYCSource } from './sources.ts';
export type { NYCSector, NYCSectorCode, NYCEvidenceAction } from './sectors.ts';
export type NYCResearchView = 'sectors' | 'boroughs';

export const NYC_CHECKED_ON = '2026-12-03';
export const NYC_QCEW_PERIOD = '2025 annual averages';
export const NYC_POPULATION_PERIOD = 'July 1, 2025';
export const NYC_TAX_PERIOD = 'June–August 2026';
export const NYC_HOUSEHOLD_PERIOD = '2025 ACS 1-year estimates';
export const NYC_HOUSEHOLD_NOTE = 'The broadband share uses all households as its denominator and includes cellular data plans. The figures describe general household conditions. Test price and digital access with your intended customers.';
export const NYC_CELLULAR_ONLY_LABEL = 'Cellular-only internet subscriptions';
export const NYC_CELLULAR_ONLY_NOTE = 'This is the share of all households that report a cellular data plan as their only internet subscription. Households can still use other devices or free internet. Connection quality, religion and investing behavior require separate evidence.';

const populationByCounty = { '36005': 1406332, '36047': 2653963, '36061': 1664862, '36081': 2358182, '36085': 501290 };
type Borough = typeof boroughGeography[number] & { readonly population: number };
export const NYC_BOROUGHS: readonly Borough[] = boroughGeography.map(borough => ({ ...borough, population: populationByCounty[borough.fips] }));
export type NYCBoroughFips = Borough['fips'];

type ACSEstimate = Readonly<{ estimate: number; marginOfError: number }>;
export type NYCHouseholdRow = Readonly<{
  borough: Borough;
  geoid: `0500000US${NYCBoroughFips}`;
  medianIncome: ACSEstimate;
  totalHouseholds: ACSEstimate;
  broadbandHouseholds: ACSEstimate;
  broadbandPercent: ACSEstimate;
  cellularOnlyHouseholds: ACSEstimate;
  cellularOnlyPercent: ACSEstimate;
}>;

function householdShare(subgroup: ACSEstimate, total: ACSEstimate): ACSEstimate {
  const share = subgroup.estimate / total.estimate;
  // Census handbook formula 6. Use the ratio formula if the radicand for the proportion is negative.
  const denominatorTerm = (share * total.marginOfError) ** 2;
  const subgroupVariance = subgroup.marginOfError ** 2;
  const radicand = subgroupVariance - denominatorTerm;
  const shareMoe = Math.sqrt(radicand >= 0 ? radicand : subgroupVariance + denominatorTerm) / total.estimate;
  return { estimate: share * 100, marginOfError: shareMoe * 100 };
}

const HOUSEHOLD_SOURCE_KEYS = ['acsIncome', 'acsBroadband', 'acsSubscriptionDefinitions', 'acsGeo', 'acsPrecision', 'acsLicense'] as const;
const HOUSEHOLD_ROWS: readonly NYCHouseholdRow[] = NYC_BOROUGHS.map(borough => {
  const [income, incomeMoe, total, totalMoe, broadband, broadbandMoe, cellularOnly, cellularOnlyMoe] = ACS_HOUSEHOLDS_2025[borough.fips];
  const totalHouseholds = { estimate: total, marginOfError: totalMoe };
  const broadbandHouseholds = { estimate: broadband, marginOfError: broadbandMoe };
  const cellularOnlyHouseholds = { estimate: cellularOnly, marginOfError: cellularOnlyMoe };
  return {
    borough,
    geoid: `0500000US${borough.fips}`,
    medianIncome: { estimate: income, marginOfError: incomeMoe },
    totalHouseholds,
    broadbandHouseholds,
    broadbandPercent: householdShare(broadbandHouseholds, totalHouseholds),
    cellularOnlyHouseholds,
    cellularOnlyPercent: householdShare(cellularOnlyHouseholds, totalHouseholds),
  };
});

type QCEWRecord = readonly [establishments: number, jobs: number | null, wages: number | null];
type GovernmentRecords = Readonly<Record<'1' | '2' | '3', QCEWRecord>>;
type SectorData = Readonly<Partial<Record<string, QCEWRecord>>>;
type TaxRecord = readonly [title: string, amount: number | null, status: string];

export type NYCBoroughRow = {
  borough: Borough;
  establishments: number | null;
  jobs: number | null;
  annualWages: number | null;
  status: 'published' | 'partly withheld' | 'no row';
  url: string;
};

type IndustryTotals = Pick<NYCBoroughRow, 'establishments' | 'jobs' | 'annualWages'>;

export type NYCSectorBrief = NYCSector & {
  cohort: 'Private employers' | 'Federal, state and local government';
  rows: readonly NYCBoroughRow[];
  totals: IndustryTotals;
  households: readonly NYCHouseholdRow[];
  nonemployer: NYCNesSector & { totals: { establishments: number | null; annualReceiptsUsd: number | null } };
  certifiedSuppliers: ReturnType<typeof getCertifiedSupplierLookup>;
  businessDynamics: ReturnType<typeof getBusinessDynamics>;
  jobsTrend: ReturnType<typeof getJobsTrend>;
  taxableSales: {
    code: string;
    title: string;
    amount: number | null;
    period: string;
    status: 'preliminary' | 'final';
    unit: 'USD';
  };
  sources: readonly NYCSource[];
  limitations: readonly string[];
};

type SchoolId = 'X056' | 'K170' | 'M540' | 'Q182' | 'R450';
type School = { id: SchoolId; name: string; address: string; boroughFips: NYCBoroughFips; url: string };

const SCHOOLS: readonly School[] = [
  { id: 'X056', name: 'P.S. 056 Norwood Heights', address: '341 East 207 Street', boroughFips: '36005', url: 'https://www.schools.nyc.gov/schools/X056' },
  { id: 'K170', name: 'Ralph A. Fabrizio School', address: '619 72 Street', boroughFips: '36047', url: 'https://www.schools.nyc.gov/schools/K170' },
  { id: 'M540', name: 'A. Philip Randolph Campus High School', address: '443 West 135 Street', boroughFips: '36061', url: 'https://www.schools.nyc.gov/schools/M540' },
  { id: 'Q182', name: 'P.S. 182 Samantha Smith', address: '153-27 88 Avenue', boroughFips: '36081', url: 'https://www.schools.nyc.gov/schools/Q182' },
  { id: 'R450', name: 'Curtis High School', address: '105 Hamilton Avenue', boroughFips: '36085', url: 'https://www.schools.nyc.gov/schools/R450' },
];

const FINANCE_EVENTS = [
  {
    id: 'ifn', boroughFips: '36061', title: 'IFN Investor Americas Forum',
    date: 'June 16, 2026', format: 'In person', venue: 'S&P Global, 55 Water Street', pin: 'ifn',
    evidenceType: 'Organizer recap',
    scope: 'REDmoney Events reports an industry forum covering Islamic investment products and capital flows.',
    source: NYC_SOURCES.ifn,
  },
  {
    id: 'baruch', boroughFips: '36061', title: 'Baruch Islamic Finance Conference',
    date: 'September 17, 2026', format: 'In person', venue: 'Baruch College, 55 Lexington Avenue', pin: 'baruch',
    evidenceType: 'Organizer recap',
    scope: 'The Baruch Muslim Business Association reports a student-led conference on Islamic finance and investment research.',
    source: NYC_SOURCES.baruch,
  },
  {
    id: 'mcn', boroughFips: '36005', title: 'MCN financial literacy workshop',
    date: 'May 17, 2026', format: 'In person', venue: 'Bronx · borough-level record', pin: null,
    evidenceType: 'Organizer recap',
    scope: 'Muslim Community Network reports a community education workshop covering saving, spending and riba.',
    source: NYC_SOURCES.mcn,
  },
  {
    id: 'usbcci', boroughFips: '36081', title: 'USBCCI Islamic home finance panel',
    date: 'May 3, 2025', format: 'In person', venue: 'New York LaGuardia Airport Marriott, 102-05 Ditmars Boulevard, East Elmhurst', pin: null,
    evidenceType: 'Organizer recap',
    scope: 'The U.S.-Bangladesh Chamber of Commerce & Industry reports a panel on Islamic financing and interest-free models at its real estate expo. The topic was home finance. Demand for an investing subscription requires direct testing.',
    source: NYC_SOURCES.usbcci,
  },
  habibiTechSummit,
  queensMuseumWorkshop,
] as const;

export type NYCFinanceEvent = typeof FINANCE_EVENTS[number];

export function financeEventSources(event: NYCFinanceEvent): readonly NYCSource[] {
  return [event.source, ...('relatedSources' in event ? event.relatedSources : [])];
}

export type NYCFinancialCounseling = {
  venue: string;
  address: string;
  offering: string;
  sources: readonly NYCSource[];
};

const FINANCIAL_COUNSELING: Record<NYCBoroughFips, NYCFinancialCounseling> = {
  '36005': {
    venue: 'Ariva',
    address: '69 East 167th Street, Bronx, NY 10452',
    offering: 'Free financial counseling for budgeting, debt and credit.',
    sources: [NYC_SOURCES.arivaCounseling, NYC_SOURCES.arivaLocations],
  },
  '36047': {
    venue: 'Center for Personal Financial Health at Restoration Plaza',
    address: '1368 Fulton Street, Brooklyn, NY 11216',
    offering: 'Free financial coaching on budgeting, reducing debt, improving credit and saving.',
    sources: [NYC_SOURCES.restorationCounseling, NYC_SOURCES.restorationLocations],
  },
  '36061': {
    venue: 'Neighborhood Trust at Lower East Side People’s Federal Credit Union',
    address: '37 Avenue B, New York, NY 10009',
    offering: 'Free individual financial coaching at a community partner site.',
    sources: [NYC_SOURCES.neighborhoodTrustCounseling],
  },
  '36081': {
    venue: 'Urban Upbound · LIC Financial Empowerment Center',
    address: '13-11 40th Avenue, Long Island City, NY 11101',
    offering: 'Free financial counseling on savings, budgeting, debt and credit.',
    sources: [NYC_SOURCES.urbanUpboundCounseling],
  },
  '36085': {
    venue: 'Neighborhood Trust at Staten Island Legal Services',
    address: '60 Bay Street, Suite 900, Staten Island, NY 10301',
    offering: 'Free individual financial coaching at a community partner site.',
    sources: [NYC_SOURCES.neighborhoodTrustCounseling],
  },
};

export const NYC_COUNSELING_SCOPE = 'These are general community services for people age 18 or older who live or work in NYC. Confirm the available location and appointment format before visiting.';

export type NYCMarketActivity = {
  borough: Borough;
  finance: NYCBoroughRow;
  households: NYCHouseholdRow;
  counseling: NYCFinancialCounseling;
  restaurants: number | null;
  cateringGroup: number | null;
  grocery: number | null;
  school: School;
  religionReport: NYCSource;
};

const RELIGION_REFERENCE = {
  title: 'Where to check borough estimates',
  cityFinding: 'PRRI estimates that 3% of New York City adults identified as Muslim in its 2023 model.',
  queensFinding: 'PRRI’s estimate for Queens County adults in the same model was 6%.',
  methodology: 'PRRI’s January 2026 analysis publishes NYC and borough estimates from its 2023 small-area model using adults surveyed from 2014 to 2023. The U.S. Census Bureau does not collect mandatory religion responses or publish NYC affiliation counts.',
  scope: 'Adult affiliation estimates at city and borough geography. Publishing and survey periods are separate.',
  reuse: 'PRRI publishes the estimates on its site and reserves its rights. Flow links to the original table and map under the publisher’s control.',
  comparison: 'Pew Research Center’s 2023–24 Religious Landscape Study estimates 3% Muslim affiliation among adults in the wider New York metropolitan area. Pew’s public-use survey file omits geography. Source credit to “Religious Landscape Study Interactive Database,” Pew Research Center, Washington, D.C. (February 2025).',
  pewDisclaimer: 'Pew Research Center bears no responsibility for the analyses or interpretations of the data presented here.',
  congregations: 'The 2020 U.S. Religion Census uses mosque listings and surveys of mosque leaders. Its measure counts or estimates congregational adherents, including children and other regular attendees. The study sponsor permits reports and analysis and requires permission to redistribute the underlying data or products, including data accessed through ARDA.',
  sources: [NYC_SOURCES.prri, NYC_SOURCES.prriMap, NYC_SOURCES.prriMethod, NYC_SOURCES.religionCensus, NYC_SOURCES.pew, NYC_SOURCES.pewRights,
    NYC_SOURCES.pewData, NYC_SOURCES.asarbMethod, NYC_SOURCES.asarbRights, NYC_SOURCES.arda],
};

function countyReligionReport(borough: Borough): NYCSource {
  return {
    id: `religion-county-${borough.fips}`,
    title: `2020 U.S. Religion Census · ${borough.county}`,
    publisher: 'Association of Statisticians of American Religious Bodies via ARDA',
    url: `https://thearda.com/us-religion/census/congregational-membership?c=${borough.fips}&t=0&y=2020&y2=0`,
    scope: 'Congregational adherents may include children and nonmember regular participants. The adherence rate is per 1,000 people in the county’s total population. PRRI separately models adult self-identification.',
    use: 'Reference',
  };
}

const MARKET_OPPORTUNITIES = [
  {
    title: householdSpending.title,
    body: [householdSpending.finding, householdSpending.method, householdSpending.limit].join(' '),
    sources: ['ispuSpending'],
  },
  {
    title: 'School and institutional meals',
    body: schoolFoodExample.period + '. ' + schoolFoodExample.reading + ' NYC Public Schools lists individual school menus. The November 2026 executive order gives agencies a route to improve service for dietary needs. ' + summerHalalMeals.supplierCheck,
    sources: ['mealBuy', 'meals', 'foodAccess', 'summerHalalRoster', 'summerMealsPeriod'],
  },
  {
    title: 'Catering and dining',
    body: 'Use the state filing directory and current menus to verify offerings and certifier claims. Interview authorized catering buyers about menu, volumes, packout, delivery and certifications before testing a paid order.',
    sources: ['halal', 'restaurants', 'foodPermit'],
  },
  {
    title: 'Specialty grocery and wholesale',
    body: 'Check suppliers by SKU, certification coverage, delivery route, inventory and minimum order. Trial a small assortment with retail partners and measure repeat orders.',
    sources: ['halal', 'halalLaw', 'bic'],
  },
] as const satisfies readonly { title: string; body: string; sources: readonly NYCSourceKey[] }[];

export type NYCAtlasBrief = {
  title: string;
  scope: string;
  boroughs: typeof NYC_BOROUGHS;
  activity: readonly NYCMarketActivity[];
  financeEvents: readonly NYCFinanceEvent[];
  religion: typeof RELIGION_REFERENCE;
  opportunities: typeof MARKET_OPPORTUNITIES;
  sources: readonly NYCSource[];
  limitations: readonly string[];
};

function sumComplete(values: readonly (number | null)[]): number | null {
  return values.every(value => value !== null) ? values.reduce<number>((total, value) => total + (value ?? 0), 0) : null;
}

function qcewRow(fips: NYCBoroughFips, industry: string): QCEWRecord | undefined {
  const data = QCEW_2025[fips];
  const { '92': government, ...privateSectors } = data;
  if (industry !== '92') return (privateSectors as SectorData)[industry];
  const rows = Object.values(government as GovernmentRecords);
  return [
    rows.reduce((sum, row) => sum + row[0], 0),
    sumComplete(rows.map(row => row[1])),
    sumComplete(rows.map(row => row[2])),
  ];
}

function sectorRow(borough: Borough, industry: string): NYCBoroughRow {
  const row = qcewRow(borough.fips, industry);
  return {
    borough,
    establishments: row?.[0] ?? null,
    jobs: row?.[1] ?? null,
    annualWages: row?.[2] ?? null,
    status: row === undefined ? 'no row' : row[1] === null || row[2] === null ? 'partly withheld' : 'published',
    url: `https://data.bls.gov/cew/data/api/2025/a/area/${borough.fips}.csv`,
  };
}

const BASE_SECTOR_SOURCES = ['naics', 'qcew', 'qcewDisclosure', 'blsRights', 'sales', 'salesMethods', 'stateRights', 'cbp', 'nes', 'censusRights', ...HOUSEHOLD_SOURCE_KEYS] as const;
const SECTOR_LIMITS = [
  'QCEW measures jobs and establishments in covered employment. A business can have multiple locations, and nonemployer firms have a separate Census source.',
  'The payroll employers table shows annual averages for establishments and jobs. Annual wages add the published total pay across that year in nominal USD. Borough averages may have rounding differences.',
  'Jobs and wages withheld by BLS stay unavailable. City totals require reported values from all five boroughs for that measure.',
  'Taxable sales and purchases cover one four-digit example group in the NYC sales tax jurisdiction. The series includes taxable purchases under use tax and omits exempt transactions.',
  'A sector’s launch checks depend on the actual business activity, proposed address, customers and operating model.',
] as const;

export function getNYCSectorBrief(code: string): NYCSectorBrief | null {
  const sector = NYC_SECTORS.find(entry => entry.code === code);
  if (!sector) return null;
  const [title, amount, status] = (TAXABLE_2026 as Record<string, TaxRecord>)[sector.taxGroup];
  const rows = NYC_BOROUGHS.map(borough => sectorRow(borough, sector.code));
  const nonemployer = getNYCNonemployerSector(sector.code);
  const businessDynamics = getBusinessDynamics(sector.code);
  const jobsTrend = getJobsTrend(sector.code);
  const sourceKeys = new Set<NYCSourceKey>([
    ...BASE_SECTOR_SOURCES,
    ...(sector.marketSources ?? []),
    'sbsSuppliers', 'sbsDirectory',
    ...sector.demand.sources,
    ...sector.competition.sources,
    ...sector.regulation.sources,
    ...sector.audience.sources,
  ]);
  return {
    ...sector,
    cohort: sector.code === '92' ? 'Federal, state and local government' : 'Private employers',
    rows,
    totals: {
      establishments: sumComplete(rows.map(row => row.establishments)),
      jobs: sumComplete(rows.map(row => row.jobs)),
      annualWages: sumComplete(rows.map(row => row.annualWages)),
    },
    households: HOUSEHOLD_ROWS,
    businessDynamics,
    jobsTrend,
    certifiedSuppliers: getCertifiedSupplierLookup(sector.code),
    nonemployer: {
      ...nonemployer,
      totals: {
        establishments: sumComplete(nonemployer.rows.map(row => row.establishments)),
        annualReceiptsUsd: sumComplete(nonemployer.rows.map(row => row.annualReceiptsUsd)),
      },
    },
    taxableSales: { code: sector.taxGroup, title, amount, status: status === 'F' ? 'final' : 'preliminary', period: NYC_TAX_PERIOD, unit: 'USD' },
    sources: [...sourceKeys].map(key => NYC_SOURCES[key]).concat(NYC_NES_SOURCE, NYC_NES_METHOD_SOURCES, businessDynamics.sources, jobsTrend.sources),
    limitations: SECTOR_LIMITS,
  };
}

export function getNYCAtlasBrief(): NYCAtlasBrief {
  const schoolSources = SCHOOLS.map(school => ({
    id: school.id,
    title: `${school.name} meal listing`,
    publisher: 'NYC Public Schools',
    url: school.url,
    scope: `Halal breakfast and lunch options were listed on ${NYC_CHECKED_ON}. Check the school’s menus for current service.`,
    use: 'Reference' as const,
  }));
  const activity = HOUSEHOLD_ROWS.map(households => {
    const { borough } = households;
    return {
      borough,
      households,
      school: SCHOOLS.find(school => school.boroughFips === borough.fips)!,
      finance: sectorRow(borough, '52'),
      counseling: FINANCIAL_COUNSELING[borough.fips],
      restaurants: qcewRow(borough.fips, '7225')?.[0] ?? null,
      cateringGroup: qcewRow(borough.fips, '7223')?.[0] ?? null,
      grocery: qcewRow(borough.fips, '4451')?.[0] ?? null,
      religionReport: countyReligionReport(borough),
    };
  });
  const relevant = [
    'boundaries', 'geosearch', 'population', 'censusRights', 'qcew', 'qcewDisclosure', 'blsRights', 'cityRights',
    'rights', 'ifn', 'baruch', 'baruchVenue', 'mcn', 'usbcci', 'usbcciVenue', 'habibiTech', 'counseling', 'arivaCounseling', 'arivaLocations',
    'queensMuseumProgram', 'queensMuseumRecap', 'queensMuseumMap',
    'restorationCounseling', 'restorationLocations', 'urbanUpboundCounseling', 'neighborhoodTrustCounseling', 'statenIslandFinancialEducation',
    ...HOUSEHOLD_SOURCE_KEYS,
  ] as const;
  const keySources = new Set<NYCSourceKey>([...relevant, ...MARKET_OPPORTUNITIES.flatMap(item => item.sources)]);
  return {
    title: 'Muslim markets in New York',
    scope: 'Five New York City boroughs. Explore finance and food-sector activity, household income and broadband, documented Islamic finance programs, financial counseling, halal school meals and adult religious affiliation research.',
    boroughs: NYC_BOROUGHS,
    activity,
    financeEvents: FINANCE_EVENTS,
    religion: RELIGION_REFERENCE,
    opportunities: MARKET_OPPORTUNITIES,
    sources: [...keySources].map(key => NYC_SOURCES[key]).concat(schoolSources, RELIGION_REFERENCE.sources, activity.map(row => row.religionReport)),
    limitations: [
      'Borough population estimates cover all ages. PRRI and Pew measure adult affiliation at different geographic scopes, so their shares use distinct denominators.',
      'Finance and Insurance figures cover all private employers reported in NAICS 52. Islamic finance program listings are dated examples. Their evidence is limited to the programs described by the organizers.',
      'Financial counseling listings identify one publicly listed general service per borough. Refer to each provider for current availability and appointment format.',
      'Food-sector counts include all covered private establishments in each cited NAICS group. The QCEW groups cover restaurants and other eating places, special food services, and grocery and convenience retailers.',
      'Five public school menu examples were verified on December 3, 2026. They illustrate institutional activity. Menus change and actual purchases need independent confirmation.',
      'Use consent-based buyer interviews, product requests, quotes and pilot orders to test demand for an offering. Religion is a protected category under New York City law.',
    ],
  };
}

const number = new Intl.NumberFormat('en-US');
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

function formatNumber(value: number | null, currency = false) {
  return value === null ? 'Unavailable' : (currency ? usd : number).format(value);
}

function prettySources(sources: readonly NYCSource[]) {
  return sources.map(item => `- ${item.title} · ${item.publisher} [${item.use}]\n  ${item.scope}\n  ${item.url}`).join('\n');
}

export function formatNYCCellularOnly({ cellularOnlyHouseholds, cellularOnlyPercent, totalHouseholds }: NYCHouseholdRow): string {
  return [
    `${cellularOnlyPercent.estimate.toFixed(1)}% of all households ±${cellularOnlyPercent.marginOfError.toFixed(1)} percentage points (approximate 90% margin)`,
    `${number.format(cellularOnlyHouseholds.estimate)} ±${number.format(cellularOnlyHouseholds.marginOfError)} of ${number.format(totalHouseholds.estimate)} ±${number.format(totalHouseholds.marginOfError)} households`,
  ].join(' · ');
}

function householdExport(rows: readonly NYCHouseholdRow[]): string[] {
  return [
    `HOUSEHOLD CONTEXT · U.S. Census Bureau · ${NYC_HOUSEHOLD_PERIOD}`,
    'Median household income is in 2025 inflation-adjusted USD. All ± values are 90% margins of error. Subscription shares and their percentage-point margins are calculated from the published household counts.',
    NYC_HOUSEHOLD_NOTE,
    NYC_CELLULAR_ONLY_NOTE,
    ...rows.flatMap(row => {
      const { borough, geoid, medianIncome, totalHouseholds, broadbandHouseholds, broadbandPercent } = row;
      return [
        [
          `${borough.name} · ${borough.county} · ${geoid}`,
          `${usd.format(medianIncome.estimate)} ±${usd.format(medianIncome.marginOfError)} median income`,
          `${number.format(broadbandHouseholds.estimate)} ±${number.format(broadbandHouseholds.marginOfError)} with broadband of ${number.format(totalHouseholds.estimate)} ±${number.format(totalHouseholds.marginOfError)} total households`,
          `${broadbandPercent.estimate.toFixed(1)}% ±${broadbandPercent.marginOfError.toFixed(1)} percentage points (approximate margin)`,
        ].join(' · '),
        NYC_CELLULAR_ONLY_LABEL + ' · ' + formatNYCCellularOnly(row),
      ];
    }),
  ];
}

function nonemployerExport({ nonemployer }: NYCSectorBrief): string[] {
  const lines = [`NONEMPLOYER ACTIVITY · U.S. Census Bureau · ${NYC_NES_YEAR} · Current USD`];
  if (nonemployer.scope) lines.push(nonemployer.scope);
  if (nonemployer.rows.every(row => row.status === 'outside scope')) return lines;
  for (const row of nonemployer.rows) {
    const borough = NYC_BOROUGHS.find(item => item.fips === row.countyFips)!;
    if (row.status === 'published') {
      lines.push(`${borough.name} (${row.countyFips}) · ${number.format(row.establishments)} establishments · ${usd.format(row.annualReceiptsUsd)} annual receipts · ${NYC_NES_NOISE[row.receiptsNoise]}`);
    } else {
      lines.push(`${borough.name} (${row.countyFips}) · No published row`);
    }
  }
  const { establishments, annualReceiptsUsd } = nonemployer.totals;
  lines.push(`Five-borough sum · ${formatNumber(establishments)} establishments · ${formatNumber(annualReceiptsUsd, true)} annual receipts`);
  lines.push(...NYC_NES_NOTES, 'The five-borough sum requires a published value for each county.');
  return lines;
}

function businessDynamicsExport({ businessDynamics: data }: NYCSectorBrief) {
  const { summary, rows, totals } = businessDynamicsReading(data);
  const lines = [businessDynamicsHeading + ' · ' + data.period, summary];
  if (rows.length) lines.push(
    'Borough · Openings · Closings',
    ...rows.map(row => [row.borough, row.openings, row.closings].join(' · ')),
    ['Five-borough sum', totals.openings, totals.closings].join(' · '),
    data.scope, ...data.notes,
  );
  return lines;
}

export function formatNYCSectorBrief(code: string): string {
  const brief = getNYCSectorBrief(code);
  if (brief === null) return '';
  const trend = jobsTrendReading(brief.jobsTrend);
  return [
    `FLOW / NYC INDUSTRY · NAICS ${brief.code}`,
    brief.title,
    `Example · ${brief.example}`,
    `Sources checked ${NYC_CHECKED_ON}`,
    '',
    brief.marketReading,
    '',
    `Borough activity · ${brief.cohort} · ${NYC_QCEW_PERIOD}`,
    ...brief.rows.map(row => `${row.borough.name} (${row.borough.fips}) · ${formatNumber(row.establishments)} establishments · ${formatNumber(row.jobs)} jobs · ${formatNumber(row.annualWages, true)} annual wages · ${row.status}\n${row.url}`),
    `Five-borough totals · ${formatNumber(brief.totals.establishments)} establishments · ${formatNumber(brief.totals.jobs)} jobs · ${formatNumber(brief.totals.annualWages, true)} annual wages`,
    '',
    jobsTrendHeading + ' · ' + trend.scope, trend.summary,
    ['Borough', jobsTrendPriorLabel, jobsTrendCurrentLabel, 'Change'].join(' · '),
    ...trend.rows.map(row => [row.borough, row.prior, row.current, row.change].join(' · ')),
    ['Five-borough sum', trend.totals.prior, trend.totals.current, trend.totals.change].join(' · '), trend.note,
    '',
    ...nonemployerExport(brief),
    '',
    ...businessDynamicsExport(brief),
    '',
    `Taxable sales and purchases · ${brief.taxableSales.title} (NAICS ${brief.taxableSales.code}) · ${brief.taxableSales.period} · ${formatNumber(brief.taxableSales.amount, true)} USD · ${brief.taxableSales.status}`,
    '',
    ...householdExport(brief.households),
    '',
    `Demand · ${brief.demand.text}`,
    `Competition · ${brief.competition.text}`,
    '',
    brief.certifiedSuppliers.title,
    brief.certifiedSuppliers.coverage,
    brief.certifiedSuppliers.scope,
    brief.certifiedSuppliers.instructions,
    brief.certifiedSuppliers.limit,
    `${brief.certifiedSuppliers.example.title} · ${brief.certifiedSuppliers.example.url}`,
    `${brief.certifiedSuppliers.directory.title} · ${brief.certifiedSuppliers.directory.url}`,
    '',
    `Regulation · ${brief.regulation.text}`,
    `Customers and buyers · ${brief.audience.text}`,
    `Pilot · ${brief.pilot}`,
    '',
    'HOW TO READ THE DATA',
    ...brief.limitations,
    '',
    'SOURCES AND REUSE',
    prettySources(brief.sources),
  ].join('\n');
}

export function formatNYCAtlasBrief(): string {
  const brief = getNYCAtlasBrief();
  const boroughNames = new Map(brief.boroughs.map(borough => [borough.fips, borough.name]));
  return [
    'FLOW / MUSLIM MARKETS IN NEW YORK',
    brief.scope,
    `Sources checked ${NYC_CHECKED_ON}`,
    '',
    'DOCUMENTED ISLAMIC FINANCE PROGRAMS',
    'Coverage by borough · examples in these sources',
    ...brief.boroughs.map(borough => {
      const count = brief.financeEvents.filter(event => event.boroughFips === borough.fips).length;
      return `${borough.name} (${borough.fips}) · ${count} documented ${count === 1 ? 'example' : 'examples'}`;
    }),
    '',
    ...brief.financeEvents.map(event => [
      `${event.title} · ${event.date} · ${event.format} · ${boroughNames.get(event.boroughFips)} · ${event.venue}`,
      `${event.evidenceType} · ${event.scope}`,
      ...financeEventSources(event).map(item => item.url),
    ].join('\n')),
    '',
    `GENERAL FINANCE AND INSURANCE · NAICS 52 · Private employers · ${NYC_QCEW_PERIOD}`,
    ...brief.activity.map(row => `${row.borough.name} (${row.borough.fips}) · ${formatNumber(row.finance.establishments)} establishments · ${formatNumber(row.finance.jobs)} jobs · ${formatNumber(row.finance.annualWages, true)} annual wages in USD\n${row.finance.url}`),
    '',
    'FREE FINANCIAL COUNSELING · GENERAL COMMUNITY SERVICES',
    NYC_COUNSELING_SCOPE,
    NYC_SOURCES.counseling.url,
    ...brief.activity.map(({ borough, counseling }) => [
      `${borough.name} (${borough.fips}) · ${counseling.venue}`,
      counseling.address,
      counseling.offering,
      ...counseling.sources.map(item => item.url),
    ].join('\n')),
    '',
    'LOCAL RESEARCH FOR AN INVESTING PILOT',
    ...[brooklynFinancialEducation, baruchScreeningPractice, baruchMusaffa, queensLanguageAccess, statenIslandInvestHalal, statenIslandFinancialEducation].flatMap(resource => [
      '', resource.title, resource.period, resource.finding,
      ...resource.sources.map(source => source.title + ' · ' + source.url),
    ]),
    '',
    'Choose a borough launch plan · https://flowworkshop.vercel.app' + boroughInvestingPlansPath,
    '',
    ...householdExport(brief.activity.map(row => row.households)),
    '',
    `FOOD AND GROCERY · Population as of ${NYC_POPULATION_PERIOD} · ${NYC_QCEW_PERIOD}`,
    ...brief.activity.map(row => [
      `${row.borough.name} (${row.borough.fips}) · ${formatNumber(row.borough.population)} residents`,
      `${formatNumber(row.restaurants)} restaurant establishments · ${formatNumber(row.cateringGroup)} special food service establishments · ${formatNumber(row.grocery)} grocery and convenience establishments.`,
      `Halal school menu example · ${row.school.name}, ${row.school.address}\n${row.school.url}`,
    ].join('\n')),
    '',
    summerHalalMeals.title.toUpperCase(),
    summerHalalMeals.period,
    `${summerHalalMeals.total} listed summer halal meal locations citywide`,
    ...brief.boroughs.map(borough => `${borough.name} · ${summerHalalMealCount(borough.id)}`),
    summerHalalMeals.queensNote,
    summerHalalMeals.method,
    summerHalalMeals.limit,
    '',
    'AFFILIATION RESEARCH',
    brief.religion.cityFinding,
    brief.religion.queensFinding,
    affiliationSummary,
    brief.religion.methodology,
    brief.religion.reuse,
    NYC_SOURCES.prri.url,
    brief.religion.comparison,
    brief.religion.pewDisclaimer,
    brief.religion.congregations,
    '',
    'MARKET EVIDENCE',
    ...brief.opportunities.map(opportunity => `${opportunity.title} · ${opportunity.body}`),
    '',
    'HOW TO READ THE DATA',
    ...brief.limitations,
    '',
    'SOURCES AND REUSE',
    prettySources(brief.sources),
  ].join('\n');
}
