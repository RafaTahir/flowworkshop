import { isReleasedCity, type ReleasedCityId } from '../../data/cityReleases.ts';
import { createReportPdf } from '../../lib/reportPdf.ts';
import { atlasClimate, atlasClimateInfo, atlasClimateMonths } from './atlasClimate.ts';
import { atlasPopulationByCity, atlasPopulationSource, populationYears } from './atlasPopulation.ts';
import { atlasMeasures, atlasSources, atlasTable } from './cityAtlasModel.ts';
import { cityHubContent } from './cityHubContent.ts';
import { cityPilotMeasures } from './cityPilotMeasures.ts';
import { cityHubPlanPath, cityHubPriorityEvidence } from './cityHubPresentation.ts';
import { cityReportSections, type CityReportSection } from './cityReportSections.ts';
import { cityMarketEvidence, marketTopics } from './evidence/index.ts';
import { marketSignals, pilotSources } from './marketSignals/index.ts';
import { screeningBenchmark, screeningPriceGap, twelveScreeningPayments } from './marketSignals/newYorkInvesting.ts';
import type { MetricSeries } from './marketSignals/types.ts';

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 });
const publicOrigin = 'https://flowworkshop.vercel.app';

type PdfWriter = ReturnType<typeof createReportPdf>;

function metric(pdf: PdfWriter, series: MetricSeries, pairCounters = false) {
  pdf.caption(series.period + ' · ' + series.scope);
  pdf.barChart(series);
  const rows = series.points.map(({ label, value }) => [label, number.format(value)]);
  if (pairCounters) {
    // Keep all six Auckland counters, the survey note and the source links with the chart.
    const half = Math.ceil(rows.length / 2);
    pdf.table(['Counter', 'Avg. crossings', 'Counter', 'Avg. crossings'],
      rows.slice(0, half).map((row, i) => [...row, ...(rows[half + i] ?? ['', ''])]), [0.28, 0.22, 0.28, 0.22]);
  } else {
    pdf.table(['Observation', 'Value (' + series.unit + ')'], rows, [0.58, 0.42]);
  }
  pdf.paragraph(series.note);
  pdf.links(series.sources, 'Sources', 'title');
}

function opportunity(pdf: PdfWriter, city: ReleasedCityId) {
  const { hypothesis, test } = marketSignals[city].opportunity;
  const { setup, reached, converted, quantity, currency, unit } = cityPilotMeasures[city];
  const hourly = city === 'toronto' || city === 'berlin';
  pdf.paragraph(hypothesis);
  pdf.heading('How to run it', 99);
  pdf.paragraph(test);
  pdf.comparisonGrid(setup, [
    reached, converted, quantity, 'Receipts after refunds (' + currency + ')', 'Direct costs (' + currency + ')',
    ...(hourly ? ['Guide hours'] : []),
  ]);
  const base = reached.toLowerCase();
  pdf.heading('Compare the results', 19);
  pdf.paragraph([
    'Conversion (%) = ' + converted.toLowerCase() + ' / ' + base + ' × 100',
    city === 'auckland' ? 'Paid pickups per 100 offers = paid pickups / offers made × 100'
      : quantity + ' per ' + unit + ' = ' + quantity.toLowerCase() + ' / ' + base,
    'Contribution per ' + (hourly ? 'guide hour' : unit) + ' = (receipts - direct costs) / ' + (hourly ? 'guide hours' : base),
  ].join('\n'));
  pdf.links(pilotSources(city), 'Evidence behind the test', 'title');
}

function atlas(pdf: PdfWriter, city: ReleasedCityId) {
  const population = atlasPopulationByCity[city];
  const climate = atlasClimate[city];
  const projectionFrom = populationYears.findIndex(year => year > atlasPopulationSource.estimateThrough);
  for (const { key, label } of atlasMeasures) {
    const table = atlasTable(city, key);
    const source = atlasSources(city, key);
    if (key === 'climate') {
      pdf.lineChart({
        title: 'Typical rainfall',
        unit: 'Mean precipitation (mm per day)',
        points: atlasClimateMonths.map((label, i) => ({ label, value: climate.precipitationMmPerDay[i] })),
      });
      pdf.lineChart({
        title: 'Typical air temperature',
        unit: 'Mean air temperature (°C)',
        points: atlasClimateMonths.map((label, i) => ({ label, value: climate.temperatureC[i] })),
      });
      pdf.caption(atlasClimateInfo.scope);
    } else {
      pdf.lineChart({
        title: label,
        unit: key === 'population' ? 'Residents' : 'People per km² of land',
        points: populationYears.map((year, i) => ({ label: String(year), value: population[key][i] })),
        projectionFrom,
      });
      pdf.caption(atlasPopulationSource.boundary);
    }
    pdf.caption(table.caption);
    pdf.table(table.headers, table.rows);
    pdf.caption(source.credit);
    pdf.links(source.links.map(({ label, url }) => ({ title: label, url })));
  }
}

function evidence(pdf: PdfWriter, city: ReleasedCityId) {
  const market = cityMarketEvidence[city];
  const guide = cityHubContent[city];
  pdf.paragraph(guide.boundary);
  for (const { label, key } of marketTopics) {
    pdf.heading(label);
    for (const finding of market[key]) {
      pdf.heading(finding.title);
      pdf.paragraph(finding.detail);
      pdf.caption(finding.period + ' · ' + finding.scope);
      pdf.links(finding.sources);
    }
  }

  if (guide.overview.length) {
    pdf.heading('City guide evidence');
    for (const item of guide.overview) {
      pdf.heading(item.title);
      pdf.paragraph(item.reading);
      pdf.caption(item.period + ' · ' + item.scope);
      pdf.caption(item.limit);
      pdf.links(item.sources);
    }
  }

  if (guide.priorities.length) {
    pdf.heading('Industry priorities');
    for (const priority of guide.priorities) {
      pdf.heading(priority.title);
      pdf.caption(priority.scope);
      for (const { label, evidence } of cityHubPriorityEvidence(priority)) {
        pdf.heading(label + ' · ' + evidence.title);
        pdf.paragraph(evidence.reading);
        pdf.caption(evidence.period + ' · ' + evidence.scope);
        pdf.caption(evidence.limit);
        pdf.links(evidence.sources);
      }
      pdf.paragraph(priority.test);
    }
  }

  const { industries } = guide;
  if (industries.categories.length) {
    pdf.heading(industries.heading);
    pdf.caption(industries.classification);
    pdf.paragraph(industries.scope);
    pdf.table(['Code', 'Industry'], industries.categories.map(({ code, name }) => [code ?? '', name]), [0.18, 0.82]);
    pdf.links([industries.source, industries.directory].filter(link => link !== undefined).map(link => ({
      title: link.title,
      url: new URL(link.url, publicOrigin).href,
    })));
  }
}

export async function buildCityReportPdf(
  city: ReleasedCityId,
  sections: readonly CityReportSection[] = cityReportSections.map(({ id }) => id),
): Promise<Uint8Array> {
  if (!isReleasedCity(city)) throw new RangeError('Unknown city guide.');
  const requested = [...new Set(sections)];
  if (!requested.length || requested.some(id => !cityReportSections.some(section => section.id === id))) {
    throw new RangeError('Choose at least one valid report section.');
  }

  const guide = cityHubContent[city];
  const signals = marketSignals[city];
  const pilotOnly = requested.length === 1 && requested[0] === 'opportunity';
  const chartFirst = requested[0] === 'demand' || requested[0] === 'spending';
  const compact = chartFirst || requested[0] === 'competition' || requested[0] === 'opportunity';
  const pdf = createReportPdf({
    title: guide.name,
    subtitle: pilotOnly ? 'Pilot worksheet' : compact ? signals.focus : 'Market-entry guide',
    compactHeader: compact,
    description: pilotOnly ? signals.focus : chartFirst && requested.length > 1 ? guide.description
      : compact ? undefined : signals.focus + '. ' + guide.description,
  });

  const chapters = requested.map(id => cityReportSections.find(section => section.id === id)!);
  if (chapters.length >= 3) pdf.contents(chapters.map(({ label }) => ({ title: label, label })), compact ? 'row' : 'list');

  const renderers: Record<CityReportSection, () => void> = {
    demand: () => metric(pdf, signals.demand, city === 'auckland' && requested.length > 1),
    spending: () => metric(pdf, signals.spending),
    competition: () => {
      const { competition, rivals } = signals;
      pdf.caption(competition.period + ' · ' + competition.scope);
      pdf.barChart(competition);
      pdf.paragraph(competition.note);
      pdf.table(['Business', 'Offer', 'Channel', 'Coverage'],
        rivals.map(rival => [rival.name, rival.offer, rival.channel, rival.scope]), [21, 40, 19, 20]);
      const links = [...competition.sources, ...rivals.map(rival => rival.source)];
      pdf.links(links.filter((link, i) => i === links.findIndex(other => other.url === link.url)), 'Sources', 'title');
      if (city === 'new-york') {
        pdf.heading('Shariah-compliant investing in New York', 220);
        pdf.caption(screeningBenchmark.period + ' · ' + screeningBenchmark.scope);
        pdf.barChart(screeningBenchmark);
        pdf.table(['Offer', 'Monthly', '12 payments', 'Gap vs $60'],
          screeningBenchmark.points.map(({ label, value }) => {
            const gap = screeningPriceGap(value);
            return [label, '$' + value.toFixed(2), '$' + twelveScreeningPayments(value).toFixed(2),
              (gap < 0 ? '−' : gap > 0 ? '+' : '') + '$' + Math.abs(gap).toFixed(2)];
          }), [42, 17, 22, 19]);
        pdf.caption('Positive gaps cost more than $5/month. Figures exclude tax, trials and prepaid discounts.');
        pdf.caption(screeningBenchmark.note);
        pdf.pairedLinks([
          ...screeningBenchmark.sources,
          { title: 'Annual fees and investing kit', url: publicOrigin + '/nyc/investing?filter=screening' },
          { title: 'Explore local programs by borough', url: publicOrigin + '/nyc/muslim-markets' },
        ], 'Sources and next steps');
      }
    },
    opportunity: () => opportunity(pdf, city),
    atlas: () => atlas(pdf, city),
    evidence: () => evidence(pdf, city),
    plan: () => {
      pdf.table(['When', 'Milestone', 'Action and outcome'], guide.phases.map(phase => [
        'Day ' + phase.day,
        phase.title,
        phase.action + '\n' + phase.outcome,
      ]), [0.14, 0.24, 0.62]);
      if (guide.research) {
        pdf.heading(guide.research.pilot.title);
        pdf.paragraph(guide.research.pilot.introduction);
        pdf.paragraph(guide.research.pilot.action);
        pdf.caption(guide.research.pilot.measure);
        pdf.links(guide.research.sources);
      }
      pdf.links([{ title: 'Open the interactive 90-day plan', url: new URL(cityHubPlanPath(city), publicOrigin).href }], 'Plan link');
    },
  };

  for (const section of chapters) {
    const { id } = section;
    const series = id === 'demand' || id === 'spending' || id === 'competition' ? signals[id] : undefined;
    // Keep the price chart, offer table and publisher links together in longer selections too.
    const keepWith = id === 'competition' ? 180 : series ? 34 + 10 * series.points.length : id === 'atlas' ? 69 : id === 'opportunity' ? 145 : 23;
    pdf.section(section.label, undefined, keepWith);
    renderers[id]();
  }
  return pdf.finish();
}
