import { cityHubPath, type ReleasedCityId } from '../../data/cityReleases.ts';
import type { ComparisonTopic } from './comparisonResearch.ts';
import { marketWorkbookOffer } from './offer.ts';

const guideSections: Record<ComparisonTopic, string> = {
  demand: 'market-demand',
  spending: 'market-spending',
  competitors: 'market-competition',
  demographics: 'city-market-demographics',
  regulations: 'city-market-regulations',
  opportunity: 'market-opportunity',
};

export function compareFromGuide(city: ReleasedCityId, topic: ComparisonTopic) {
  return marketWorkbookOffer.path + '?' + new URLSearchParams({ city, topic }) + '#choose-city';
}

export function guideFromComparison(city: ReleasedCityId, topic: ComparisonTopic) {
  return cityHubPath(city) + '#' + guideSections[topic];
}
