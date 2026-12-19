import type { ReleasedCityId } from '../../../data/cityReleases.ts';
import { westSignals } from './west.ts';
import { pacificSignals } from './pacific.ts';
import { globalSignals } from './global.ts';
import type { MarketSignals } from './types.ts';
import { screeningBenchmark } from './newYorkInvesting.ts';
import { marketInsight } from './marketInsight.ts';
import { householdSection, mapSection, reachSection } from '../cityReportSections.ts';
import { budgetAmount, budgetBasis, budgetShareLabel, householdBudgets } from './householdBudgets.ts';

const published: Record<ReleasedCityId, MarketSignals> = {
  ...westSignals,
  ...pacificSignals,
  ...globalSignals,
};

export const marketSignals: Readonly<Record<ReleasedCityId, MarketSignals>> = Object.fromEntries(
  (Object.keys(published) as ReleasedCityId[]).map(id => {
    const { demand, spending, ...rest } = published[id];
    return [id, {
      ...rest,
      demand: { ...demand, insight: marketInsight(id, 'demand', demand) },
      spending: { ...spending, insight: marketInsight(id, 'spending', spending) },
    }];
  }),
) as Record<ReleasedCityId, MarketSignals>;

/** Include the figures used to design the pilot as well as the competing offers. */
export function pilotSources(city: ReleasedCityId) {
  const { demand, spending, competition, rivals } = marketSignals[city];
  const sources = [...demand.sources, ...spending.sources, ...competition.sources, ...rivals.map(rival => rival.source)];
  return sources.filter((item, index) => sources.findIndex(other => other.url === item.url) === index);
}

export const marketSignalSections = [
  mapSection,
  { id: 'market-demand', label: 'Demand' },
  { id: 'market-spending', label: 'Spending' },
  reachSection,
  householdSection,
  { id: 'market-competition', label: 'Competition' },
  { id: 'market-opportunity', label: 'Opportunity' },
] as const;

export const marketNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 12 });

export function marketSignalsText(city: ReleasedCityId): string[] {
  const { demand, spending, rivals, opportunity, competition } = marketSignals[city];
  const lines: string[] = ['Featured market · ' + marketSignals[city].focus, ''];
  for (const [label, series] of [['Local demand', demand], ['Customer spending', spending], ['Competitive benchmark', competition],
    ['Shariah-compliant investing', city === 'new-york' ? screeningBenchmark : undefined]] as const) {
    if (!series) continue;
    lines.push(label.toUpperCase(), series.title, series.scope + ' · ' + series.period, 'Unit: ' + series.unit);
    for (const point of series.points) lines.push(point.label + ' | ' + marketNumber.format(point.value));
    if ('insight' in series && series.insight) lines.push((series.insight.printDisplay ?? series.insight.display) + ' · ' + series.insight.label);
    lines.push(series.note, ...series.sources.map(source => source.title + ' — ' + source.url), '');
    if (series === spending) {
      const budget = householdBudgets[city];
      lines.push('HOUSEHOLD BUDGETS', budget.scope + ' · ' + budget.period,
        'Average · ' + budget.currency + ' ' + budgetAmount(budget) + ' ' + budgetBasis(budget),
        ...budget.items.map(({ label, value }) => [
          label, ...(!budget.sharesOnly ? [budgetAmount(budget, value)] : []), budgetShareLabel(budget, value) + ' of total',
        ].join(' | ')),
        budget.note, budget.source.title + ' — ' + budget.source.url, '');
    }
  }
  lines.push('COMPETITION', 'Selected competing offers');
  for (const rival of rivals) lines.push(rival.name, rival.offer, rival.channel + ' · ' + rival.scope, rival.source.title + ' — ' + rival.source.url, '');
  lines.push('OPPORTUNITY TO TEST', opportunity.hypothesis, 'Pilot: ' + opportunity.test, '');
  return lines;
}
