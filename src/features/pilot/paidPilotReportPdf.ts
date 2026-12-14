import { createReportPdf } from '../../lib/reportPdf.ts';
import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { collectionLocation } from './screeningPilotRoute.ts';
import { paidPilotCollectionNote, paidPilotPaymentNote, paidPilotPaymentSource, paidPilotRoute } from './paidPilotGuide.ts';
import {
  paidPilotArms, paidPilotFields, paidPilotMethods, paidPilotMetrics, paidPilotReading,
  paidPilotToday, requirePaidPilotResults, type PaidPilotResults,
} from './paidPilotResults.ts';
import { hasPrice, paidValueRows, paidValueTitle, paidValueNote, showPaidValue } from './paidPilotValue.ts';

export function paidPilotReportPdf(results: PaidPilotResults, borough?: AtlasBoroughId) {
  const today = paidPilotToday();
  const cohorts = requirePaidPilotResults(results, today);
  const metrics = paidPilotArms.map(arm => paidPilotMetrics(cohorts[arm], today));
  const priced = hasPrice(cohorts);
  const reading = paidPilotReading(cohorts, today);
  const columns = ['Measure', 'Cohort A', 'Cohort B'];
  const pdf = createReportPdf({
    title: 'NYC paid pilot comparison', subtitle: collectionLocation(borough), compactHeader: true,
  });
  pdf.section('Results so far', paidPilotCollectionNote(borough));
  pdf.table(columns, [
    ...metrics[0].map(({ name, value }, i) => [name, value, metrics[1][i].value]),
    ...(priced ? paidValueRows(cohorts).map(([label, ...values]) => [label + ' (est.)', ...values]) : []),
  ], [42, 29, 29]);
  const points = paidPilotArms.flatMap(arm => {
    const { paid, eligible, renewed } = cohorts[arm];
    return [
      { label: arm + ' · First payments', value: paid },
      { label: arm + ' · Due for renewal', value: eligible },
      { label: arm + ' · Renewed', value: renewed },
    ].flatMap(({ label, value }) => value === undefined ? [] : [{ label, value }]);
  });
  if (points.length) pdf.barChart({
    title: 'First payments and renewals',
    unit: 'Subscribers · Counts overlap. Only recorded figures are shown.',
    points,
  }, true);
  if (priced) {
    pdf.heading(paidValueTitle);
    pdf.caption(paidValueNote);
  }
  for (const note of reading.context) pdf.caption(note);
  if (reading.next) pdf.heading('Next · ' + reading.next.label);

  pdf.section('Recorded inputs', paidPilotMethods[0], 215);
  pdf.table(['Observation', 'Cohort A', 'Cohort B'], [
    ['Acquisition channel', ...paidPilotArms.map(arm => cohorts[arm].channel ?? 'Unknown')],
    ['Observed through', ...paidPilotArms.map(arm => cohorts[arm].observedOn ?? 'Unknown')],
    ...paidPilotFields.map(field => [field.label, ...paidPilotArms.map(arm => {
      const amount = cohorts[arm][field.key];
      if (amount === undefined) return 'Unknown';
      return field.unit === 'money' ? showPaidValue(amount) : (amount || 0).toLocaleString('en-US');
    })]),
  ], [46, 27, 27]);
  pdf.heading('How to read the figures');
  for (const [i, arm] of paidPilotArms.entries()) {
    pdf.heading('Cohort ' + arm);
    for (const { name, detail } of metrics[i]) pdf.caption(name + ' · ' + detail);
  }
  pdf.caption(paidPilotMethods[paidPilotMethods.length - 1]);
  pdf.caption(paidPilotPaymentNote);
  pdf.pairedLinks([paidPilotPaymentSource, {
    title: 'Open this collection location in Flow',
    url: 'https://flowworkshop.vercel.app' + paidPilotRoute(borough).path,
  }], 'Check the records');
  return pdf.finish();
}
