export const CITY_GUIDE_SECTIONS = ['Overview', 'Market context', 'Launch path', 'Sources'] as const;
export type CityGuideSection = typeof CITY_GUIDE_SECTIONS[number];
const paths: Record<CityGuideSection, string> = { Overview: '', 'Market context': 'market-context', 'Launch path': 'launch-path', Sources: 'sources' };
export function cityGuideSection(path?: string): CityGuideSection {
  return CITY_GUIDE_SECTIONS.find(section => paths[section] === path) || 'Overview';
}
export function cityGuideHref(cityId: string, section: CityGuideSection = 'Overview'): string {
  return `#/city/${encodeURIComponent(cityId)}${paths[section] ? `/${paths[section]}` : ''}`;
}
