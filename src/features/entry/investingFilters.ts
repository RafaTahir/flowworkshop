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

const servicePhrases: Record<InvestingFilter, readonly string[]> = {
  all: ['all', 'everything'],
  screening: ['screen stocks', 'stock screening', 'check a stock'],
  selfDirected: ['trade stocks', 'pick my own stocks', 'choose my own stocks', 'self directed trading'],
  managed: ['managed investing', 'managed portfolio', 'have someone manage my investments'],
  fund: ['funds', 'etf', 'etfs', 'invest in a fund'],
  mainstream: ['mainstream', 'brokerage membership'],
};

export function spokenInvestingFilter(text: string): InvestingFilter | null {
  const phrase = text.trim().toLowerCase().replace(/[.!?]+$/, '').replace(/[-‐‑–]/g, ' ')
    .replace(/^(?:please )?(?:show me |compare |i want to )?/, '').replace(/\s+please$/, '').replace(/\s+/g, ' ').trim();
  for (const key of Object.keys(investingFilters) as InvestingFilter[]) {
    const label = investingFilters[key].toLowerCase().replace(/-/g, ' ');
    if (phrase === label || servicePhrases[key].includes(phrase)) return key;
  }
  return null;
}

export const annualBalances = [100, 1000, 10000, 25000] as const;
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
