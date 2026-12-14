import { isReleasedCity, type ReleasedCityId } from '../data/cityReleases.ts';

export const decisionLimit = 4;

/** A comparison is a view over saved cities. The saved order also drives downloads. */
export function decisionCities(saved: readonly string[], selected?: unknown, focus?: string): ReleasedCityId[] {
  const available = [...new Set(saved.filter(isReleasedCity))];
  const requested = Array.isArray(selected)
    ? [...new Set(selected)].filter((id): id is ReleasedCityId => available.includes(id))
    : [];
  const ids = (requested.length ? requested : available).slice(0, decisionLimit);
  if (focus && isReleasedCity(focus) && available.includes(focus) && !ids.includes(focus)) {
    return [...ids.slice(0, decisionLimit - 1), focus];
  }
  return ids;
}
