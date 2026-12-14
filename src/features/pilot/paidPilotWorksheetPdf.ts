import { createReportPdf } from '../../lib/reportPdf.ts';
import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { paidPilotCollectionNote, paidPilotPaymentNote, paidPilotPaymentSource, paidPilotRoute } from './paidPilotGuide.ts';
import { paidPilotRehearsal, paidPilotTerms } from './paidPilotRenewal.ts';
import { paidPilotFields, paidPilotMethods } from './paidPilotResults.ts';
import { collectionLocation } from './screeningPilotRoute.ts';

export function paidPilotWorksheetPdf(borough?: AtlasBoroughId) {
  const pdf = createReportPdf({
    title: 'Compare paid pilots', subtitle: collectionLocation(borough), compactHeader: true,
    description: 'Compare two opt-in groups. Keep the price and offer the same when comparing channels. Use totals only. Keep volunteer preferences and sample payments separate.',
  });
  pdf.caption(paidPilotCollectionNote(borough) + ' ' + paidPilotMethods[0]);
  pdf.comparisonGrid(['Cohort A', 'Cohort B'], [
    'Acquisition channel', 'Observed through (YYYY-MM-DD)', ...paidPilotFields.map(field => field.label),
    'Paid conversion (%)', 'Acquisition cost (USD)', 'Month-two renewal (%)',
  ]);
  pdf.heading('Check the results');
  pdf.caption(paidPilotMethods.slice(1).join(' '));
  pdf.caption(paidPilotPaymentNote);
  pdf.links([paidPilotPaymentSource, {
    title: 'Compare these results in Flow',
    url: 'https://flowworkshop.vercel.app' + paidPilotRoute(borough).path,
  }], false, 'title');

  pdf.section(paidPilotTerms.title, paidPilotTerms.period + ' · ' + paidPilotTerms.scope, 215);
  const checks = ['Explain the offer', 'Confirm consent', 'Make it easy to cancel'];
  pdf.table(['Check', 'What to review'], paidPilotTerms.steps.map((step, i) => [checks[i], step]), [26, 74]);
  pdf.caption(paidPilotTerms.exemptions);
  pdf.links(paidPilotTerms.sources, false, 'title');
  const { title, notice, receipt, task, stopped } = paidPilotRehearsal;
  pdf.heading(title, 68);
  pdf.caption(notice);
  pdf.table(['Receipt field', 'Example'], Object.values(receipt).map(r => [r.label, r.value]), [34, 66]);
  pdf.paragraph(task);
  pdf.caption(stopped);
  return pdf.finish();
}
