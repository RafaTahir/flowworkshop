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

export const annualBalances = [1000, 10000, 25000] as const;
export type AnnualBalance = typeof annualBalances[number];
export const defaultAnnualBalance: AnnualBalance = 10000;

export function readAnnualBalance(value: string | null): AnnualBalance | null {
  return annualBalances.find(balance => String(balance) === value) ?? null;
}

export function isInvestingFilter(input: string | null): input is InvestingFilter {
  return input !== null && Object.prototype.hasOwnProperty.call(investingFilters, input);
}

export function investingFilterHref(filter: InvestingFilter, balance: AnnualBalance | null = null) {
  const params = new URLSearchParams();
  if (filter !== 'all') params.set('filter', filter);
  if (balance !== null) params.set('balance', String(balance));
  return '#/nyc/investing' + (params.size ? '?' + params.toString() : '');
}
