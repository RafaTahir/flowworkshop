import { createReportPdf } from '../../lib/reportPdf.ts';
import { dividendPurification } from './dividendPurification.ts';
import { defaultShares, exampleLimit, historicalPayments, paymentRates, type ExampleShares } from './historicalPayments.ts';

// The smallest example uses six decimal places before rounding to cents.
const exact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 6 });

export function historicalPaymentsPdf(shares: ExampleShares = defaultShares): Uint8Array {
  const payments = historicalPayments(shares);
  const pdf = createReportPdf({
    title: dividendPurification.heading,
    subtitle: shares + ' shares · U.S. dollars',
    description: 'How much dividend income does each fund’s screening method identify for charitable donation? Follow the calculation for each quarter and round only the final amount to cents.',
    compactHeader: true,
  });
  pdf.caption(exampleLimit);

  for (const payment of payments) {
    const example = dividendPurification.examples.find(item => item.fund === payment.fund)!;
    const perShare = payment.fund === 'HLAL';
    const gross = perShare
      ? shares + ' shares × $' + paymentRates.hlalDividend + ' per share'
      : shares + ' shares × ' + paymentRates.spusPayments + ' payments × $' + paymentRates.spusDividend.toFixed(4);
    const calculation = perShare
      ? shares + ' shares × $' + paymentRates.hlalPerShare
      : exact.format(payment.gross) + ' × ' + paymentRates.spusPercent + '%';
    pdf.section(perShare ? 'HLAL · Amount per share' : 'SPUS · Percentage of dividends', example.title + '\n' + example.period);
    pdf.table(['Step', 'Calculation', 'Nearest cent'], [
      ['Gross dividend', gross, '$' + payment.gross.toFixed(2)],
      ['Purification estimate', calculation + ' = ' + exact.format(payment.amount), '$' + payment.amount.toFixed(2)],
    ], [26, 54, 20]);
    pdf.caption(example.responsibility);
    pdf.links(example.sources, false, 'title');
  }
  return pdf.finish();
}
