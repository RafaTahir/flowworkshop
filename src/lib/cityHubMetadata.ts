import { readCityHubPath, releasedCities } from '../data/cityReleases.ts';
import type { NycResearchMetadata } from './nycResearchMetadata.ts';

export function getCityHubMetadata(route: string): NycResearchMetadata | null {
  const path = route.replace(/^#/, '').split(/[?#]/)[0].replace(/\/$/, '');
  const id = readCityHubPath(path);
  const city = releasedCities.find(item => item.id === id);
  if (!city) return null;
  return {
    path,
    heading: city.name,
    title: city.name + ' market-entry guide · Flow',
    description: 'Explore the ' + city.name + ' market, compare local industries and download a 90-day entry plan.',
    imagePath: '/cities/flyovers/' + city.id + '-desktop.webp',
  };
}
