import { releasedCities, type ReleasedCityId } from '../../data/cityReleases.ts';
import type { ComparisonTopic } from './comparisonResearch.ts';

// Group the featured pilots, not the cities' economies. The underlying local
// observations can still differ in units, dates and geographic coverage.
export const featuredBusiness = {
  'new-york': 'Food tours',
  'san-francisco': 'Food tours',
  toronto: 'Food tours',
  'mexico-city': 'Food tours',
  'sao-paulo': 'Food tours',
  london: 'Food tours',
  berlin: 'Food tours',
  paris: 'Visitor attractions',
  singapore: 'Visitor attractions',
  'kuala-lumpur': 'Visitor attractions',
  bangkok: 'Visitor attractions',
  manila: 'Visitor attractions',
  jakarta: 'Hotels',
  'ho-chi-minh-city': 'Hotels',
  sydney: 'Hotels',
  'cape-town': 'Hotels',
  auckland: 'Food pickup',
  lagos: 'Food pickup',
  nairobi: 'Food pickup',
  mumbai: 'Food pickup',
  dubai: 'Visitor retail',
  shanghai: 'Visitor retail',
  seoul: 'Visitor retail',
  tokyo: 'Visitor retail',
} as const satisfies Record<ReleasedCityId, string>;

export function relatedMarkets(city: ReleasedCityId, topic: ComparisonTopic) {
  if (topic === 'regulations' || topic === 'demographics') return null;
  const label = featuredBusiness[city];
  const options = releasedCities.filter(candidate => candidate.id !== city && featuredBusiness[candidate.id] === label);
  return options.length ? { label, options } : null;
}
