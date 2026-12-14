import { createReportPdf } from '../../lib/reportPdf.ts';
import type { ResearchComparison } from './comparisonResearch.ts';

export function buildComparisonPdf(comparison: ResearchComparison): Uint8Array {
  const { cities, label, note } = comparison;
  const demand = comparison.topic === 'demand';
  const pdf = createReportPdf({
    title: cities.map(city => city.name).join(' and '),
    subtitle: label + ' comparison',
    compactHeader: demand || comparison.topic === 'spending',
    description: demand ? undefined : note,
  });
  // Keep ten bars and five linked sources on one page for the longest demand pairs.
  if (demand) pdf.caption(note);

  // Keep the two plots together, with the scale and unit chosen in the comparison.
  for (const { name, focus, series, finding, sources } of cities) {
    if (!series) continue;
    pdf.barChart({ ...series, title: name + ' · ' + series.title });
    const context = [focus, series.scope, series.period].filter(Boolean).join(' · ');
    pdf.caption(demand ? context + '\n' + series.note : context);
    if (!demand && comparison.topic !== 'demographics') pdf.caption(series.note);
    if (!finding) pdf.links(sources, false, 'title');
  }

  const population = comparison.topic === 'demographics' ? cities[0].series : undefined;
  if (population) pdf.paragraph(population.note);
  const common = new Set(population?.sources.map(source => source.url));

  for (const { name, focus, finding, rivals, pilot, sources } of cities) {
    if (!finding && !pilot) continue;
    pdf.section(name, pilot ? focus : undefined, rivals ? 80 : 44);
    if (rivals) {
      pdf.table(['Business', 'Offer', 'Where to buy'], rivals.map(rival => [
        rival.name, rival.offer, rival.channel + '\n' + rival.scope,
      ]), [0.24, 0.46, 0.30]);
    }
    if (finding) {
      if (rivals) pdf.caption('Additional example from the wider city guide');
      pdf.heading(finding.title);
      pdf.paragraph(finding.detail);
      pdf.caption(finding.scope + ' · ' + finding.period);
    }
    if (pilot) {
      pdf.heading('Hypothesis');
      pdf.paragraph(pilot.hypothesis);
      pdf.heading('First test');
      pdf.paragraph(pilot.test);
    }
    if (!rivals && !pilot) pdf.links(sources.filter(source => !common.has(source.url)), false, 'title');
  }

  if (population) pdf.links(population.sources, 'Urban population sources', 'title');
  if (comparison.topic === 'competitors' || comparison.topic === 'opportunity') {
    pdf.section('Sources', undefined, 80);
    for (const city of cities) pdf.links(city.sources, city.name);
  }
  return pdf.finish();
}
