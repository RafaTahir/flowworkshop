import { createReportPdf } from '../../lib/reportPdf.ts';
import { boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { paidPilotRoute } from '../pilot/paidPilotGuide.ts';
import { screeningPilotPath } from '../pilot/screeningPilotRoute.ts';
import { boroughInvestingPlanPath, boroughInvestingPlansPath } from './boroughInvestingRoute.ts';
import { defaultShares, type ExampleShares } from './historicalPayments.ts';
import { comparisonMember, feesMember, investingKitEntries } from './investingKit.ts';
import { defaultAnnualBalance, investingFilterHref, investingFilters, type AnnualBalance, type InvestingFilter } from './investingFilters.ts';

export function investingKitIndexPdf(
  borough?: AtlasBoroughId, filter: InvestingFilter = 'all',
  balance: AnnualBalance = defaultAnnualBalance, shares: ExampleShares = defaultShares,
): Uint8Array {
  const location = boroughGeography.find(item => item.id === borough)?.name ?? 'New York City';
  const selected = investingFilterHref(filter, balance, borough ?? 'citywide').slice(1);
  const entries = investingKitEntries(borough);
  const books = entries.filter(file => file.name.endsWith('.xlsx')).length;
  const pdfCount = entries.length - books + Number(filter !== 'all');
  const pdf = createReportPdf({
    title: 'Your halal investing research kit',
    subtitle: location + '    /    ' + pdfCount + ' PDFs    /    ' + books + ' Excel workbooks',
    compactHeader: true,
  });
  pdf.heading(investingFilters[filter] + '   ·   $' + balance.toLocaleString('en-US') + ' example balance   ·   ' + shares + ' shares');
  pdf.paragraph('Unzip the kit to edit the workbooks. Open the files listed under each task or tap a numbered link to use Flow online.');

  const steps = [
    {
      title: 'Where is the strongest local evidence?',
      action: 'Read the market brief first. Compare borough data and check which findings apply to the whole city. Local activity alone cannot establish demand.',
      outcome: '01 Start here   /   02 Market data   /   06 Compare boroughs',
      link: 'Research', path: selected + '#fi-demand',
    },
    {
      title: 'What do the alternatives cost?',
      action: 'Check which fees the annual cost workbook includes. Try a different balance in Excel to see how fixed and percentage fees compare.',
      outcome: feesMember + '   /   ' + (filter === 'all' ? '04 Competitors and launch checks.pdf' : comparisonMember(filter)),
      link: 'Annual fees', path: selected + '#fi-costs',
    },
    {
      title: 'Which offer would volunteers choose?',
      action: 'Offer free screening, $5 a month or neither. Use one tally for prices and a separate one for which explanation is clearer. Neither records a sale.',
      outcome: 'Price choice   /   Explanation comparison',
      link: 'Price test', path: screeningPilotPath(borough),
    },
    {
      title: 'What needs to happen before launch?',
      action: 'Review the launch checks in file 04. Assign an owner to each task on the 90-day plan and update progress in the matching workbook.',
      outcome: borough ? 'Launch plans / ' + location + '.pdf   /   ' + location + '.xlsx' : 'Launch plans   /   One checklist and workbook per borough',
      link: '90-day plan', path: borough ? boroughInvestingPlanPath(borough) : boroughInvestingPlansPath,
    },
    {
      title: 'Did customers pay and renew?',
      action: 'Use actual payment counts for two groups. Leave unknown amounts blank and enter zero only for a confirmed zero. Keep names out of the tally.',
      outcome: 'Paid pilot   /   01 Compare two groups   /   02 Compare paid results',
      link: 'Paid pilot', path: paidPilotRoute(borough).path,
    },
  ];
  steps.forEach(({ path, ...step }, index) => {
    pdf.actionCard({ ...step, badge: String(index + 1).padStart(2, '0') }, 'https://flowworkshop.vercel.app' + path);
  });

  pdf.heading('More in the kit');
  pdf.paragraph('Use 03 Customer preferences and 05 Borough atlas to plan interviews. For the investment examples, open 08 Dividend returns, 09 Fund check and the Dividend examples folder.');
  pdf.caption('The example balance is for annual fees. The share count is for dividend calculations. Both are illustrations. Household and tax data cover people of all faiths.');
  return pdf.finish();
}
