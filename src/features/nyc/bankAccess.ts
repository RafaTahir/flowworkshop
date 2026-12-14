import { boroughGeography, type AtlasBoroughId } from './boroughAtlasRoute.ts';

// NYC DCWP, pp. 1–2. Use each published estimate independently of the rounded borough counts.
const estimates = {
  bronx: { percent2021: 17.2, households: 72500, percent: 13.5 },
  brooklyn: { percent2021: 9.1, households: 68600, percent: 6.6 },
  manhattan: { percent2021: 8.1, households: 47700, percent: 6.1 },
  queens: { percent2021: 6.7, households: 42600, percent: 4.9 },
  'staten-island': { percent2021: 4.8, households: 7600, percent: 4.5 },
} satisfies Record<AtlasBoroughId, { percent2021: number; households: number; percent: number }>;

export const bankAccessReport = {
  title: 'Where Are the Unbanked in NYC?',
  publisher: 'NYC Department of Consumer and Worker Protection',
  url: 'https://www.nyc.gov/assets/dca/downloads/pdf/media/Research-UnbankedNYC-2023Data.pdf',
  period: '2023 estimates',
  city: { name: 'New York City', percent2021: 9.4, households: 238900, percent: 7.0 },
  boroughs: boroughGeography.map(({ id, name }) => ({ id, name, ...estimates[id] })),
};

export const bankAccessNotes = {
  title: 'Bank access by borough',
  scope: 'The estimates cover all households. They give no breakdown by faith or interest in investing.',
  rounding: 'NYC reports the city total separately. Borough counts differ by 100 when added because of rounding.',
  test: 'Can someone try a sample stock report without linking a bank account or entering financial details?',
};

export function bankAccessSummary(borough?: AtlasBoroughId) {
  const row = borough ? estimates[borough] : bankAccessReport.city;
  const name = borough === 'bronx' ? 'the Bronx' : bankAccessReport.boroughs.find(area => area.id === borough)?.name ?? 'NYC';
  return 'In ' + name + ', an estimated ' + row.households.toLocaleString('en-US') + ' households (' + row.percent.toFixed(1) + '%) had no bank account in 2023, down from ' + row.percent2021.toFixed(1) + '% in 2021.';
}

// SSRS, pp. 3–4. Seven people in the general sample also enter the final Muslim sample.
// The poll's weighted percentages cannot be converted into raw counts or NYC estimates.
export const bankingExperience = {
  title: 'Ever had difficulty with a U.S. financial institution',
  scope: 'United States · Adults',
  period: 'February 22–March 21, 2022',
  points: [
    { label: 'Muslim adults', share: 27, sample: 814 },
    { label: 'General public', share: 12, sample: 1001 },
  ],
  examples: 'Examples include a denied account or a payment under investigation.',
  method: 'SSRS weighted phone and web responses. Seven adults appear in both samples.',
  limit: 'The survey measures reported experiences. It cannot establish why they happened, how common they are in NYC or who would pay for an app.',
  sources: [
    { title: 'ISPU · Banking While Muslim', url: 'https://ispu.org/research-areas/banking-while-muslim/' },
    { title: 'SSRS · Poll methods, pp. 3–4', url: 'https://ispu.org/wp-content/uploads/2022/08/Appendix-I.-American-Muslim-Poll-2022-Methodology-Report.pdf#page=4' },
  ],
} as const;

export function bankAccessReading(borough?: AtlasBoroughId) {
  const study = bankingExperience;
  return [
    bankAccessNotes.title, bankAccessSummary(), bankAccessNotes.scope, bankAccessNotes.rounding,
    ...bankAccessReport.boroughs.filter(row => !borough || row.id === borough).map(({ id }) => bankAccessSummary(id)),
    bankAccessReport.title + ' · ' + bankAccessReport.url, '',
    study.title, study.scope + ' · ' + study.period,
    ...study.points.map(row => row.label + ' · ' + row.share + '% · Sample of ' + row.sample.toLocaleString('en-US') + ' adults'),
    study.examples, study.method, study.limit, bankAccessNotes.test,
    ...study.sources.map(source => source.title + ' · ' + source.url),
  ];
}
