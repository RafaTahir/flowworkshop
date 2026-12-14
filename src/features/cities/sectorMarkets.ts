import { cityHubPath, isReleasedCity, releasedCities, type ReleasedCityId } from '../../data/cityReleases.ts';
import { cityHubContent } from './cityHubContent.ts';
import { businessAnchor, cityReportOrigin } from './cityReportSections.ts';
import type { Business } from './businessCatalog.ts';

export function sectorMarkets(business: Business, ids: readonly ReleasedCityId[]) {
  if (!Array.isArray(ids) || !ids.length || ids.length > releasedCities.length || new Set(ids).size !== ids.length) {
    throw new RangeError('Choose one or more distinct city guides.');
  }
  return Array.from(ids, (id: ReleasedCityId) => {
    if (!isReleasedCity(id)) throw new RangeError('Choose a published city.');
    const priority = cityHubContent[id].priorities.find(item => item.id === business);
    if (!priority) throw new RangeError('Choose an opportunity available in each selected city.');
    const { name, country, region } = releasedCities.find(city => city.id === id)!;
    return { id, name, country, region, priority, url: cityReportOrigin + cityHubPath(id) + '#' + businessAnchor(priority.id) };
  });
}
