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
