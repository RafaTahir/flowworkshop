import { cityHubPath, isReleasedCity, type ReleasedCityId } from '../../data/cityReleases.ts';
import { createReportPdf } from '../../lib/reportPdf.ts';
import { atlasClimate, atlasClimateInfo, atlasClimateMonths } from './atlasClimate.ts';
import { atlasPopulationByCity, atlasPopulationSource, populationYears } from './atlasPopulation.ts';
import { atlasMeasures, atlasSources, atlasTable } from './cityAtlasModel.ts';
import { cityHubContent } from './cityHubContent.ts';
import { cityPilotMeasures } from './cityPilotMeasures.ts';
import { cityHubPlanPath, cityHubPriorityEvidence } from './cityHubPresentation.ts';
import { businessAnchor, cityReportOrigin as publicOrigin, cityReportSections, cityReportShareLink, reachSection, type CityReportSection } from './cityReportSections.ts';
import { cityMarketEvidence, marketTopics } from './evidence/index.ts';
import { pilotRules } from './evidence/pilotRules.ts';
import { homeInvestingPlanLink } from '../entry/boroughInvestingRoute.ts';
import { marketSignals, pilotSources } from './marketSignals/index.ts';
import { customerReach, reachAmount, reachCredit, reachPercent, reachSources } from './marketSignals/customerReach.ts';
import { budgetAmount, budgetBasis, budgetShareLabel, householdBudgets, type HouseholdBudget } from './marketSignals/householdBudgets.ts';
import { writeScreeningPrices } from '../nyc/screeningPricesPdf.ts';
import type { MetricSeries } from './marketSignals/types.ts';

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 });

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

function reach(pdf: PdfWriter, city: ReleasedCityId, withContents: boolean) {
  const { centre, centreId, areaKm2, history, country, digital, test, measure } = customerReach(city);
  pdf.heading('Building footprint · ' + centre);
  pdf.caption('JRC urban centre ' + centreId + ' · ' + number.format(areaKm2) + ' km². The fixed area may span multiple cities. 2025 is a projection.');
  pdf.table(['Year', 'Total footprint (km²)', 'Mainly non-residential (km²)', 'Share of total'],
    history.map(({ year, total, nonResidential }) =>
      [year, reachAmount.format(total), reachAmount.format(nonResidential), reachPercent(nonResidential / total)]),
    [14, 28, 37, 21]);

  // The urban subsample can be missing. Use one denominator for every bar.
  const tight = withContents && digital.length > 3;
  pdf.barChart({
    title: 'Digital access · ' + country + ' · 2024',
    unit: 'Ages 15+ · National bars · Figures show national / all urban areas' +
      (digital.some(row => row.urban === null) ? ' · N/A unavailable' : ''),
    scaleMax: 100, valueSuffix: '%',
    points: digital.map(({ label, national, urban }) => ({
      label, value: national * 100, displayValue: reachPercent(national) + ' / ' + (urban === null ? 'N/A' : reachPercent(urban)),
    })),
  }, tight);
  if (!tight) pdf.caption('The urban sample spans the country. Record local responses in the Excel workbook to compare your audience with the survey.');
  pdf.actionCard({
    badge: 'Open', link: 'City guide', title: 'Test a local channel', action: test, outcome: measure,
  }, publicOrigin + cityHubPath(city) + '#' + reachSection.id);
  pdf.pairedLinks(reachSources, 'Sources');
  pdf.caption(reachCredit);
}

function spendingWithBudget(pdf: PdfWriter, series: MetricSeries, budget: HouseholdBudget, compact: boolean) {
  // The bars already show the exact values. Save the table for the separate survey and its denominator.
  pdf.caption(series.period + ' · ' + series.scope);
  pdf.barChart(series, compact);
  pdf.paragraph(series.note);
  pdf.links(series.sources, false, 'title');

  pdf.heading('Average budget · ' + budget.currency + ' ' + budgetAmount(budget) + ' ' + budgetBasis(budget));
  pdf.caption(budget.period + ' · ' + budget.scope);
  const rows = budget.items.map(({ label, value }) => {
    const share = budgetShareLabel(budget, value);
    return budget.sharesOnly ? [label, share] : [label, budgetAmount(budget, value), share];
  });
  if (budget.sharesOnly) pdf.table(['Selected categories', 'Share of total'], rows, [72, 28]);
  else pdf.table(['Selected categories', budget.currency, 'Share of total'], rows, [52, 25, 23]);
  pdf.caption(budget.note);
  pdf.links([budget.source], false, 'title');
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
  const sources = pilotSources(city);
  if (sources.length > 8) pdf.pairedLinks(sources, 'Evidence behind the test');
  else pdf.links(sources, 'Evidence behind the test', 'title');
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
    pdf.links(source.links.map(({ label, url }) => ({ title: label, url })), 'Sources', 'title');
  }
}

function evidence(pdf: PdfWriter, city: ReleasedCityId) {
  const market = cityMarketEvidence[city];
  const guide = cityHubContent[city];
  pdf.paragraph(guide.boundary);
  for (const { label, key } of marketTopics) {
    pdf.heading(label, 42);
    for (const finding of market[key]) {
      pdf.heading(finding.title, 32);
      pdf.paragraph(finding.detail);
      pdf.caption(finding.period + ' · ' + finding.scope);
      pdf.links(finding.sources, false, 'title');
    }
  }

  if (guide.overview.length) {
    pdf.heading('City guide evidence', 42);
    for (const item of guide.overview) {
      pdf.heading(item.title, 32);
      pdf.paragraph(item.reading);
      pdf.caption(item.period + ' · ' + item.scope);
      pdf.caption(item.limit);
      pdf.links(item.sources, false, 'title');
    }
  }

  const { industries } = guide;
  if (industries.categories.length) {
    pdf.heading(industries.heading, 48);
    pdf.caption(industries.classification);
    pdf.paragraph(industries.scope);
    if (industries.categories.some(({ code }) => code)) {
      pdf.table(['Code', 'Industry'], industries.categories.map(({ code, name }) => [code ?? '', name]), [0.18, 0.82]);
    } else {
      pdf.table(['Industry'], industries.categories.map(({ name }) => [name]));
    }
    pdf.links([industries.source, industries.directory].filter(link => link !== undefined).map(link => ({
      title: link.title,
      url: new URL(link.url, publicOrigin).href,
    })), 'Sources', 'title');
  }
  for (const [index, priority] of guide.priorities.entries()) {
    const rows = cityHubPriorityEvidence(priority);
    if (pdf.businessPage({ ...priority, rows }, index + 1, guide.priorities.length)) continue;
    pdf.heading(priority.title, 35);
    pdf.caption(priority.scope);
    for (const { label, evidence } of rows) {
      pdf.heading(label + ' · ' + evidence.title, 24);
      pdf.paragraph(evidence.reading);
      pdf.caption(evidence.period + ' · ' + evidence.scope);
      pdf.caption(evidence.limit);
      pdf.links(evidence.sources, false, 'title');
    }
    pdf.paragraph(priority.test);
  }
}

export function buildBusinessPdf(city: ReleasedCityId, priorityId: string) {
  if (!isReleasedCity(city)) throw new RangeError('Choose a published city.');
  const guide = cityHubContent[city];
  const priority = guide.priorities.find(item => item.id === priorityId);
  if (!priority) throw new RangeError('Choose an opportunity available in this city.');
  return createReportPdf({
    title: guide.name,
    subtitle: guide.name + ' · Field brief',
    openingBrief: { ...priority, rows: cityHubPriorityEvidence(priority) },
  }).finish({ title: 'Open this opportunity', url: publicOrigin + cityHubPath(city) + '#' + businessAnchor(priority.id) });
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
  const budget = householdBudgets[city];
  const budgetFirst = requested[0] === 'spending';
  const pilotOnly = requested.length === 1 && requested[0] === 'opportunity';
  const chartFirst = requested[0] === 'demand' || requested[0] === 'spending';
  const planFirst = requested[0] === 'plan';
  const compact = chartFirst || requested[0] === 'reach' || requested[0] === 'competition' || requested[0] === 'opportunity' || planFirst;
  const pdf = createReportPdf({
    title: guide.name,
    subtitle: pilotOnly ? 'Pilot worksheet' : planFirst ? 'Market entry' : compact ? signals.focus : 'Market-entry guide',
    compactHeader: compact,
    description: pilotOnly ? signals.focus : chartFirst && !budgetFirst && requested.length > 1 ? guide.description
      : compact ? undefined : signals.focus + '. ' + guide.description,
  });

  const chapters = requested.map(id => cityReportSections.find(section => section.id === id)!);
  if (chapters.length >= 3) pdf.contents(chapters.map(({ label }) => ({ title: label, label })), compact ? 'row' : 'list');

  const renderers: Record<CityReportSection, () => void> = {
    demand: () => metric(pdf, signals.demand, city === 'auckland' && requested.length > 1),
    reach: () => reach(pdf, city, requested[0] === 'reach' && chapters.length >= 3),
    spending: () => spendingWithBudget(pdf, signals.spending, budget, budgetFirst && chapters.length >= 3),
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
        writeScreeningPrices(pdf);
      }
    },
    opportunity: () => opportunity(pdf, city),
    atlas: () => atlas(pdf, city),
    evidence: () => evidence(pdf, city),
    plan: () => {
      const plan = (day?: number) => new URL(cityHubPlanPath(city, day), publicOrigin).href;
      pdf.caption('Select a day to open its checklist. Each step ends with the result to record.');
      for (const phase of guide.phases) pdf.milestone(phase, plan(phase.day));
      const check = pilotRules[city];
      pdf.heading('Pilot check · ' + signals.focus);
      pdf.paragraph(check.detail);
      pdf.caption(check.scope + ' · ' + check.period);
      pdf.pairedLinks([
        { title: 'Open the interactive 90-day plan', url: plan() },
        ...(city === 'new-york' ? [{ title: homeInvestingPlanLink.title, url: new URL(homeInvestingPlanLink.url, publicOrigin).href }] : []),
        ...check.sources, ...(guide.research?.sources ?? []),
      ], 'Plan and sources');
    },
  };

  for (const section of chapters) {
    const { id } = section;
    const series = id === 'demand' || id === 'spending' || id === 'competition' ? signals[id] : undefined;
    // Keep the price chart, offer table and publisher links together in longer selections too.
    const keepWith = id === 'spending' && !budgetFirst ? 215 : id === 'competition' ? 180
      : series ? 34 + 10 * series.points.length : id === 'atlas' ? 69 : id === 'opportunity' ? 145 : 23;
    const startFresh = (id === 'plan' && !planFirst) || (id === 'reach' && requested[0] !== 'reach');
    pdf.section(section.label, undefined, startFresh ? 220 : keepWith);
    renderers[id]();
  }
  return pdf.finish({ title: 'Customize in Flow', url: cityReportShareLink(publicOrigin, city, requested) });
}
