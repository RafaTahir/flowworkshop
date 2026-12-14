import { boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';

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

const fundNames = {
  HLAL: 'wahed ftse usa sharia etf',
  SPUS: 'sp funds sp 500 sharia industry exclusions etf',
} as const;
export type FundTicker = keyof typeof fundNames;
const robinhoodProducts = [
  { label: 'Robinhood cash account', product: 'Robinhood self-directed cash account', filter: 'selfDirected',
    aliases: ['robinhood cash account', 'robinhood cash brokerage account', 'robinhood self directed cash account'] },
  { label: 'Robinhood Gold', product: 'Robinhood Gold', filter: 'mainstream', aliases: ['robinhood gold', 'robinhood gold membership'] },
] as const;
const namedProviderProducts = [
  { product: 'Zoya Pro', filter: 'screening', aliases: ['zoya', 'zoya pro'] },
  { product: 'Penny Pro', filter: 'screening', aliases: ['penny', 'penny pro', 'penny halal portfolio tracker'] },
  { product: 'halal.sh Plus', filter: 'screening', aliases: [
    'halal.sh', 'halal.sh plus', 'halal dot sh', 'halal dot sh plus', 'halal sh', 'halal sh plus',
  ] },
  { product: 'Musaffa Premium', filter: 'screening', aliases: ['musaffa premium'] },
  ...robinhoodProducts,
] as const satisfies readonly { product: string; filter: InvestingFilter; aliases: readonly string[] }[];
export type ServiceChoice = { filter: InvestingFilter; fund?: FundTicker; product?: typeof namedProviderProducts[number]['product'] };
export type ServiceRecovery = { message: string; choices?: readonly (ServiceChoice & { label: string })[] };

function namedFund(phrase: string): FundTicker | undefined {
  const subject = phrase.replace(/^the /, '');
  for (const ticker of Object.keys(fundNames) as FundTicker[]) {
    const symbol = ticker.toLowerCase();
    const name = fundNames[ticker];
    if ([symbol, symbol + ' etf', symbol + ' fund', name, name + ' ' + symbol].includes(subject)) return ticker;
  }
}

export function spokenInvestingService(text: string): ServiceChoice | ServiceRecovery | null {
  const phrase = text.toLowerCase().trim().replace(/[.!?]+$/, '')
    .replace(/[-‐‑–()]/g, ' ').replace(/\b([a-z])\./g, '$1 ')
    .replace(/\bs\s*(?:&|and)\s*p\b/g, 'sp').replace(/\s+/g, ' ').trim()
    .replace(/\b(?:[a-z] )+[a-z]\b/g, letters => letters.replace(/ /g, ''))
    .replace(/\bshariah\b/g, 'sharia').replace(/\bfive hundred\b/g, '500').replace(/\bfootsie\b/g, 'ftse')
    .replace(/\brobin hood\b/g, 'robinhood')
    .replace(/^(?:please )?(?:(?:can|could) you )?(?:i (?:want|would like) to )?(?:show me |compare |open |see |tell me about |what is )?(?:the )?/, '')
    .replace(/,? please$/, '');

  if (['robinhood', 'robinhood cash', 'robinhood account', 'robinhood brokerage account'].includes(phrase)) {
    return { message: 'Which Robinhood product would you like to compare?', choices: robinhoodProducts };
  }
  const provider = namedProviderProducts.find(row => row.aliases.some(alias => alias === phrase));
  if (provider) return { filter: provider.filter, product: provider.product };
  const fund = namedFund(phrase);
  if (fund) return { filter: 'fund', fund };
  const pair = phrase.split(/ (?:and|with|versus|vs\.?|to) /);
  if (pair.length === 2 && namedFund(pair[0]) && namedFund(pair[1])) return { filter: 'fund' };
  if (/^(?:(?:both|two) )?(?:halal |islamic |sharia(?: compliant)? )?(?:funds?|etfs?|exchange traded funds?)$/.test(phrase)) return { filter: 'fund' };
  for (const key of Object.keys(investingFilters) as InvestingFilter[]) {
    const label = investingFilters[key].toLowerCase().replace(/-/g, ' ');
    if (phrase === label || servicePhrases[key].includes(phrase)) return { filter: key };
  }
  return null;
}

export function spokenInvestingFilter(text: string): InvestingFilter | null {
  const request = spokenInvestingService(text);
  return request && 'filter' in request ? request.filter : null;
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

export type InvestingArea = AtlasBoroughId | 'citywide';

export function readInvestingArea(value: string | null): InvestingArea | null {
  if (value === 'citywide') return value;
  return boroughGeography.find(row => row.id === value)?.id ?? null;
}

export function investingFilterHref(filter: InvestingFilter, balance: AnnualBalance | null = null, area: InvestingArea | null = null) {
  const params = new URLSearchParams();
  if (filter !== 'all') params.set('filter', filter);
  if (balance !== null) params.set('balance', String(balance));
  if (area) params.set('borough', area);
  return '#/nyc/investing' + (params.size ? '?' + params.toString() : '');
}
