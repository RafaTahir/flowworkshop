import type { ReleasedCityId } from '../../data/cityReleases.ts';

export const cityReportSections = [
  { id: 'demand', label: 'Demand', description: 'Local demand measures, chart and source notes' },
  { id: 'spending', label: 'Spending', description: 'Spending figures, chart and scope' },
  { id: 'competition', label: 'Competition', description: 'Comparison chart and named local businesses' },
  { id: 'opportunity', label: 'Opportunity', description: 'A local hypothesis and a test you can run' },
  { id: 'atlas', label: 'City atlas', description: 'Population, density and climate figures' },
  { id: 'evidence', label: 'Local evidence', description: 'Market findings and practical industry context' },
  { id: 'plan', label: '90-day plan', description: 'What to do at 30, 60 and 90 days' },
] as const;

export type CityReportSection = typeof cityReportSections[number]['id'];

export const cityDataSections: readonly CityReportSection[] = ['demand', 'spending', 'competition', 'atlas'];

export function cityReportPdfPath(city: ReleasedCityId) {
  return '/cities/' + city + '/guide.pdf';
}

export function cityReportPdfFilename(city: ReleasedCityId) {
  return 'flow-' + city + '-market-guide.pdf';
}
