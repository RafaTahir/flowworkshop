import { createReportPdf } from '../../lib/reportPdf.ts';
import type { ComparisonCity, ResearchComparison } from './comparisonResearch.ts';

type Pdf = ReturnType<typeof createReportPdf>;

function plot(pdf: Pdf, { name, focus, series }: ComparisonCity, topic: ResearchComparison['topic'], compact = false) {
  if (!series) return;
  const title = name + ' · ' + series.title;
  if (compact) {
    pdf.barChart({ ...series, title, unit: [series.unit, series.scope, series.period].join(' · ') }, series.points.length >= 4);
    if (topic !== 'demographics') pdf.caption([focus, series.note].filter(Boolean).join(' · '));
    return;
  }
  pdf.barChart({ ...series, title });
  const context = [focus, series.scope, series.period].filter(Boolean).join(' · ');
  pdf.caption(topic === 'demand' ? context + '\n' + series.note : context);
  if (topic !== 'demand' && topic !== 'demographics') pdf.caption(series.note);
}

function details(pdf: Pdf, { rivals, finding, pilot }: ComparisonCity) {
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
}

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
  for (const city of cities) {
    if (!city.series) continue;
    plot(pdf, city, comparison.topic);
    if (!city.finding) pdf.links(city.sources, false, 'title');
  }

  const population = comparison.topic === 'demographics' ? cities[0].series : undefined;
  if (population) pdf.paragraph(population.note);
  const common = new Set(population?.sources.map(source => source.url));

  for (const city of cities) {
    const { name, focus, finding, rivals, pilot, sources } = city;
    if (!finding && !pilot) continue;
    pdf.section(name, pilot || comparison.topic === 'regulations' ? focus : undefined, rivals ? 80 : 44);
    details(pdf, city);
    if (!rivals && !pilot) pdf.links(sources.filter(source => !common.has(source.url)), false, 'title');
  }

  if (population) pdf.links(population.sources, 'Urban population sources', 'title');
  if (comparison.topic === 'competitors' || comparison.topic === 'opportunity') {
    pdf.section('Sources', undefined, 80);
    for (const city of cities) pdf.links(city.sources, city.name);
  }
  return pdf.finish();
}

function overview({ series, finding, focus }: ComparisonCity, topic: ResearchComparison['topic']) {
  if (series && topic === 'demographics') {
    const latest = series.points[series.points.length - 1];
    return latest.value.toLocaleString('en-US') + ' residents\nUN urban centre · ' + latest.label;
  }
  if (series) return series.title + '\n' + series.period;
  return finding?.title ?? focus ?? '';
}

function directory(pdf: Pdf, comparisons: readonly ResearchComparison[]) {
  const names = comparisons[0].cities.map(city => city.name);
  pdf.contents(comparisons.map(({ label }) => ({ title: label, label })));
  pdf.heading('Research at a glance');
  pdf.table(['Topic', ...names], comparisons.map(({ label, cities, topic }) =>
    [label, ...cities.map(city => overview(city, topic))]), [22, 39, 39]);
  const population = comparisons.find(item => item.topic === 'demographics')?.cities[0].series;
  if (population) {
    pdf.heading('Shared population data');
    pdf.caption(population.note);
    pdf.pairedLinks(population.sources, 'UN estimates and methods');
  }
  if (comparisons.length <= (population ? 3 : 5)) {
    pdf.heading('Decision notes');
    const prompts = ['Open question', 'Next action and date'];
    if (!population && comparisons.length <= 3) prompts.unshift('Strongest evidence', 'Main risk');
    pdf.table(['Decision', ...names], prompts.map(prompt => [prompt, '\n\n', '']), [25, 37.5, 37.5]);
  }
}

function chapter(pdf: Pdf, { topic, label, note, cities }: ResearchComparison) {
  // Start each topic on a new sheet so both cities and their references stay together.
  pdf.section(label, topic === 'demographics' ? note + ' See page 1 for UN sources.' : note, 220);
  if (topic === 'demographics') {
    for (const city of cities) plot(pdf, city, topic, true);
    pdf.table(cities.map(city => city.name + ' · Local evidence'), [
      cities.map(({ finding }) => finding!.title + '\n' + finding!.detail),
      cities.map(({ finding }) => finding!.scope + ' · ' + finding!.period),
    ]);
    pdf.links(cities.flatMap(city => city.finding!.sources), false, 'title');
    return;
  }
  for (const [index, city] of cities.entries()) {
    if (topic === 'competitors' && index) pdf.section(label + ' continued', undefined, 220);
    if (city.pilot) {
      pdf.heading([city.name, city.focus].filter(Boolean).join(' · '));
      pdf.table(['Hypothesis', 'First test'], [[city.pilot.hypothesis, city.pilot.test]], [41, 59]);
    } else {
      if (city.series) plot(pdf, city, topic, true);
      else pdf.heading([city.name, city.focus].filter(Boolean).join(' · '));
      details(pdf, city);
    }
    if (city.rivals || city.pilot) pdf.pairedLinks(city.sources, city.name + ' sources');
    else pdf.links(city.sources, false, 'title');
  }
  if (topic === 'regulations') {
    pdf.heading('Before you launch');
    pdf.table(['City', 'Authority to contact', 'Action and deadline'],
      cities.map(city => [city.name, '\n', '']), [24, 38, 38]);
  }
}

export function buildSelectedComparisonPdf(comparisons: readonly ResearchComparison[]): Uint8Array {
  if (!comparisons.length) throw new RangeError('Choose at least one comparison topic.');
  if (comparisons.length === 1) return buildComparisonPdf(comparisons[0]);
  const pdf = createReportPdf({
    title: comparisons[0].cities.map(city => city.name).join(' and '),
    subtitle: 'City comparison · ' + comparisons.length + ' topics',
    compactHeader: true,
    description: 'Choose a topic below to open the evidence. Check the area, dates and units before comparing figures. Select Contents at the foot of any page to return here.',
  });
  directory(pdf, comparisons);
  for (const comparison of comparisons) chapter(pdf, comparison);
  return pdf.finish();
}
