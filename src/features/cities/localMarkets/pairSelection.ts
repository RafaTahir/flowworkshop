import { cityHubPath, isReleasedCity, type ReleasedCityId } from '../../../data/cityReleases.ts';
import { markets } from './data.ts';

export type Pair = { city: ReleasedCityId; first: number; second: number };

function labelKey(label: string) {
  return label.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Use names so adding a new location or changing row order cannot retarget a link.
export function pairToken({ city, first, second }: Pair) {
  const places = markets[city].places;
  return [first, second].map(i => labelKey(places[i][0])).join('--');
}

export function pairPath(pair: Pair) {
  return cityHubPath(pair.city) + '?areas=' + pairToken(pair) + '#market-map';
}

export function parsePair(city: ReleasedCityId, token: string | null): Pair | null {
  if (!token || token.length > 160) return null;
  const names = token.split('--');
  if (names.length !== 2 || names[0] === names[1]) return null;
  const [first, second] = names.map(name => markets[city].places.findIndex(p => labelKey(p[0]) === name));
  return first < 0 || second < 0 ? null : { city, first, second };
}

export function pairFromSearch(city: ReleasedCityId, search: string) {
  const tokens = new URLSearchParams(search).getAll('areas');
  return tokens.length === 1 ? parsePair(city, tokens[0]) : null;
}

export function samePair(a: Pair, b: Pair) {
  return a.city === b.city && ((a.first === b.first && a.second === b.second) ||
    (a.first === b.second && a.second === b.first));
}

export const savedPairsKey = 'flow:neighbourhoods:v1';
export type PairStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function loadPairs(storage: PairStorage): Pair[] {
  const raw = storage.getItem(savedPairsKey);
  if (raw === null) return [];
  const values: unknown = JSON.parse(raw);
  if (!Array.isArray(values)) throw new Error('Unreadable saved locations');
  const pairs: Pair[] = [];
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const [city, token, extra] = value.split('/');
    if (extra !== undefined || !isReleasedCity(city)) continue;
    const item = parsePair(city, token);
    if (item && !pairs.some(existing => samePair(existing, item))) pairs.push(item);
  }
  return pairs;
}

export function updatePairs(storage: PairStorage, pair: Pair, save: boolean) {
  const next = loadPairs(storage).filter(item => !samePair(item, pair));
  if (save) next.unshift(pair);
  storage.setItem(savedPairsKey, JSON.stringify(next.map(item => item.city + '/' + pairToken(item))));
  return next;
}
