import { SEA_REGION, seaMarket } from './seaFocus.ts';
import type { GlobeCity } from '../data/globeCities.ts';

/** Global search and the directory share matching rules, but not hidden region state. */
function normalized(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ');
}

export function findCityGuides(cities: readonly GlobeCity[], query: string, region = 'All'): GlobeCity[] {
  const search = normalized(query);
  return cities.filter(city => (region === 'All' || (region === SEA_REGION ? !!seaMarket(city.id) : city.region === region))
    && normalized(`${city.name} ${city.country} ${city.industries.join(' ')}`).includes(search));
}
