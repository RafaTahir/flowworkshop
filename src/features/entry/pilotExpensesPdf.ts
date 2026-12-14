import { createReportPdf } from '../../lib/reportPdf.ts';
import { expenseFields, estimateExpenses, type PilotExpenses } from './pilotExpenses.ts';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function pilotExpensesPdf(inputs: PilotExpenses) {
  const totals = estimateExpenses(inputs);
  if (totals.status !== 'ready') throw new RangeError('Complete the pilot assumptions before saving a PDF.');
  const { billings, expenses, remaining } = totals;
  const pdf = createReportPdf({
    title: 'Screening pilot expenses',
    subtitle: 'New York City · Shariah stock screening · One month',
    description: 'A planning scenario using your own assumptions. It does not measure local demand or actual sales.',
  });
  pdf.barChart({
    title: 'Do billings cover the listed expenses?',
    unit: 'One month in USD · One full payment per subscriber',
    points: [
      { label: 'Subscription billings', value: billings, displayValue: money.format(billings) },
      { label: 'Listed expenses', value: expenses, displayValue: money.format(expenses) },
    ],
    insight: {
      display: money.format(Math.abs(remaining)),
      label: remaining < 0 ? 'shortfall after listed expenses' : remaining === 0 ? 'billings match listed expenses' : 'remaining after listed expenses',
    },
  });
  pdf.section('Your assumptions');
  pdf.table(['Subscription', 'Monthly input', 'Billings'], [[
    inputs.subscribers!.toLocaleString('en-US') + ' paying subscribers',
    money.format(inputs.price!) + ' each',
    money.format(billings),
  ]], [39, 30, 31]);
  pdf.table(['Monthly expense', 'Your estimate'], [
    ...expenseFields.slice(2).map(({ label, key }) => [label.replace(' (USD)', ''), money.format(inputs[key]!)]),
    ['Total listed expenses', money.format(expenses)],
  ], [65, 35]);
  pdf.heading('What to verify');
  pdf.paragraph('Check the monthly totals against invoices. Count processing fees and acquisition spend once. Keep volunteer preferences separate from paid subscriptions.');
  pdf.caption('Other operating costs, taxes and refunds are excluded. The amount remaining is not net profit.');
  pdf.links([{ title: 'Try another estimate in Flow', url: 'https://flowworkshop.vercel.app/nyc/investing#fi-pilot-expenses' }], false, 'title');
  return pdf.finish();
}
