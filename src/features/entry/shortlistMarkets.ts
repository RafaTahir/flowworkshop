import { cityHubPath, releasedCities, type ReleasedCityId } from '../../data/cityReleases.ts';
import { marketSignals } from '../cities/marketSignals/index.ts';
import type { MarketSignals } from '../cities/marketSignals/types.ts';

export type ShortlistMarket = MarketSignals & {
  id: ReleasedCityId;
  name: string;
  country: string;
  guideUrl: string;
};

/** Keep both downloads in the same order as the reader's saved guides. */
export function shortlistMarkets(ids: readonly ReleasedCityId[]): ShortlistMarket[] {
  if (!ids.length || ids.length > releasedCities.length || new Set(ids).size !== ids.length) {
    throw new RangeError('Choose one or more distinct city guides.');
  }
  return ids.map(id => {
    const city = releasedCities.find(item => item.id === id);
    if (!city) throw new RangeError('Unknown city guide.');
    return {
      id, name: city.name, country: city.country,
      guideUrl: 'https://flowworkshop.vercel.app' + cityHubPath(id),
      ...marketSignals[id],
    };
  });
}
