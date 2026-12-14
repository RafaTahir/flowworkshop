import { releasedCities, type ReleasedCityId } from '../../data/cityReleases.ts';
import { cityWords, spokenGlobeCity } from '../../lib/globeLandingState.ts';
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

type Business = typeof featuredBusiness[ReleasedCityId];
const aliases: Record<Business, readonly string[]> = {
  'Food tours': ['food tour', 'food walks', 'taco walks', 'culinary tours'],
  'Visitor attractions': ['visitor attraction', 'attractions', 'tourist attractions', 'sightseeing'],
  'Hotels': ['hotel', 'hotel stays', 'hospitality'],
  'Food pickup': ['food pick up', 'grocery pickup', 'grocery pick up', 'groceries', 'meal pickup'],
  'Visitor retail': ['tourist retail', 'visitor gifts', 'souvenirs', 'gift shops'],
};

export const businessGroups = [...new Set(Object.values(featuredBusiness))].map(label => ({
  label, slug: cityWords(label).replace(/ /g, '-'),
  options: releasedCities.filter(city => featuredBusiness[city.id] === label),
}));

function spokenBusiness(answer: string) {
  const request = cityWords(answer).replace(/^please /, '').replace(/ please$/, '')
    .replace(/^(?:can|could) you (?:please )?/, '')
    .replace(/^(?:show(?: me)?|find|compare|explore|choose|open) /, '')
    .replace(/^(?:markets|cities) for /, '');
  return businessGroups.find(({ label }) => cityWords(label) === request || aliases[label].includes(request));
}

export function resolveBusinessChoice(text: string, group?: string) {
  if (group === undefined) {
    const option = spokenBusiness(text);
    return option ? { type: 'group' as const, label: option.label } : null;
  }
  const id = spokenGlobeCity(text, releasedCities);
  const city = businessGroups.find(g => g.label === group)?.options.find(option => option.id === id);
  return city ? { type: 'city' as const, id: city.id } : null;
}

export function suggestBusinessChoice(text: string, group?: string) {
  const choice = resolveBusinessChoice(text, group);
  if (!choice) return null;
  return choice.type === 'group' ? choice.label : releasedCities.find(city => city.id === choice.id)!.name;
}

export function businessDestination(text: string) {
  const business = spokenBusiness(text);
  if (business) return { label: 'Compare ' + business.label.toLowerCase(), href: '/pricing#by-business-' + business.slug };
  if (/^(?:compare|find|choose|browse) cities by business$/.test(cityWords(text))) {
    return { label: 'Find cities by business', href: '/pricing#by-business' };
  }
  return null;
}

export function relatedMarkets(city: ReleasedCityId, topic: ComparisonTopic) {
  if (topic === 'demographics') return null;
  const label = featuredBusiness[city];
  const options = releasedCities.filter(candidate => candidate.id !== city && featuredBusiness[candidate.id] === label);
  return options.length ? { label, options } : null;
}
