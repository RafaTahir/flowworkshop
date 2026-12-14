// Market values and total net assets in US dollars from the two August 31 schedules.
const spusNetAssets = 3_135_924_601;
const hlalNetAssets = 944_510_034;
const positions = [
  { company: 'NVIDIA', spus: 433_028_840, hlal: 120_886_764 },
  { company: 'Apple', spus: 376_849_667, hlal: 109_655_765 },
  { company: 'Microsoft', spus: 305_161_822, hlal: 90_213_917 },
] as const;
export { positions as fundPositions, spusNetAssets, hlalNetAssets };
const percent = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fundHoldings = {
  heading: 'Three stocks both funds held',
  period: 'August 31, 2026 · Share of each fund’s net assets',
  note: 'Both funds owned these three companies in different proportions. Flow divided each position’s reported value by its fund’s total net assets. The filings include other holdings, and the mix can change.',
  rows: positions.map(({ company, spus, hlal }) => ({
    company, spus: percent.format(spus / spusNetAssets), hlal: percent.format(hlal / hlalNetAssets),
  })),
  combined: {
    company: 'Three stocks combined',
    spus: percent.format(positions.reduce((total, row) => total + row.spus, 0) / spusNetAssets),
    hlal: percent.format(positions.reduce((total, row) => total + row.hlal, 0) / hlalNetAssets),
  },
  sources: [
    { title: 'SPUS schedule of investments (SEC EDGAR)', url: 'https://www.sec.gov/Archives/edgar/data/1742912/000200032426005927/spus-soi_83126.htm' },
    { title: 'HLAL schedule of investments (SEC EDGAR)', url: 'https://www.sec.gov/Archives/edgar/data/1683471/000119312526427557/wahedshariah.htm' },
  ],
};

export function formatFundHoldings() {
  return [fundHoldings.heading, fundHoldings.period,
    ...[...fundHoldings.rows, fundHoldings.combined].map(row => `${row.company} · SPUS ${row.spus} · HLAL ${row.hlal}`),
    fundHoldings.note, ...fundHoldings.sources.map(source => source.title + ' · ' + source.url),
  ].join('\n');
}
