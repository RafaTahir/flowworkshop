import type { CityHubPriority } from './cityHubTypes.ts';

type Business = CityHubPriority['id'];
const labels = {
  finance: 'Finance',
  'digital-services': 'Digital services',
  retail: 'Retail',
  'food-service': 'Food service',
} satisfies Record<Business, string>;

export function businessLabel(id: Business) {
  return labels[id];
}

export function businessKitName(id: Business, format: 'pdf' | 'xlsx') {
  const suffix = format === 'pdf' ? ' brief.pdf' : ' tracker.xlsx';
  return 'Opportunities/' + businessLabel(id) + suffix;
}
