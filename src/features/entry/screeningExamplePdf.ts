import { createReportPdf } from '../../lib/reportPdf.ts';
import {
  comparisonCards, getScreeningExample, screeningCharts, screeningExamplePlan, volunteerComparison, type ScreeningExampleView,
} from './screeningExample.ts';

export function comparisonCardPdf(calculationFirst = false) {
  const card = volunteerComparison;
  const pdf = createReportPdf({
    title: card.title, subtitle: 'Volunteer comparison  /  ' + (calculationFirst ? 'Card 02' : 'Card 01'), compactHeader: true,
  });
  pdf.paragraph(card.intro);
  comparisonCards(calculationFirst).forEach((body, i) => {
    pdf.section(i ? 'Version B' : 'Version A');
    pdf.heading(card.outcome);
    pdf.paragraph(body);
    pdf.caption(card.review);
  });
  pdf.section('Your preference');
  pdf.paragraph(card.prompt);
  pdf.caption(card.scope);
  pdf.links(card.sources, 'Rule and change history', 'title');
  return pdf.finish();
}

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
