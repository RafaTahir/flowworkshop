import { getScreeningExample } from '../entry/screeningExample.ts';

const report = getScreeningExample('report');
const debtShare = report.measures[0];
const alert = getScreeningExample('alert');

export const screeningOfferExample = {
  summary: 'See what each option includes',
  context: `Both options use the same fictional stock, ${report.company}.`,
  free: { label: 'Free stock status', text: report.status },
  monthly: {
    label: '$5 monthly plan',
    text: `The sample report shows debt at ${debtShare.value} of assets (${debtShare.detail}).`,
  },
  alert: `Sample alert · Debt as a share of assets changed from the previous quarter (${alert.measures[0].value}).`,
  limit: 'A reviewer still needs to check the business and the other screening rules.',
} as const;
