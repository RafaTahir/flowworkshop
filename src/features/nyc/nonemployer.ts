import type { NYCBoroughFips } from './index.ts';
import type { NYCSectorCode } from './sectors.ts';
import type { NYCSource } from './sources.ts';

export const NYC_NES_SECTOR_CODES = [
  '11', '21', '22', '23', '31-33', '42', '44-45', '48-49', '51', '52', '53', '54', '56', '61', '62', '71', '72', '81',
] as const satisfies readonly NYCSectorCode[];

export type NYCNesIndustryCode = NYCSectorCode | '00';
export type NYCNesNoiseFlag = 'G' | 'H' | 'J';

export const NYC_NES_YEAR = '2024';
export const NYC_NES_SOURCE = {
  id: 'nes-2024-county',
  title: '2024 Nonemployer Statistics county file',
  publisher: 'U.S. Census Bureau',
  url: 'https://www2.census.gov/programs-surveys/nonemployer-statistics/datasets/2024/historical-datasets/nonemp24co.zip',
  use: 'Data',
  scope: 'Published Sept. 29, 2026. Verified Dec. 3, 2026. County nonemployer establishment counts and total annual receipts.',
} as const satisfies NYCSource;

export const NYC_NES_METHOD_SOURCES = [
  {
    id: 'nes-2024-release',
    title: '2024 Nonemployer Statistics release',
    publisher: 'U.S. Census Bureau',
    url: 'https://www.census.gov/newsroom/press-releases/2026/2024-nonemployer-statistics.html',
    use: 'Reference',
    scope: 'Reference year, business coverage, 2022 NAICS vintage and geographic coverage.',
  },
  {
    id: 'nes-2024-layout',
    title: 'NES county file record layout',
    publisher: 'U.S. Census Bureau',
    url: 'https://www2.census.gov/programs-surveys/nonemployer-statistics/technical-documentation/record-layouts/county-record-layout/county_record_layout_2017.txt',
    use: 'Reference',
    scope: 'County FIPS keys, NAICS codes, establishment counts, receipts in thousands of dollars and receipts noise flags.',
  },
  {
    id: 'nes-methodology',
    title: 'NES methodology',
    publisher: 'U.S. Census Bureau',
    url: 'https://www.census.gov/programs-surveys/nonemployer-statistics/technical-documentation/methodology.html',
    use: 'Reference',
    scope: 'Business scope, industry classification, location, data quality and disclosure avoidance.',
  },
  {
    id: 'nes-reuse',
    title: 'Census public-use citation guidance',
    publisher: 'U.S. Census Bureau',
    url: 'https://www.census.gov/about/policies/citation.html',
    use: 'Reference',
    scope: 'Credit the Census Bureau for the original county data and identify any calculations by Flow.',
  },
] as const satisfies readonly NYCSource[];

export const NYC_NES_NOISE = {
  G: 'Low noise (less than 2%)',
  H: 'Moderate noise (2% to under 5%)',
  J: 'High noise (5% or more)',
} as const satisfies Readonly<Record<NYCNesNoiseFlag, string>>;

export const NYC_NES_NOTES = [
  'Counts cover businesses without paid employees that are subject to federal income tax and meet the annual receipts threshold of $1,000, or $1 for Construction. Most locations use business mailing addresses. Use these figures alongside payroll employment data and verify where providers operate.',
  'Annual receipts are published in thousands of current dollars and converted to USD. Census perturbs receipts for disclosure protection. The receipt noise flag describes the degree of perturbation.',
  'The county file publishes Manufacturing (31-33), Retail Trade (44-45) and Transportation and Warehousing (48-49) as single sector ranges. Census applies 2022 NAICS with program-specific exclusions, recodes and imputation.',
  'Publication requires at least three establishments. Census can also withhold cells for data quality. County rows absent from the release are shown as unavailable.',
] as const;

const SECTOR_SCOPE: Readonly<Partial<Record<NYCNesIndustryCode, string>>> = {
  '00': 'All 18 sectors in the Census nonemployer scope. The publisher reports this county aggregate directly.',
  '11': 'Covers agricultural support, forestry, fishing and hunting. Crop production (111) and animal production and aquaculture (112) are excluded.',
  '21': 'Census can reclassify oil and gas extraction (2111) returns in areas without production to other financial investment activities (5239).',
  '44-45': 'Census reclassifies new-car dealers (44111) to used-car dealers (44112) in nonemployer tabulations.',
  '48-49': 'The postal service (491) is excluded. Census reclassifies rail transportation (482) to support activities for transportation (488).',
  '52': 'Funds, trusts and other financial vehicles (525) are excluded. The sector can include oil and gas extraction returns reclassified by Census.',
  '55': 'Management of Companies and Enterprises is outside the 2024 Nonemployer Statistics program scope.',
  '62': 'Census reclassifies hospital records (622) to other ambulatory health care services (6219).',
  '81': 'Private households (814) are excluded.',
  '92': 'Public Administration is outside the 2024 Nonemployer Statistics program scope.',
};

type SourceIndustryCode = typeof NYC_NES_SECTOR_CODES[number] | '00';
type SourceRow = readonly [establishments: number, receiptsThousandsUsd: number, noiseFlag: NYCNesNoiseFlag];
type SourceCounty = Readonly<Partial<Record<SourceIndustryCode, SourceRow>>>;

// Subset of nonemp24co.txt, joined on ST and CTY and keyed by published NAICS.
// Each row retains ESTAB, RCPTOT and RCPTOT_N_F. Both value flags are blank for these published rows.
const COUNTY_ROWS: Readonly<Record<NYCBoroughFips, SourceCounty>> = {
  '36005': {
    '00': [146089, 6172971, 'G'],
    '11': [81, 3710, 'G'],
    '21': [23, 877, 'H'],
    '22': [686, 10900, 'G'],
    '23': [9286, 355378, 'G'],
    '31-33': [1904, 56256, 'G'],
    '42': [1805, 140998, 'G'],
    '44-45': [9044, 422934, 'G'],
    '48-49': [48568, 2400175, 'G'],
    '51': [1131, 38257, 'G'],
    '52': [1089, 51876, 'G'],
    '53': [6388, 1034120, 'G'],
    '54': [8272, 288835, 'G'],
    '56': [13919, 247780, 'G'],
    '61': [2378, 44341, 'G'],
    '62': [16930, 463955, 'G'],
    '71': [4026, 103436, 'G'],
    '72': [4090, 103422, 'G'],
    '81': [16469, 405721, 'G'],
  },
  '36047': {
    '00': [354355, 22975270, 'G'],
    '11': [138, 3099, 'G'],
    '21': [22, 2209, 'G'],
    '22': [168, 11515, 'G'],
    '23': [21863, 1012847, 'G'],
    '31-33': [2637, 172046, 'G'],
    '42': [5762, 1087009, 'G'],
    '44-45': [18924, 1778881, 'G'],
    '48-49': [81783, 4640923, 'G'],
    '51': [9571, 478664, 'G'],
    '52': [4398, 461282, 'G'],
    '53': [34704, 5473173, 'G'],
    '54': [54236, 3438022, 'G'],
    '56': [20844, 554865, 'G'],
    '61': [11650, 313848, 'G'],
    '62': [24271, 1149237, 'G'],
    '71': [32638, 1242153, 'G'],
    '72': [7322, 275850, 'G'],
    '81': [23424, 879647, 'G'],
  },
  '36061': {
    '00': [236654, 24797253, 'G'],
    '11': [109, 6395, 'G'],
    '21': [22, 1344, 'G'],
    '22': [322, 52897, 'G'],
    '23': [5179, 316806, 'G'],
    '31-33': [1779, 152422, 'G'],
    '42': [4324, 1341940, 'G'],
    '44-45': [9936, 1254030, 'G'],
    '48-49': [16287, 833366, 'G'],
    '51': [6742, 553123, 'G'],
    '52': [19358, 3175511, 'G'],
    '53': [33537, 6536285, 'G'],
    '54': [52180, 5144955, 'G'],
    '56': [10188, 430912, 'G'],
    '61': [7849, 213619, 'G'],
    '62': [17195, 1400615, 'G'],
    '71': [34739, 2454432, 'G'],
    '72': [3565, 210677, 'G'],
    '81': [13343, 717924, 'G'],
  },
  '36081': {
    '00': [310541, 16511355, 'G'],
    '11': [132, 4529, 'G'],
    '21': [12, 672, 'G'],
    '22': [165, 7752, 'G'],
    '23': [28884, 1195401, 'G'],
    '31-33': [2433, 124531, 'G'],
    '42': [5546, 934635, 'G'],
    '44-45': [17248, 1080497, 'G'],
    '48-49': [80480, 4859229, 'G'],
    '51': [4001, 141353, 'G'],
    '52': [4443, 388417, 'G'],
    '53': [25851, 3117934, 'G'],
    '54': [29852, 1457845, 'G'],
    '56': [26443, 584143, 'G'],
    '61': [6719, 130357, 'G'],
    '62': [22653, 820946, 'G'],
    '71': [16538, 450525, 'G'],
    '72': [9413, 317461, 'G'],
    '81': [29728, 895128, 'G'],
  },
  '36085': {
    '00': [49003, 3043281, 'G'],
    '11': [34, 2545, 'G'],
    '22': [11, 2895, 'H'],
    '23': [4361, 341933, 'G'],
    '31-33': [348, 21653, 'G'],
    '42': [1031, 191991, 'G'],
    '44-45': [3561, 261907, 'G'],
    '48-49': [9358, 523112, 'G'],
    '51': [500, 17542, 'G'],
    '52': [1178, 142436, 'G'],
    '53': [5567, 550607, 'G'],
    '54': [6847, 396002, 'G'],
    '56': [3850, 101536, 'G'],
    '61': [1693, 40273, 'G'],
    '62': [4091, 189864, 'G'],
    '71': [2094, 80373, 'G'],
    '72': [849, 38087, 'G'],
    '81': [3628, 140186, 'G'],
  },
};

const COUNTY_FIPS = Object.keys(COUNTY_ROWS) as NYCBoroughFips[];

export type NYCNesCountyRow =
  | Readonly<{ countyFips: NYCBoroughFips; status: 'published'; establishments: number; annualReceiptsUsd: number; receiptsNoise: NYCNesNoiseFlag }>
  | Readonly<{ countyFips: NYCBoroughFips; status: 'not published' | 'outside scope'; establishments: null; annualReceiptsUsd: null; receiptsNoise: null }>;

export type NYCNesSector = Readonly<{
  code: NYCNesIndustryCode;
  scope: string | null;
  rows: readonly NYCNesCountyRow[];
}>;

export function getNYCNonemployerSector(code: NYCNesIndustryCode): NYCNesSector {
  const outsideScope = code === '55' || code === '92';
  return {
    code,
    scope: SECTOR_SCOPE[code] ?? null,
    rows: COUNTY_FIPS.map((countyFips): NYCNesCountyRow => {
      const row = outsideScope ? undefined : COUNTY_ROWS[countyFips][code];
      if (row === undefined) return {
        countyFips,
        status: outsideScope ? 'outside scope' : 'not published',
        establishments: null,
        annualReceiptsUsd: null,
        receiptsNoise: null,
      };
      const [establishments, receiptsThousandsUsd, receiptsNoise] = row;
      return {
        countyFips,
        status: 'published',
        establishments,
        annualReceiptsUsd: receiptsThousandsUsd * 1_000,
        receiptsNoise,
      };
    }),
  };
}
