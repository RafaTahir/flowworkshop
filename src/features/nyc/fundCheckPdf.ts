import { createReportPdf } from '../../lib/reportPdf.ts';
import { fundHoldings } from '../entry/fundHoldings.ts';
import { planAssetInfo, planAssetSources, planAssetTotals } from './planAssets.ts';

export function fundCheckPdf(): Uint8Array {
  const pdf = createReportPdf({
    title: 'Reading fund holdings',
    subtitle: 'New York City · Research handout',
    compactHeader: true,
  });
  // The statements report both the brokerage balance and total investments in USD thousands.
  pdf.barChart({
    title: planAssetInfo.title,
    unit: planAssetInfo.period + ' · 457 and 401(k) combined · Self-directed balances in USD millions',
    points: planAssetTotals.map(row => ({
      label: row.year + ' · ' + (100 * row.share).toFixed(2) + '% of $' + (row.investments / 1_000_000).toFixed(2) + 'bn',
      value: row.selfDirected / 1_000,
    })),
    insight: {
      display: planAssetTotals.map(row => '$' + (row.selfDirected / 1_000).toFixed(1) + 'm').join(' to '),
      label: 'Year-end self-directed balances across both plans',
    },
  });
  pdf.caption(planAssetInfo.scope + ' Each share uses the plans’ combined investments. ' + planAssetInfo.limit);

  pdf.section('Volunteer exercise', 'Use two real fund filings for a hypothetical test. The NYC figures do not show whether either plan offered or held SPUS or HLAL.');
  pdf.caption(fundHoldings.heading + ' · ' + fundHoldings.period);
  pdf.table(['Company', 'SPUS', 'HLAL'], [...fundHoldings.rows, fundHoldings.combined].map(row =>
    [row.company, row.spus, row.hlal]), [48, 26, 26]);
  pdf.heading('Ask the volunteer');
  pdf.paragraph('Which stocks appear in both funds? What do the totals mean, and what date do they describe? What else would show if a stock passed a Shariah screen, who checked it and when?');
  pdf.caption(fundHoldings.note + ' A holdings date alone cannot establish a screening result or review date.');
  pdf.links([...planAssetSources, ...fundHoldings.sources], 'Sources', 'title');
  return pdf.finish();
}
