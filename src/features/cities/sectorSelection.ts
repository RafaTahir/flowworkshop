import { releasedCities, type ReleasedCityId } from '../../data/cityReleases.ts';
import { cityWords, spokenGlobeCity } from '../../lib/globeLandingState.ts';
import { cityBusinesses, type Business } from './businessCatalog.ts';

export const sectorCities = (sector?: Business) =>
  sector ? releasedCities.filter(city => cityBusinesses(city.id).includes(sector)) : releasedCities;

export function sectorCityChoice(raw: string, business: Business, saved: readonly string[]) {
  const available = sectorCities(business);
  const text = raw.trim().replace(/^(?:please )?(?:select|choose|show me|include|give me) /i, '')
    .replace(/[, ]+please[.!?]?$/i, '').trim();
  const key = cityWords(text);
  if (/^all(?: cities)?$/.test(key)) return { label: 'All cities', ids: available.map(city => city.id) };
  if (/^(?:my )?saved(?: cities)?$/.test(key)) {
    const ids = available.filter(city => saved.includes(city.id)).map(city => city.id);
    return ids.length ? { label: 'Saved cities', ids } : null;
  }
  const region = available.find(city => cityWords(city.region) === key)?.region;
  if (region) return { label: region, ids: available.filter(city => city.region === region).map(city => city.id) };

  // Review a complete selection. A city outside the sector invalidates the whole request.
  const ids: ReleasedCityId[] = [];
  const names: string[] = [];
  for (const part of text.split(/\s*,\s*(?:and\s+)?|\s+(?:and|plus)\s+|\s*&\s*/i)) {
    const id = spokenGlobeCity(part, available);
    const city = available.find(item => item.id === id);
    if (!city) return null;
    if (!ids.includes(city.id)) { ids.push(city.id); names.push(city.name); }
  }
  return { label: names.join(', '), ids };
}

export function sectorFileStem(business: Business, ids: readonly ReleasedCityId[]) {
  if (ids.length === 1) return 'flow-' + ids[0] + '-' + business;
  const available = sectorCities(business);
  const region = available.find(city => city.id === ids[0])?.region;
  const inRegion = available.filter(city => city.region === region);
  const scope = ids.length === available.length ? 'world'
    : region && inRegion.length === ids.length && inRegion.every(city => ids.includes(city.id))
      ? cityWords(region).replace(/ /g, '-') : ids.length < 4 ? ids.join('-') : ids.length + '-cities';
  return 'flow-' + business + '-' + scope;
}
