import { releasedCities, type ReleasedCityId } from './cityReleases.ts';

export type MarketRegion = { name: string; ids: readonly ReleasedCityId[]; slug: string };

export const marketRegions: readonly MarketRegion[] = [
  'World', ...new Set(releasedCities.map(city => city.region)),
].map(name => ({
  name, slug: name.toLowerCase().replace(/\s+/g, '-'),
  ids: releasedCities.filter(city => name === 'World' || city.region === name).map(city => city.id),
}));

export function validateMarketRegion(ids: readonly ReleasedCityId[], region: string) {
  const expected = marketRegions.find(item => item.name === region)?.ids;
  if (!expected || expected.length !== ids.length || ids.some((id, index) => id !== expected[index])) {
    throw new RangeError('A regional report must include each published city in directory order.');
  }
}

export const marketRegionPath = (region: MarketRegion, format: 'pdf' | 'xlsx' | 'zip') =>
  '/markets/flow-' + region.slug + '-markets.' + format;
