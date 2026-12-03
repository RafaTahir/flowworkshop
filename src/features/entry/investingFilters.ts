export const investingFilters = {
  all: 'All products',
  screening: 'Screening',
  selfDirected: 'Self-directed',
  managed: 'Managed',
  fund: 'Fund',
  mainstream: 'Mainstream membership',
} as const;

export const investingGuideSections = [
  { id: 'fi-products', label: 'Products', heading: 'Compare US products' },
  { id: 'fi-demand', label: 'NYC demand', heading: 'What the evidence says about NYC demand' },
  { id: 'fi-checks', label: 'Launch checks', heading: 'What to check before launch' },
] as const;

export type InvestingFilter = keyof typeof investingFilters;

export function isInvestingFilter(input: string | null): input is InvestingFilter {
  return input !== null && Object.prototype.hasOwnProperty.call(investingFilters, input);
}

export function investingFilterHref(filter: InvestingFilter) {
  return filter === 'all' ? '#/nyc/investing' : '#/nyc/investing?filter=' + filter;
}
