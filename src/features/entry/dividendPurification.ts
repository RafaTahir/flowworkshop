const shares = 100;
const hlalDividendPerShare = 0.096;
const hlalPurificationPerShare = 0.0048;
const spusPayments = 3;
const spusDividendPerPayment = 0.0260;
const spusPurificationPercent = 1.66;
const hlalGrossDividend = shares * hlalDividendPerShare;
const hlalPurification = shares * hlalPurificationPerShare;
const spusGrossDividend = shares * spusPayments * spusDividendPerPayment;
const spusPurification = spusGrossDividend * spusPurificationPercent / 100;

export const dividendPurification = {
  heading: 'Dividend purification in practice',
  description: 'A fund’s screening method can identify a portion of dividend income for charitable donation. These historical examples use each fund’s published figures for one quarter. All amounts are in U.S. dollars.',
  examples: [
    {
      fund: 'HLAL',
      title: 'Wahed FTSE USA Shariah ETF (HLAL)',
      period: 'Q3 2026 · Paid September 25, 2026',
      calculation: `The published dividend of $${hlalDividendPerShare} per share gives a $${hlalGrossDividend.toFixed(2)} gross dividend for ${shares} shares entitled to payment. Wahed’s published purification amount of $${hlalPurificationPerShare} per share comes to $${hlalPurification.toFixed(2)} for those shares.`,
      responsibility: 'Yasaar calculates the quarterly per-share amount. The shareholder handles any donation.',
      sources: [
        { title: 'Wahed’s Q3 2026 purification table (CSV)', url: 'https://cdn.prod.website-files.com/692951a60766e54470be6c6e/6b111d3b1d829bd5f8f24a18_HLAL_PurificationQ3-2026.csv' },
        { title: 'Nasdaq dividend history for HLAL', url: 'https://www.nasdaq.com/market-activity/etf/hlal/dividend-history' },
        { title: 'HLAL prospectus (SEC EDGAR)', url: 'https://www.sec.gov/Archives/edgar/data/1683471/000089418926026510/ck0001683471-20260925.htm' },
      ],
    },
    {
      fund: 'SPUS',
      title: 'SP Funds S&P 500 Sharia Industry Exclusions ETF (SPUS)',
      period: 'Q2 2026 · Paid April 27, May 28 and June 26, 2026',
      calculation: `Three payments of $${spusDividendPerPayment.toFixed(4)} per share give a $${spusGrossDividend.toFixed(2)} gross dividend for ${shares} shares entitled to all three. Applying the fund’s ${spusPurificationPercent}% quarterly factor to the dividend gives an estimated $${spusPurification.toFixed(2)}.`,
      responsibility: 'SP Funds publishes the quarterly percentage of dividend income. The shareholder handles any donation.',
      sources: [
        { title: 'SP Funds quarterly purification factors', url: 'https://www.sp-funds.com/purification-calculator/' },
        { title: 'SPUS distribution history', url: 'https://www.sp-funds.com/spus/#distribution' },
        { title: 'SPUS Sharia auditor report, August 2025, item 6', url: 'https://www.sp-funds.com/wp-content/uploads/SPUS-Shariah-Auditors-Report-2025-SP-Funds.pdf#page=2' },
      ],
    },
  ],
} as const;

export function formatDividendPurification() {
  const { heading, description, examples } = dividendPurification;
  return [heading, description, ...examples.flatMap(example => [
    '', example.title, example.period, example.calculation, example.responsibility,
    ...example.sources.map(source => `${source.title} — ${source.url}`),
  ])].join('\n');
}
