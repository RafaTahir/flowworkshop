import { createReportPdf } from '../../lib/reportPdf.ts';
import { twelveScreeningPayments } from '../cities/marketSignals/newYorkInvesting.ts';
import { halalSh } from './halalSh.ts';
import { pennyPro } from './pennyPro.ts';
import { annualPriceComparison, screeningBillingPlans } from './screeningBilling.ts';
import { screeningPriceCheck } from './screeningPlans.ts';

const usd = (value: number) => '$' + value.toFixed(2);
const date = (iso: string) => new Date(iso).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

export function screeningBillingPdf(price: number): Uint8Array {
  const { total, lower } = annualPriceComparison(price);
  const gap = (value: number) => {
    const cents = Math.round(value * 100) - Math.round(total * 100);
    return (cents < 0 ? '−' : cents > 0 ? '+' : '') + usd(Math.abs(cents) / 100);
  };
  const pdf = createReportPdf({
    title: 'Shariah stock screening prices',
    subtitle: 'New York City · US offers · Four providers',
    compactHeader: true,
  });

  pdf.barChart({
    title: 'What would a full year cost?',
    unit: 'USD · Compare 12 monthly payments at your test price with one annual payment for each offer.',
    points: [
      { label: 'Your test · $' + price + ' a month', value: total, displayValue: usd(total) },
      ...screeningBillingPlans.map(({ name, annual }) => ({ label: name, value: annual, displayValue: usd(annual) })),
    ],
    insight: {
      display: lower + ' of ' + screeningBillingPlans.length,
      label: 'annual quotes cost less than your $' + total + ' test total.',
    },
  });

  pdf.heading('How billing changes the comparison');
  pdf.caption('Both gaps compare a full year with your $' + total + ' test total. A positive gap means the provider costs more.');
  pdf.table(['Plan and source', 'Monthly', '12 monthly payments', 'Gap on 12 payments', 'Annual price', 'Gap on annual price'],
    screeningBillingPlans.map(({ name, monthly, annual }) => {
      const payments = twelveScreeningPayments(monthly);
      return [name, usd(monthly), usd(payments), gap(payments), usd(annual), gap(annual)];
    }), [52, 21, 25, 25, 21, 28]);

  pdf.caption('Penny Pro appears twice. The app description matches Penny’s website, while Apple’s purchase list shows different prices. Taxes and trials are excluded. Verify the renewal price at checkout.');
  pdf.caption('Prices checked · Penny Pro ' + date(pennyPro.checkedOn) + ' · halal.sh ' + date(halalSh.checkedOn) +
    ' · Zoya and Musaffa ' + date(screeningPriceCheck));
  pdf.heading('What would justify $' + price + ' a month?');
  pdf.caption('Published prices do not measure local demand. Ask a volunteer which offer, if any, they would choose and whether paying a year upfront would change their answer.');
  pdf.pairedLinks([
    ...screeningBillingPlans.map(plan => plan.source),
    { title: 'Try another price in the New York guide', url: 'https://flowworkshop.vercel.app/cities/new-york#business-finance-costs' },
  ], 'Sources and price calculator', 2);
  return pdf.finish();
}
