import type { GlobeView } from './globeGesture.ts';
import { boroughStops, destinationCity, destinationLabel, districtNames, isDestination, readEarthView, type Destination, type EarthView } from './earthView.ts';
import { cityBusinesses, type Business } from '../features/cities/businessCatalog.ts';
import { isReleasedCity } from '../data/cityReleases.ts';
import { financeShortcuts, type FinanceShortcut } from './globeFinance.ts';

export const globeHomeView: GlobeView = { lat: 30, lng: -32, zoom: 1 };
export const globeMarkerMatchesRegion = (city: { region: string }, region: string) =>
  region === 'World' || city.region === region;
export type GlobeOpener = { city: string; source: 'marker' | 'directory' | 'voice' | 'earth'; shortcut?: FinanceShortcut } | { source: 'business' };
export type GlobeLandingState = {
  destination?: Destination;
  earth?: EarthView;
  view: GlobeView; layer: 'day' | 'night'; directory: boolean; region?: string; sector?: Business; opener?: GlobeOpener;
};

export function readGlobeView(value: unknown): GlobeView {
  if (!value || typeof value !== 'object') return { ...globeHomeView };
  const { lat, lng, zoom } = value as Partial<GlobeView>;
  if (typeof lat !== 'number' || typeof lng !== 'number' || typeof zoom !== 'number' ||
      !Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(zoom)) return { ...globeHomeView };
  return {
    lat: Math.max(-80, Math.min(80, lat)), lng: ((lng % 360 + 540) % 360) - 180,
    zoom: Math.max(.75, Math.min(3.7, zoom)),
  };
}

export function readGlobeLanding(value: unknown, cityIds: readonly string[], regionNames: readonly string[] = []): GlobeLandingState {
  const saved = value && typeof value === 'object' ? value as Partial<GlobeLandingState> : {};
  const opener = saved.opener;
  const earth = readEarthView(saved.earth);
  const sector = saved.directory === true && opener?.source === 'directory' && cityIds.includes(opener.city) &&
    isReleasedCity(opener.city) && saved.sector && cityBusinesses(opener.city).includes(saved.sector) ? saved.sector : undefined;
  const shortcut = sector === 'finance' && opener?.source === 'directory'
    ? financeShortcuts.find(item => item.key === opener.shortcut)?.key : undefined;
  return {
    view: readGlobeView(saved.view), layer: saved.layer === 'night' ? 'night' : 'day', directory: saved.directory === true,
    ...(earth && { earth }),
    ...(earth && opener?.source === 'earth' && typeof saved.destination === 'string' &&
      isDestination(saved.destination) && destinationCity(saved.destination) === opener.city && { destination: saved.destination }),
    ...(saved.region && regionNames.includes(saved.region) ? { region: saved.region } : {}),
    ...(sector && { sector }),
    ...(opener?.source === 'business' ? { opener: { source: 'business' } } :
      opener && cityIds.includes(opener.city) && (opener.source === 'marker' || opener.source === 'directory' || opener.source === 'voice' || (opener.source === 'earth' && earth))
      ? { opener: { city: opener.city, source: opener.source, ...(shortcut && { shortcut }) } } : {}),
  };
}

export const cityAliases: Record<string, string[]> = {
  'new-york': ['nyc', 'n y c', 'new york', 'big apple'], 'san-francisco': ['sf', 's f'],
  'kuala-lumpur': ['kl', 'k l'], 'ho-chi-minh-city': ['ho chi minh', 'hcmc', 'h c m c', 'saigon'],
  'mexico-city': ['cdmx', 'c d m x', 'ciudad de mexico'], mumbai: ['bombay'],
};

export function cityWords(text: string) {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
export function spokenFlight(text: string, cities: readonly { id: string; name: string }[]) {
  const match = cityWords(text).match(/^(?:please )?(?:zoom (?:in ?to|in on)|fly to) (.+)$/);
  if (!match) return null;
  const requested = match[1].replace(/^the /, '').replace(/ please$/, '');
  if (requested === 'manhattan') return 'new-york';
  const borough = boroughStops.find(key => [key, districtNames[key], destinationLabel(key)]
    .some(name => cityWords(name).replace(/^the /, '') === requested));
  return borough ?? spokenGlobeCity(match[1], cities);
}
export function spokenGlobeCity(text: string, cities: readonly { id: string; name: string }[]) {
  const phrase = cityWords(text).replace(/^please /, '').replace(/ please$/, '')
    .replace(/^(?:(?:(?:i would like|i want) to|(?:can|could) you) )?(?:open|show(?: me)?|explore|choose|go to|take me to|visit) /, '')
    .replace(/^the /, '').replace(/^(?:market in|(?:city guide|guide|market research) (?:for|on|in)) /, '')
    .replace(/ (?:city guide|guide|market research)$/, '');
  const matches = cities.filter(city => [city.name, city.id, ...(cityAliases[city.id] ?? [])]
    .some(name => cityWords(name) === phrase));
  return matches.length === 1 ? matches[0].id : null;
}
