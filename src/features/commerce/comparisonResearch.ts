import { releasedCities, type ReleasedCityId } from '../../data/cityReleases.ts';
import { atlasPopulationByCity, atlasPopulationSource, populationYears } from '../cities/atlasPopulation.ts';
import { cityMarketEvidence } from '../cities/evidence/index.ts';
import type { MarketFinding } from '../cities/evidence/types.ts';
import { marketSignals } from '../cities/marketSignals/index.ts';
import type { MarketSignals, MetricSeries, Rival, SignalSource } from '../cities/marketSignals/types.ts';
import type { MarketWorkbookPair } from './offer.ts';

export const comparisonTopics = [
  { key: 'demand', label: 'Local demand', note: 'Each chart uses its own scale. Check the market, area and dates before comparing demand.' },
  { key: 'spending', label: 'Spending', note: 'Each chart uses its own scale. Check the units, currency and period before comparing spending.' },
  { key: 'competitors', label: 'Competitors', note: 'Review the offers, prices and sales channels in each market. Each chart has its own scale.' },
  { key: 'demographics', label: 'Demographics', note: 'Both charts use the same population scale and the UN definition of an urban centre.' },
  { key: 'regulations', label: 'Regulations', note: 'Start with one local requirement per city. Open the original sources to check which rules apply to your business.' },
  { key: 'opportunity', label: 'Pilot ideas', note: 'Each pilot tests an assumption about the featured market. Use the sources to check the reasoning behind it.' },
] as const;

export type ComparisonTopic = typeof comparisonTopics[number]['key'];
export type ComparisonCity = {
  id: ReleasedCityId;
  name: string;
  focus?: string;
  series?: MetricSeries;
  finding?: MarketFinding;
  rivals?: readonly Rival[];
  pilot?: MarketSignals['opportunity'];
  sources: readonly SignalSource[];
};

export type ResearchComparison = {
  topic: ComparisonTopic;
  label: string;
  note: string;
  cities: ComparisonCity[];
};

function urbanPopulation(id: ReleasedCityId): MetricSeries {
  const { sourceCity, population } = atlasPopulationByCity[id];
  const source = atlasPopulationSource;
  return {
    title: 'Urban population',
    unit: 'Residents',
    scope: sourceCity + ' urban centre',
    period: 'UN estimates, 1990–' + source.estimateThrough,
    note: source.boundary,
    points: populationYears.flatMap((year, index) => year <= source.estimateThrough
      ? [{ label: String(year), value: population[index] }] : []),
    sources: [
      { title: source.publisher + ' · ' + source.publication, url: source.url },
      { title: source.title, url: source.dataUrl },
      { title: 'Urban centre methodology', url: source.methodologyUrl },
      { title: source.license, url: source.licenseUrl },
    ],
  };
}

/** Show what a visitor will actually compare before they change a city. */
export function cityComparisonPreview(id: ReleasedCityId, topic: ComparisonTopic) {
  const signals = marketSignals[id];
  if (topic === 'opportunity') return { title: signals.focus, context: '' };
  if (topic === 'regulations') {
    const { title, period } = cityMarketEvidence[id].regulations[0];
    return { title, context: period };
  }
  if (topic === 'demographics') {
    const population = urbanPopulation(id);
    const latest = population.points[population.points.length - 1];
    return { title: Number(latest.value).toLocaleString('en-US') + ' residents', context: 'UN urban centre estimate · ' + latest.label };
  }
  const { title, period, unit } = signals[topic === 'competitors' ? 'competition' : topic];
  return { title, context: topic === 'spending' ? unit + ' · ' + period : period };
}

function cityResearch(id: ReleasedCityId, topic: ComparisonTopic): ComparisonCity {
  const signals = marketSignals[id];
  const name = releasedCities.find(city => city.id === id)!.name;
  const city: ComparisonCity = { id, name, sources: [] };
  if (topic === 'regulations' || topic === 'competitors' || topic === 'demographics') {
    city.finding = cityMarketEvidence[id][topic][0];
  }
  if (topic === 'demographics') city.series = urbanPopulation(id);
  if (topic !== 'demographics' && topic !== 'regulations') city.focus = signals.focus;
  if (topic === 'demand' || topic === 'spending') city.series = signals[topic];
  if (topic === 'competitors') {
    city.series = signals.competition;
    city.rivals = signals.rivals;
  }
  if (topic === 'opportunity') city.pilot = signals.opportunity;
  const sources = [
    ...(city.series?.sources ?? []),
    ...(city.rivals ?? []).map(rival => rival.source),
    ...(city.finding?.sources ?? []),
    ...(city.pilot ? [...signals.demand.sources, ...signals.spending.sources, ...signals.competition.sources] : []),
  ];
  city.sources = [...new Map(sources.map(source => [source.url, source])).values()];
  return city;
}

export function comparisonResearch(pair: MarketWorkbookPair, topic: ComparisonTopic): ResearchComparison {
  const { label, note } = comparisonTopics.find(item => item.key === topic)!;
  const cities = [pair.first, pair.second].map(id => cityResearch(id, topic));
  if (topic === 'demographics') {
    const scaleMax = Math.max(...cities.flatMap(city => city.series!.points.map(point => point.value)));
    for (const city of cities) city.series = { ...city.series!, scaleMax };
  }
  return { topic, label, note, cities };
}
