import type { ReleasedCityId } from '../../data/cityReleases.ts';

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

export const cityReportPresets: readonly {
  label: string;
  sections: readonly CityReportSection[];
  description: string;
}[] = [
  { label: 'Market brief', sections: ['demand', 'spending', 'competition'], description: 'Demand, customer spending and competitors with source links.' },
  { label: 'Pilot kit', sections: ['competition', 'opportunity'], description: 'Competitor comparisons, a printable worksheet and an Excel tracker for two offers.' },
];

export function cityReportPdfPath(city: ReleasedCityId) {
  return '/cities/' + city + '/guide.pdf';
}

export function cityReportPdfFilename(city: ReleasedCityId) {
  return 'flow-' + city + '-market-guide.pdf';
}

export function cityReportDownloads(city: ReleasedCityId, full: boolean) {
  const pdf = cityReportPdfFilename(city);
  return {
    paths: { pdf: cityReportPdfPath(city), xlsx: '/cities/' + city + '/data.xlsx' },
    names: {
      pdf: full ? pdf : pdf.replace(/\.pdf$/, '-selected.pdf'),
      xlsx: 'flow-' + city + '-market-data.xlsx',
      zip: 'flow-' + city + '-market-kit' + (full ? '' : '-selected') + '.zip',
    },
  };
}
