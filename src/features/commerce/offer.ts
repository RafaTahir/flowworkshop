import { isReleasedCity, type ReleasedCityId } from '../../data/cityReleases.ts';

export type MarketWorkbookPair = { first: ReleasedCityId; second: ReleasedCityId };
export type MarketWorkbookOrder = MarketWorkbookPair & { sessionId: string } & (
  { state: 'open'; resumeUrl: string }
  | { state: 'paid' | 'pending' | 'expired' | 'refunded' | 'disputed' }
);
export type MarketWorkbookStatus = {
  available: boolean;
  mode: 'test' | 'live' | null;
  order?: MarketWorkbookOrder;
};

export const marketWorkbookOffer = {
  name: 'Market Decision Workbook',
  priceCents: 3900,
  currency: 'USD',
  priceLabel: 'US$39',
  path: '/pricing',
  endpoint: '/api/market-workbook',
  recoveryDays: 90,
} as const;

export function readMarketWorkbookPair(first: unknown, second: unknown): MarketWorkbookPair | null {
  return typeof first === 'string' && typeof second === 'string' && first !== second
    && isReleasedCity(first) && isReleasedCity(second) ? { first, second } : null;
}

export function marketWorkbookPricingPath(pair?: MarketWorkbookPair | null) {
  if (!pair) return marketWorkbookOffer.path;
  return marketWorkbookOffer.path + '?' + new URLSearchParams({ city: pair.first, compare: pair.second });
}
