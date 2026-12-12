import type { ReleasedCityId } from '../../../data/cityReleases.ts';
import { westSignals } from './west.ts';
import { pacificSignals } from './pacific.ts';
import { globalSignals } from './global.ts';
import type { MarketSignals } from './types.ts';
import { screeningBenchmark } from './newYorkInvesting.ts';

export const marketSignals: Readonly<Record<ReleasedCityId, MarketSignals>> = {
  ...westSignals,
  ...pacificSignals,
  ...globalSignals,
};

export const marketSignalSections = [
  { id: 'market-demand', label: 'Demand' },
  { id: 'market-spending', label: 'Spending' },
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
    lines.push(series.note, ...series.sources.map(source => source.title + ' — ' + source.url), '');
  }
  lines.push('COMPETITION', 'Selected competing offers');
  for (const rival of rivals) lines.push(rival.name, rival.offer, rival.channel + ' · ' + rival.scope, rival.source.title + ' — ' + rival.source.url, '');
  lines.push('OPPORTUNITY TO TEST', opportunity.hypothesis, 'Pilot: ' + opportunity.test, '');
  return lines;
}
