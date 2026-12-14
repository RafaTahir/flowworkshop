import { releasedCities, type ReleasedCityId } from '../../data/cityReleases.ts';
import { atlasPopulationByCity, atlasPopulationSource, populationYears } from '../cities/atlasPopulation.ts';
import { cityMarketEvidence } from '../cities/evidence/index.ts';
import type { MarketFinding } from '../cities/evidence/types.ts';
import { marketSignals, pilotSources } from '../cities/marketSignals/index.ts';
import type { MarketSignals, MetricSeries, Rival, SignalSource } from '../cities/marketSignals/types.ts';
import type { MarketWorkbookPair } from './offer.ts';

import { comparisonTopics, type ComparisonTopic } from './comparisonTopics.ts';
export { comparisonTopics, type ComparisonTopic };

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
    return { title, context: signals.focus + ' · ' + period };
  }
  if (topic === 'demographics') {
    const population = urbanPopulation(id);
    const latest = population.points[population.points.length - 1];
    return { title: Number(latest.value).toLocaleString('en-US') + ' residents', context: 'UN urban centre estimate · ' + latest.label };
  }
  const { title, period, unit } = signals[topic === 'competitors' ? 'competition' : topic];
  return { title, context: unit + ' · ' + period };
}

function cityResearch(id: ReleasedCityId, topic: ComparisonTopic): ComparisonCity {
  const signals = marketSignals[id];
  const name = releasedCities.find(city => city.id === id)!.name;
  const city: ComparisonCity = { id, name, sources: [] };
  if (topic === 'regulations' || topic === 'competitors' || topic === 'demographics') {
    city.finding = cityMarketEvidence[id][topic][0];
  }
  if (topic === 'demographics') city.series = urbanPopulation(id);
  if (topic !== 'demographics') city.focus = signals.focus;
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
    ...(city.pilot ? pilotSources(id) : []),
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
