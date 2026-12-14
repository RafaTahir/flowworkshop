import { createReportPdf } from '../../lib/reportPdf.ts';
import { fundHoldings } from '../entry/fundHoldings.ts';
import { nycIndexProfile, nycIndexReading, planAssetInfo, planAssetSources, planAssetTotals } from './planAssets.ts';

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

  pdf.heading('Volunteer exercise');
  pdf.caption('A hypothetical test. NYC figures do not show whether either plan offered or held SPUS or HLAL.');
  pdf.heading(nycIndexProfile.title);
  pdf.caption(nycIndexProfile.period + ' · ' + nycIndexReading.holdings);
  pdf.caption(nycIndexProfile.description + ' The SRI label alone cannot establish Shariah compliance.');
  pdf.caption(fundHoldings.heading + ' · ' + fundHoldings.period);
  pdf.table(['Company', 'SPUS', 'HLAL'], [...fundHoldings.rows, fundHoldings.combined].map(row =>
    [row.company, row.spus, row.hlal]), [48, 26, 26]);
  pdf.paragraph(nycIndexReading.question + ' Which stocks appear in both funds? What do the totals mean, and what date do they describe? How could you tell if a stock passed a Shariah screen?');
  pdf.caption(fundHoldings.note + ' A holdings date alone cannot establish a screening result or review date.');
  pdf.pairedLinks([...planAssetSources, ...fundHoldings.sources, nycIndexProfile.source], 'Sources');
  return pdf.finish();
}
