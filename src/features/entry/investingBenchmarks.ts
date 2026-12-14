import type { MetricSeries } from '../cities/marketSignals/types.ts';
import { investorParticipation } from '../nyc/investorParticipation.ts';
import { assetComparison, assetReading, nycIndexProfile, nycIndexReading, planAssetInfo, planAssetSources } from '../nyc/planAssets.ts';
import { bankAccessReading } from '../nyc/bankAccess.ts';
import { dividendAreas, dividendNotes, dividendSources, dividendSummary } from '../nyc/dividendReturns.ts';
import { preferenceReading } from '../nyc/halalInvestingInterest.ts';
import { boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';

export function investingKitFile(borough?: AtlasBoroughId) {
  const label = boroughGeography.find(item => item.id === borough)?.name ?? 'NYC';
  const download = 'flow-nyc-' + (borough ?? 'citywide') + '-investing-kit.zip';
  return { title: 'Download ' + label + ' research kit (ZIP)', url: '/nyc/investing/' + download, download };
}

export const marketEvidenceFile = {
  title: 'Download market data (Excel)',
  url: '/nyc/investing/market-evidence.xlsx',
  download: 'flow-nyc-investing-market-evidence.xlsx',
};

export { monthlyScreeningFiles } from './investingFiles.ts';

export function marketBriefFile(borough?: AtlasBoroughId) {
  const scope = borough ? '-' + borough : '';
  return {
    title: 'Download market brief (PDF)',
    url: '/nyc/investing/market-brief' + scope + '.pdf',
    download: 'flow-nyc-investing-market-brief' + scope + '.pdf',
  };
}

export function explanationTallyFile(borough?: AtlasBoroughId) {
  const filename = 'flow-nyc-explanations-' + (borough ?? 'citywide') + '.xlsx';
  return { title: 'Tally choices in Excel', url: '/nyc/investing/examples/' + filename, download: filename };
}

export function preferencesFile(borough?: AtlasBoroughId) {
  const suffix = borough ? '-' + borough : '';
  return {
    title: 'Download preference charts (PDF)',
    url: '/nyc/investing/preferences' + suffix + '.pdf',
    download: 'flow-nyc-investing-preferences' + suffix + '.pdf',
  };
}

export const ownershipBenchmark = {
  title: 'Investments outside retirement accounts',
  scope: 'Adults reporting securities held by themselves or their household',
  period: investorParticipation.period,
  unit: 'Share of respondents',
  scaleMax: 100,
  points: [
    { label: 'New York State', value: 38 },
    { label: 'Middle Atlantic', value: 36 },
    { label: 'United States', value: 34 },
  ],
  note: 'FINRA surveyed 500 adults in New York State. The Middle Atlantic includes New York, New Jersey and Pennsylvania. The weighted estimates are descriptive. They give no NYC or faith breakdown.',
  sources: [
    { title: 'FINRA · New York summary, pp. 2 and 4 (ZIP)', url: investorParticipation.summary.url },
    { title: 'FINRA · National report, p. 16', url: 'https://www.finrafoundation.org/sites/finrafoundation/files/2025-07/NFCS-Report-Sixth-Edition-July-2025.pdf#page=19' },
  ],
} as const satisfies MetricSeries;

export const payingCustomers = {
  title: 'Musaffa customers who paid at least once',
  scope: 'Worldwide · 120+ countries',
  period: 'SEC filing dates in 2026',
  unit: 'Reported lower bound',
  points: [
    { label: 'May 2026', value: 10400 },
    { label: 'October 2026', value: 12000 },
  ],
  note: 'Musaffa reports cumulative thresholds in each filing. Current subscribers, renewal rates and New York customers remain unknown. The two thresholds cannot establish a growth rate.',
  sources: [
    { title: 'Musaffa · Form C-AR, May 1', url: 'https://www.sec.gov/Archives/edgar/data/1966710/000187285626000153/musaffacar043026.pdf#page=21' },
    { title: 'Musaffa · Form C/A, October 30', url: 'https://www.sec.gov/Archives/edgar/data/1966710/000187285626000359/musaffaformca103026.pdf#page=45' },
  ],
} as const satisfies MetricSeries;

const forum = {
  scope: 'IFN Investor Americas Forum · Manhattan',
  period: 'June 17, 2025 and June 16, 2026',
  sources: [
    { title: 'IFN Investor Americas Forum · 2025', url: 'https://redmoneyevents.com/event/ifninvestoramericas2025/' },
    { title: 'IFN Investor Americas Forum · 2026', url: 'https://redmoneyevents.com/event/ifninvestoramericas2026/' },
  ],
};

// The audited statement presents cost of revenue as a deduction. Store the expense
// as a positive amount, then compare revenue minus cost to the signed gross result.
export const subscriptionEconomics = {
  rows: [
    { year: 2024, revenue: 171295, cost: 215071, gross: -43776 },
    { year: 2025, revenue: 280818, cost: 310311, gross: -29493 },
  ],
  scope: 'Company-wide · Business and consumer subscriptions',
  note: 'Costs exceeded revenue in both years. They include payment and app store fees, market data and infrastructure. The accounts give no New York City breakdown.',
  test: 'For the $5 pilot, use the Pilot expenses tab. Enter acquisition spend once in its own row.',
  sources: [
    { title: 'Musaffa · Audited results, FS-7', url: 'https://www.sec.gov/Archives/edgar/data/1966710/000187285626000313/musaffaformca091826.pdf#page=71' },
    { title: 'Musaffa · Revenue and cost definitions', url: 'https://www.sec.gov/Archives/edgar/data/1966710/000187285626000313/musaffaformca091826.pdf#page=77' },
  ],
} as const;

export const subscriptionLines = [
  { key: 'revenue', label: 'Revenue' },
  { key: 'cost', label: 'Cost of revenue' },
  { key: 'gross', label: 'Gross loss' },
] as const;

export const subscriptionUsd = (value: number) => (value < 0 ? '-$' : '$') + Math.abs(value).toLocaleString('en-US');

export const investingBenchmarks = [
  {
    ...forum,
    name: 'Delegates',
    title: 'Registered delegates',
    unit: 'People',
    points: [{ label: '2025', value: 157 }, { label: '2026', value: 188 }],
    note: 'The professional forum changed venues. Registrations measure interest in the event. Attendance and demand for a retail app require separate evidence.',
  },
  {
    ...forum,
    name: 'Companies',
    title: 'Registered companies',
    unit: 'Companies',
    points: [{ label: '2025', value: 71 }, { label: '2026', value: 159 }],
    note: 'The organizer counts companies registered for each forum. Use the delegate lists to identify potential partners.',
  },
  {
    ...forum,
    name: 'Introductions',
    title: 'Pre-arranged introductions',
    unit: 'Introductions',
    points: [{ label: '2025', value: 62 }, { label: '2026', value: 43 }],
    note: 'The organizer reports introductions arranged in advance. Whether a meeting took place or led to a partnership is unknown.',
  },
  {
    name: 'Subscriptions',
    title: 'Musaffa subscription revenue',
    unit: 'USD',
    scope: subscriptionEconomics.scope,
    period: 'Years ended December 31, 2024 and 2025',
    points: subscriptionEconomics.rows.map(row => ({ label: String(row.year), value: row.revenue })),
    note: subscriptionEconomics.note,
    sources: subscriptionEconomics.sources,
  },
] as const satisfies readonly (MetricSeries & { name: string })[];

export const forumBenchmarks = investingBenchmarks.slice(0, 3);
export const subscriptionRevenue = investingBenchmarks[3];

export function benchmarkText(borough?: AtlasBoroughId) {
  return [
    ...preferenceReading(), '',
    dividendNotes.title, dividendNotes.period, dividendSummary(),
    ...dividendAreas.filter(row => !borough || row.id === borough).map(row => dividendSummary(row.id)),
    dividendNotes.method, dividendNotes.scope, dividendNotes.test,
    ...dividendSources.map(source => source.title + ' · ' + source.url), '',
    ...bankAccessReading(borough), '',
    ownershipBenchmark.title, ownershipBenchmark.scope, ownershipBenchmark.period,
    ...ownershipBenchmark.points.map(p => p.label + ' · ' + p.value + '%'),
    ownershipBenchmark.note,
    ...ownershipBenchmark.sources.map(source => source.title + ' · ' + source.url),
    '', planAssetInfo.title, planAssetInfo.scope, assetReading.caption,
    ...assetComparison.map(row => row.year + ' · ' + row.balance + ' self-directed · ' + row.share + ' of investments'),
    assetReading.note, planAssetInfo.limit, planAssetInfo.test,
    ...planAssetSources.map(source => source.title + ' · ' + source.url),
    '', nycIndexProfile.title, nycIndexProfile.period, nycIndexProfile.description,
    nycIndexReading.holdings, nycIndexProfile.note, nycIndexProfile.source.title + ' · ' + nycIndexProfile.source.url,
    '', payingCustomers.title, payingCustomers.scope, payingCustomers.period,
    ...payingCustomers.points.map(p => p.label + ' · Over ' + p.value.toLocaleString('en-US')),
    payingCustomers.note,
    ...payingCustomers.sources.map(source => source.title + ' · ' + source.url), '',
    forum.scope, forum.period,
    ...forumBenchmarks.map(row => row.title + ' · ' + row.points.map(p => p.label + ' — ' + p.value).join(' · ')),
    ...forumBenchmarks.map(row => row.note),
    ...forum.sources.map(source => source.title + ' · ' + source.url),
    '', subscriptionRevenue.title, subscriptionRevenue.scope, subscriptionRevenue.period,
    ...subscriptionEconomics.rows.map(row => [row.year, ...subscriptionLines.map(line =>
      line.label + ' ' + subscriptionUsd(row[line.key]))].join(' · ')),
    subscriptionEconomics.note, subscriptionEconomics.test,
    marketEvidenceFile.title + ' · ' + new URL(marketEvidenceFile.url, 'https://flowworkshop.vercel.app').href,
    ...subscriptionRevenue.sources.map(source => source.title + ' · ' + source.url),
  ];
}
