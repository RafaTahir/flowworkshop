export const exampleShares = [10, 100, 500] as const;
export type ExampleShares = typeof exampleShares[number];
export const defaultShares: ExampleShares = 100;

export function spokenExampleShares(answer: string): ExampleShares | null {
  const count = answer.toLowerCase().trim().replace(/[.!?]+$/, '').replace(/^please /, '')
    .replace(/^(?:show me |use |try )/, '').replace(/ please$/, '').replace(/ shares?$/, '');
  if (count === '10' || count === 'ten') return 10;
  if (['100', 'one hundred', 'a hundred'].includes(count)) return 100;
  if (count === '500' || count === 'five hundred') return 500;
  return null;
}

export const exampleLimit = 'Historical illustrations from different quarters. The examples assume the same shares were eligible for every payment in the period. Use the issuer’s figures for the relevant quarter.';
export const paymentRates = {
  hlalDividend: 0.096, hlalPerShare: 0.0048,
  spusPayments: 3, spusDividend: 0.026, spusPercent: 1.66,
} as const;

export function historicalPayments(shares: ExampleShares = defaultShares) {
  if (!exampleShares.includes(shares)) throw new Error('Choose a sample share count.');
  const rates = paymentRates;
  const gross = shares * rates.spusPayments * rates.spusDividend;
  return [
    { fund: 'HLAL', period: 'Q3 2026', gross: shares * rates.hlalDividend, amount: shares * rates.hlalPerShare },
    { fund: 'SPUS', period: 'Q2 2026', gross, amount: gross * rates.spusPercent / 100 },
  ] as const;
}

export function paymentFiles(shares: ExampleShares = defaultShares) {
  const name = 'flow-nyc-dividend-examples-' + shares + '-shares';
  return (['pdf', 'xlsx'] as const).map(ext => ({
    title: ext === 'pdf' ? 'See the math (PDF)' : 'Edit shares (Excel)',
    url: '/nyc/investing/examples/' + name + '.' + ext, download: name + '.' + ext,
  }));
}
