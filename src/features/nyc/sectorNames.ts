export const NYC_SECTOR_CODES = ['11', '21', '22', '23', '31-33', '42', '44-45', '48-49', '51', '52', '53', '54', '55', '56', '61', '62', '71', '72', '81', '92'] as const;
export type NYCSectorCode = typeof NYC_SECTOR_CODES[number];

export const NYC_SECTOR_NAMES: Record<NYCSectorCode, string> = {
  '11': 'Agriculture, Forestry, Fishing and Hunting',
  '21': 'Mining, Quarrying, and Oil and Gas Extraction',
  '22': 'Utilities',
  '23': 'Construction',
  '31-33': 'Manufacturing',
  '42': 'Wholesale Trade',
  '44-45': 'Retail Trade',
  '48-49': 'Transportation and Warehousing',
  '51': 'Information',
  '52': 'Finance and Insurance',
  '53': 'Real Estate and Rental and Leasing',
  '54': 'Professional, Scientific, and Technical Services',
  '55': 'Management of Companies and Enterprises',
  '56': 'Administrative and Support and Waste Management and Remediation Services',
  '61': 'Educational Services',
  '62': 'Health Care and Social Assistance',
  '71': 'Arts, Entertainment, and Recreation',
  '72': 'Accommodation and Food Services',
  '81': 'Other Services (except Public Administration)',
  '92': 'Public Administration',
};

export function isNYCSectorCode(code: string): code is NYCSectorCode {
  return Object.prototype.hasOwnProperty.call(NYC_SECTOR_NAMES, code);
}

export const industryMeasures = {
  employers: 'Payroll employers',
  jobsTrend: 'Change in jobs',
  nonemployers: 'Businesses without paid employees',
  openings: 'Openings and closings',
} as const;
export type IndustryMeasure = keyof typeof industryMeasures;

export function readIndustryMeasure(value: string | null): IndustryMeasure {
  return value !== null && Object.prototype.hasOwnProperty.call(industryMeasures, value) ? value as IndustryMeasure : 'employers';
}

export function industryMeasurePath(path: string, measure: IndustryMeasure) {
  return measure === 'employers' ? path : path + '?measure=' + measure;
}

export function industryBriefFilename(code: NYCSectorCode) {
  return `flow-nyc-industry-${code}.txt`;
}

export function industryBriefDownloadPath(code: NYCSectorCode) {
  return `/nyc/industries/${code}/${industryBriefFilename(code)}`;
}
