import { boroughGeography } from './boroughAtlasRoute.ts';
import { businessDynamicsSnapshot, bdsCountySectorCsv, bdsDataYear } from './businessDynamicsSnapshot.ts';
import type { NYCSectorCode } from './sectorNames.ts';
import type { NYCSource } from './sources.ts';

export const NYC_BDS_YEAR = bdsDataYear;
export const NYC_BDS_PERIOD = `March ${NYC_BDS_YEAR - 1} to March ${NYC_BDS_YEAR}`;

export const NYC_BDS_SOURCE = {
  id: 'bds-2023-county-sector',
  title: '2023 Business Dynamics Statistics county-by-sector CSV (275 MB)',
  publisher: 'U.S. Census Bureau',
  url: bdsCountySectorCsv,
  use: 'Data',
  scope: 'Employer establishment openings and closings by county and 2017 NAICS sector. Released September 25, 2025.',
} as const satisfies NYCSource;

export const NYC_BDS_METHOD_SOURCE = {
  id: 'bds-methodology',
  title: 'Business Dynamics Statistics methodology',
  publisher: 'U.S. Census Bureau',
  url: 'https://www.census.gov/programs-surveys/bds/documentation/methodology.html',
  use: 'Reference',
  scope: 'March payroll reference periods, measurement of establishment openings and closings, disclosure protection, and publication flags.',
} as const satisfies NYCSource;

export const NYC_BDS_DATASETS_SOURCE = {
  id: 'bds-datasets',
  title: 'Business Dynamics Statistics datasets',
  publisher: 'U.S. Census Bureau',
  url: 'https://www.census.gov/programs-surveys/bds/data.Datasets.html',
  use: 'Reference',
  scope: 'Census download index, including County by Sector under Two-Way Datasets.',
} as const satisfies NYCSource;

export const NYC_BDS_FLAGS = {
  D: 'Withheld for confidentiality',
  S: 'Withheld for data quality',
  X: 'Structurally missing or zero',
  N: 'Rate unavailable',
} as const;

const NYC_BDS_SOURCES = [NYC_BDS_DATASETS_SOURCE, NYC_BDS_METHOD_SOURCE, NYC_BDS_SOURCE] as const;
const NYC_BDS_NOTES = [
  'An opening goes from zero to positive paid employment between the two March 12 payroll periods. A closing goes from positive to zero. Census excludes temporary shutdowns it can identify.',
  'Census protects confidentiality by suppressing some cells and applying statistical noise. Each five-borough total is a Flow sum shown only when all five values are published for that measure.',
  'A firm can have several employer locations. Use the counts to choose where to research buyers, then verify their purchasing needs directly.',
] as const;

const DEFAULT_SCOPE = 'Census uses 2017 NAICS and excludes self-employed people, private households, and most government establishments.';
const PUBLIC_ADMINISTRATION_SCOPE = 'Public Administration is outside the Census Business Dynamics Statistics employer coverage.';

const SECTOR_SCOPES: Partial<Record<Exclude<NYCSectorCode, '92'>, string>> = {
  '11': 'Agriculture covers forestry, fishing, hunting, and support activities for agriculture and forestry (113–115). Crop production (111) and animal production and aquaculture (112) are excluded.',
  '48-49': 'Rail transportation (482) and the Postal Service (491) are excluded.',
  '52': 'Selected pension, health, welfare, and vacation funds, trusts, estates, and agency accounts are excluded.',
  '54': 'Offices of notaries (541120) are excluded.',
  '81': 'Private household employers (814) are excluded.',
};

type Borough = typeof boroughGeography[number];
type PublicationFlag = keyof typeof NYC_BDS_FLAGS;
type SourceValue = number | PublicationFlag | null;
type Measure = number | null;

export type BusinessDynamics = {
  sectorCode: NYCSectorCode;
  status: 'published' | 'outside scope';
  year: typeof NYC_BDS_YEAR;
  period: string;
  scope: string;
  notes: readonly string[];
  sources: readonly NYCSource[];
  rows: readonly {
    borough: Borough;
    countyFips: Borough['fips'];
    openings: Measure;
    closings: Measure;
    openingFlag: PublicationFlag | null;
    closingFlag: PublicationFlag | null;
  }[];
  totals: { openings: Measure; closings: Measure };
};

function sumComplete(values: readonly Measure[]): Measure {
  return values.reduce<Measure>((sum, value) => sum === null || value === null ? null : sum + value, 0);
}

export function getBusinessDynamics(sectorCode: NYCSectorCode): BusinessDynamics {
  const sector = sectorCode === '92' ? null : businessDynamicsSnapshot[sectorCode];
  const scope = sectorCode === '92' ? PUBLIC_ADMINISTRATION_SCOPE : [SECTOR_SCOPES[sectorCode], DEFAULT_SCOPE].filter(Boolean).join(' ');
  const rows = boroughGeography.map(borough => {
    const [opening, closing]: readonly [SourceValue, SourceValue] = sector?.[borough.fips] ?? [null, null];
    return {
      borough,
      countyFips: borough.fips,
      openings: typeof opening === 'number' ? opening : null,
      closings: typeof closing === 'number' ? closing : null,
      openingFlag: typeof opening === 'string' ? opening : null,
      closingFlag: typeof closing === 'string' ? closing : null,
    };
  });

  return {
    sectorCode,
    status: sector ? 'published' : 'outside scope',
    year: NYC_BDS_YEAR,
    period: NYC_BDS_PERIOD,
    scope,
    notes: NYC_BDS_NOTES,
    sources: NYC_BDS_SOURCES,
    rows,
    totals: {
      openings: sumComplete(rows.map(row => row.openings)),
      closings: sumComplete(rows.map(row => row.closings)),
    },
  };
}
