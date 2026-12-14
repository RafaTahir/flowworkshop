import { createReportPdf } from '../../lib/reportPdf.ts';
import {
  getScreeningExample, screeningCharts, screeningExamplePlan, type ScreeningExampleView,
} from './screeningExample.ts';

export function screeningExamplePdf(view: ScreeningExampleView) {
  const sample = getScreeningExample(view);
  const pdf = createReportPdf({
    title: sample.heading, subtitle: sample.company + ' · ' + screeningExamplePlan, compactHeader: true,
  });
  pdf.caption(sample.period);
  pdf.paragraph(sample.summary);
  pdf.barChart({ ...screeningCharts[view], valueSuffix: '%' });
  pdf.table(['Measure', 'Result', 'How to read it'],
    sample.measures.map(row => [row.label, row.value, row.detail]), [31, 20, 49]);
  pdf.heading(sample.status);
  pdf.paragraph(sample.scope);
  if (sample.delivery) pdf.caption(sample.delivery);
  pdf.caption(sample.sourceNote);
  pdf.links(sample.sources, 'Sources', 'title');
  pdf.links([{ title: 'Explore all three examples in Flow', url: 'https://flowworkshop.vercel.app/nyc/investing#fi-example-' + view }], false, 'title');
  return pdf.finish();
}
