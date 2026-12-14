import { boroughGeography, type AtlasBoroughId } from './boroughAtlasRoute.ts';

// IRS Statistics of Income, 23incyny.xlsx, county totals in C and AB.
// The same observations appear in 23incyallnoagi.csv (agi_stub 0, N1 and N00600).
const totals = {
  bronx: { sourceRow: 37, returns: 660180, dividends: 37580 },
  brooklyn: { sourceRow: 247, returns: 1259170, dividends: 234210 },
  manhattan: { sourceRow: 317, returns: 862060, dividends: 346220 },
  queens: { sourceRow: 417, returns: 1193520, dividends: 188780 },
  'staten-island': { sourceRow: 437, returns: 236770, dividends: 48660 },
} satisfies Record<AtlasBoroughId, { sourceRow: number; returns: number; dividends: number }>;

export const dividendAreas = boroughGeography.map(area => ({ ...area, ...totals[area.id] }));
export const dividendCity = {
  name: 'New York City',
  returns: dividendAreas.reduce((sum, row) => sum + row.returns, 0),
  dividends: dividendAreas.reduce((sum, row) => sum + row.dividends, 0),
};

export const dividendSources = [
  { title: 'IRS · New York county tables (Excel)', url: 'https://www.irs.gov/pub/irs-soi/23incyny.xlsx' },
  { title: 'IRS · County data and methods', url: 'https://www.irs.gov/statistics/soi-tax-stats-county-data-2023' },
] as const;

export const dividendNotes = {
  title: 'Tax returns reporting ordinary dividends',
  period: 'IRS 2023 county tables · Returns processed in 2024',
  method: 'The IRS assigns counties by ZIP code and rounds counts to tens. The NYC share uses the totals for all five boroughs. Some returns cover earlier years.',
  scope: 'A joint return counts once. Some investors report no dividends. These figures cannot identify faith, brokerage ownership or demand for an app.',
  test: 'Show volunteers a sample dividend payment. Can they tell how a Shariah screen treats the stock and where to check the calculation?',
};

export function dividendShare(row: { returns: number; dividends: number }) {
  return (row.dividends * 100 / row.returns).toFixed(1) + '%';
}

export function dividendSummary(borough?: AtlasBoroughId) {
  const row = dividendAreas.find(item => item.id === borough) ?? dividendCity;
  const label = borough === 'bronx' ? 'the Bronx' : row.name;
  return 'In ' + label + ', ' + row.dividends.toLocaleString('en-US') + ' of ' + row.returns.toLocaleString('en-US')
    + ' returns (' + dividendShare(row) + ') reported ordinary dividends.';
}

export function dividendFile(borough?: AtlasBoroughId) {
  return {
    title: 'Dividend chart (PDF)',
    url: '/nyc/investing/dividends' + (borough ? '-' + borough : '') + '.pdf',
    download: 'flow-nyc-' + (borough ?? 'citywide') + '-dividends.pdf',
  };
}
