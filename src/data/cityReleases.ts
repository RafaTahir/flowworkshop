import { GLOBE_CITIES } from './globeCities.ts';

const releasedCityIds = [
  'new-york', 'singapore', 'kuala-lumpur',
  'london', 'bangkok', 'manila', 'jakarta', 'ho-chi-minh-city', 'sydney',
  'san-francisco', 'toronto', 'mexico-city', 'sao-paulo',
] as const;
export type ReleasedCityId = typeof releasedCityIds[number];

export function isReleasedCity(id: string): id is ReleasedCityId {
  return releasedCityIds.some(released => released === id);
}

export const releasedCities = GLOBE_CITIES.filter(city => isReleasedCity(city.id));
export const cityHubPath = (id: string) => '/cities/' + id;
export const cityHubBriefFilename = (id: string) => 'flow-' + id + '-market-entry.txt';
export const cityHubBriefPath = (id: string) => cityHubPath(id) + '/' + cityHubBriefFilename(id);

export function readCityHubPath(path: string): ReleasedCityId | null {
  const match = /^\/cities\/([-a-z]+)$/.exec(path);
  return match && isReleasedCity(match[1]) ? match[1] : null;
}
