/** Research footprint, not a claim of nationwide operational or data coverage. */
export const SEA_REGION = 'Southeast Asia';
export const SEA_MARKETS = [
  { cityId: 'singapore', country: 'Singapore', featureId: '702', depth: 'pilot' },
  { cityId: 'kuala-lumpur', country: 'Malaysia', featureId: '458', depth: 'pilot' },
  { cityId: 'bangkok', country: 'Thailand', featureId: '764', depth: 'launch' },
  { cityId: 'ho-chi-minh-city', country: 'Vietnam', featureId: '704', depth: 'launch' },
  { cityId: 'jakarta', country: 'Indonesia', featureId: '360', depth: 'launch' },
  { cityId: 'manila', country: 'Philippines', featureId: '608', depth: 'launch' },
] as const;
export const seaMarket = (cityId: string) => SEA_MARKETS.find(market => market.cityId === cityId);
export const seaFeature = (feature: object) => SEA_MARKETS.find(market => market.featureId === String((feature as { id?: string | number }).id));
export const seaCoverageLabel = (cityId: string) => seaMarket(cityId)?.depth === 'pilot' ? 'Deeper city pilot' : seaMarket(cityId)?.depth === 'launch' ? 'Launch research' : seaMarket(cityId) ? 'Setup guide' : null;
const views: Record<string, { lat: number; lng: number; altitude: number; zoom: number }> = {
  [SEA_REGION]: { lat: 6, lng: 111, altitude: 1.15, zoom: 1.6 },
  All: { lat: 20, lng: 90, altitude: 2.1, zoom: 1 }, Asia: { lat: 22, lng: 105, altitude: 1.65, zoom: 1.25 },
  Europe: { lat: 47, lng: 12, altitude: 1.65, zoom: 1.25 }, Americas: { lat: 16, lng: -85, altitude: 1.65, zoom: 1.25 },
  Africa: { lat: -5, lng: 20, altitude: 1.65, zoom: 1.25 }, Oceania: { lat: -25, lng: 140, altitude: 1.65, zoom: 1.25 },
  'Middle East': { lat: 25, lng: 48, altitude: 1.65, zoom: 1.25 },
};
export const globeRegionView = (region: string) => views[region] || views.All;
