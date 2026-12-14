import { GLOBE_CITIES, type GlobeCityId } from './globeCities.ts';

export type ReleasedCityId = GlobeCityId;
export const releasedCities = GLOBE_CITIES;

export function isReleasedCity(id: string): id is ReleasedCityId {
  return releasedCities.some(city => city.id === id);
}

export const cityHubPath = (id: string) => '/cities/' + id;
export function cityHubPlanPath(cityId: string, day?: number) {
  const path = '/#/entry/' + cityId;
  return day ? path + '?day=' + day : path;
}

export const cityHubBriefFilename = (id: string) => 'flow-' + id + '-market-entry.txt';
export const cityHubBriefPath = (id: string) => cityHubPath(id) + '/' + cityHubBriefFilename(id);

export function readCityHubPath(path: string): ReleasedCityId | null {
  const match = /^\/cities\/([-a-z]+)$/.exec(path);
  return match && isReleasedCity(match[1]) ? match[1] : null;
}
