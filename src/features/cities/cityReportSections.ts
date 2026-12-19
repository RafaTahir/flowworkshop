import { cityHubPath, type ReleasedCityId } from '../../data/cityReleases.ts';
import type { CityHubPriority } from './cityHubTypes.ts';

export const householdSection = { id: 'market-households', label: 'Household budgets' } as const;
export const reachSection = { id: 'market-reach', label: 'Customer reach' } as const;
export const mapSection = { id: 'market-map', label: 'Neighbourhood map' } as const;
export const mapNames = ['neighbourhood map', 'neighborhood map', 'neighbourhoods', 'neighborhoods', 'local map', 'compare neighbourhoods', 'compare neighborhoods'];
export const reachNames = ['customer reach', 'digital access', 'online access', 'city footprint', 'building footprint', 'sales channels', 'reach'];
export const householdNames = ['household budgets', 'household budget', 'household spending', 'resident spending', 'household expenditure'];

export const cityReportSections = [
  { id: 'demand', label: 'Demand', description: 'Local demand measures, chart and source notes' },
  { id: 'reach', label: reachSection.label, description: 'City building footprint, digital access and a local channel test' },
  { id: 'spending', label: 'Spending', description: 'Market figures, household budgets and sources' },
  { id: 'competition', label: 'Competition', description: 'Comparison chart and named local businesses' },
  { id: 'opportunity', label: 'Opportunity', description: 'A printable pilot worksheet and an editable Excel comparison' },
  { id: 'atlas', label: 'City atlas', description: 'Population, density and climate figures' },
  { id: 'evidence', label: 'Local evidence', description: 'Market findings and three business opportunities with sources' },
  { id: 'plan', label: '90-day plan', description: 'What to do at 30, 60 and 90 days' },
] as const;

export type CityReportSection = typeof cityReportSections[number]['id'];

export const cityDataSections: readonly CityReportSection[] = cityReportSections.map(section => section.id);

const reportPrefix = '#city-report-';
export const cityReportOrigin = 'https://flowworkshop.vercel.app';

export type CityReportFormat = 'pdf' | 'excel' | 'zip';

export function readCityReportRequest(hash: string) {
  if (!hash.startsWith(reportPrefix) || hash.length > reportPrefix.length + 6 + cityDataSections.join('-').length) return null;
  const names = hash.slice(reportPrefix.length).split('-');
  const first = names[0];
  const format: CityReportFormat | null = first === 'pdf' || first === 'excel' || first === 'zip' ? first : null;
  if (format) names.shift();
  if (!names.length) return { format, sections: [...cityDataSections] };
  const ordered = cityDataSections.filter(section => names.includes(section));
  return ordered.length === names.length ? { format, sections: ordered } : null;
}

export function readCityReportFragment(hash: string): CityReportSection[] | null {
  return readCityReportRequest(hash)?.sections ?? null;
}

export function cityReportPath(city: ReleasedCityId, sections: readonly CityReportSection[], format?: CityReportFormat) {
  const ordered = cityDataSections.filter(section => sections.includes(section));
  if (!ordered.length) return cityHubPath(city);
  const topics = format && ordered.length === cityDataSections.length ? [] : ordered;
  return cityHubPath(city) + reportPrefix + (format ? [format, ...topics] : topics).join('-');
}

export function cityReportShareLink(origin: string, city: ReleasedCityId, sections: readonly CityReportSection[]) {
  // A link contains only the public guide and known section IDs, never the current query or speech text.
  return new URL(cityReportPath(city, sections), origin).href;
}

export const cityReportPresets: readonly {
  slug: string;
  label: string;
  sections: readonly CityReportSection[];
  description: string;
}[] = [
  { label: 'Market brief', slug: 'market-brief', sections: ['demand', 'spending', 'competition'], description: 'Demand, customer spending and competitors with source links.' },
  { label: 'Pilot kit', slug: 'pilot-kit', sections: ['competition', 'opportunity'], description: 'Competitor comparisons, a printable worksheet and an Excel tracker for two offers.' },
];

export function cityReportPdfPath(city: ReleasedCityId) {
  return '/cities/' + city + '/guide.pdf';
}

export function businessAnchor(priority: CityHubPriority['id']) {
  return 'business-' + priority;
}

export function businessDownload(city: ReleasedCityId, priority: CityHubPriority['id'], format: 'pdf' | 'xlsx') {
  const filename = 'flow-' + city + '-' + priority + '.' + format;
  return { filename, path: cityHubPath(city) + '/' + filename };
}

export function cityReportPdfFilename(city: ReleasedCityId) {
  return 'flow-' + city + '-market-guide.pdf';
}

export function cityReportDownloads(city: ReleasedCityId, sections: readonly CityReportSection[] = cityDataSections) {
  const selected = cityDataSections.filter(id => sections.includes(id));
  const full = selected.length === cityDataSections.length;
  const preset = cityReportPresets.find(pick =>
    pick.sections.length === selected.length && pick.sections.every(id => selected.includes(id)));
  const topics = selected.map(id => id === 'plan' ? '90-day-plan' : id).join('-');
  const stem = 'flow-' + city + '-' + (preset?.slug ?? topics);
  return {
    full,
    preset,
    paths: { pdf: cityReportPdfPath(city), xlsx: '/cities/' + city + '/data.xlsx' },
    names: full ? {
      pdf: cityReportPdfFilename(city),
      xlsx: 'flow-' + city + '-market-data.xlsx',
      zip: 'flow-' + city + '-market-kit.zip',
    } : { pdf: stem + '.pdf', xlsx: stem + '.xlsx', zip: stem + '.zip' },
  };
}
