import { cityHubPath, type ReleasedCityId } from '../../data/cityReleases.ts';

export const cityReportSections = [
  { id: 'demand', label: 'Demand', description: 'Local demand measures, chart and source notes' },
  { id: 'spending', label: 'Spending', description: 'Spending figures, chart and scope' },
  { id: 'competition', label: 'Competition', description: 'Comparison chart and named local businesses' },
  { id: 'opportunity', label: 'Opportunity', description: 'A printable pilot worksheet and an editable Excel comparison' },
  { id: 'atlas', label: 'City atlas', description: 'Population, density and climate figures' },
  { id: 'evidence', label: 'Local evidence', description: 'Market findings and practical industry context' },
  { id: 'plan', label: '90-day plan', description: 'What to do at 30, 60 and 90 days' },
] as const;

export type CityReportSection = typeof cityReportSections[number]['id'];

export const cityDataSections: readonly CityReportSection[] = cityReportSections.map(section => section.id);

const reportPrefix = '#city-report-';
export const cityReportOrigin = 'https://flowworkshop.vercel.app';

export function readCityReportFragment(hash: string): CityReportSection[] | null {
  if (!hash.startsWith(reportPrefix) || hash.length > reportPrefix.length + cityDataSections.join('-').length) return null;
  const names = hash.slice(reportPrefix.length).split('-');
  const ordered = cityDataSections.filter(section => names.includes(section));
  return ordered.length === names.length ? ordered : null;
}

export function cityReportShareLink(origin: string, city: ReleasedCityId, sections: readonly CityReportSection[]) {
  // A link contains only the public guide and known section IDs, never the current query or speech text.
  const ordered = cityDataSections.filter(section => sections.includes(section));
  const url = new URL(cityHubPath(city), origin);
  if (ordered.length) url.hash = reportPrefix + ordered.join('-');
  return url.href;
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
