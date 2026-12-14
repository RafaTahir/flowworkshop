import { cityHubPath, type ReleasedCityId } from '../../data/cityReleases.ts';
import type { ComparisonTopic } from './comparisonResearch.ts';
import { marketWorkbookOffer, marketWorkbookPricingPath } from './offer.ts';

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

export function compareSavedCities(ids: readonly ReleasedCityId[]) {
  if (ids.length === 1) return compareFromGuide(ids[0], 'demand');
  if (ids.length === 2) return marketWorkbookPricingPath({ first: ids[0], second: ids[1] });
  return null;
}

export function globeComparisonPath(ids: readonly ReleasedCityId[]) {
  if (ids.length > 2) {
    const params = new URLSearchParams({ city: ids[0], topic: 'demand', list: 'saved' });
    return marketWorkbookOffer.path + '?' + params + '#choose-city';
  }
  return compareSavedCities(ids) ?? marketWorkbookOffer.path;
}
