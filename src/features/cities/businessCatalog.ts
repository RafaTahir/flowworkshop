import type { ReleasedCityId } from '../../data/cityReleases.ts';
import type { CityHubPriority } from './cityHubTypes.ts';

export type Business = CityHubPriority['id'];
const standard = ['digital-services', 'retail', 'food-service'] as const;
const newYork = ['finance', 'retail', 'food-service'] as const;

// Keep the globe independent of the full city research and its source lists.
export function cityBusinesses(city: ReleasedCityId): readonly Business[] {
  return city === 'new-york' ? newYork : standard;
}

const labels = {
  finance: 'Finance',
  'digital-services': 'Digital services',
  retail: 'Retail',
  'food-service': 'Food service',
} satisfies Record<Business, string>;

export const businessAliases = {
  finance: ['investing', 'finance and investing', 'stock screening', 'shariah stock screening', 'sharia stock screening'],
  'digital-services': ['digital', 'digital tools'],
  retail: ['retail trade', 'retail opportunity'],
  'food-service': ['food', 'food services', 'foodservice'],
} satisfies Record<Business, string[]>;
export const businessTopics = ['demand', 'competition', 'costs', 'rules'] as const;

export const screeningChoices = {
  annual: { label: 'Annual screening prices', aliases: ['annual plans', 'yearly screening prices', 'monthly vs yearly', 'annual subscription prices'] },
  test: { label: 'Screening test', aliases: ['customer test', 'stock screening test', 'price test', 'one question test'] },
  prices: { label: 'Screening prices', aliases: [
    'stock screening prices', 'stock screening costs', 'halal screening prices', 'shariah screening prices',
    'monthly screening prices', 'screening costs',
  ] },
};

export function businessLabel(id: Business) {
  return labels[id];
}

export function businessKitName(id: Business, format: 'pdf' | 'xlsx') {
  const suffix = format === 'pdf' ? ' brief.pdf' : ' tracker.xlsx';
  return 'Opportunities/' + businessLabel(id) + suffix;
}
