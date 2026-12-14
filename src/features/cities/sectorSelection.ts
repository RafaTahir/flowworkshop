import { releasedCities, type ReleasedCityId } from '../../data/cityReleases.ts';
import { cityWords, spokenGlobeCity } from '../../lib/globeLandingState.ts';
import { cityBusinesses, type Business } from './businessCatalog.ts';

export const sectorCities = (sector?: Business) =>
  sector ? releasedCities.filter(city => cityBusinesses(city.id).includes(sector)) : releasedCities;

export function savedSectorCities(business: Business, saved: readonly string[]) {
  const ids: ReleasedCityId[] = [];
  const missing: string[] = [];
  for (const id of new Set(saved)) {
    const city = releasedCities.find(item => item.id === id);
    if (!city) continue;
    if (cityBusinesses(city.id).includes(business)) ids.push(city.id);
    else missing.push(city.name);
  }
  const total = ids.length + missing.length;
  const label = missing.length ? 'Saved cities (' + ids.length + ' of ' + total + ')' : 'Saved cities';
  return { ids, missing, label };
}

export function sectorCityChoice(raw: string, business: Business, saved: readonly string[]) {
  const available = sectorCities(business);
  const text = raw.trim().replace(/^(?:please )?(?:select|choose|show me|include|give me) /i, '')
    .replace(/[, ]+please[.!?]?$/i, '').trim();
  const key = cityWords(text);
  if (/^all(?: cities)?$/.test(key)) return { label: 'All cities', ids: available.map(city => city.id) };
  if (/^(?:my )?saved\b/.test(key)) {
    const { ids, label } = savedSectorCities(business, saved);
    if (!/^(?:my )?saved(?: cities)?$/.test(key) && key !== cityWords(label)) return null;
    return ids.length ? { label, ids } : null;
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
  const labels = ids.join('-');
  // Keep long filenames portable. Each city occupies one position in the public catalog.
  const custom = labels.length <= 84 ? labels : ids.length + '-cities-' + ids.map(id =>
    (releasedCities.findIndex(city => city.id === id) + 1).toString(36)).join('');
  const scope = ids.length === available.length ? 'world'
    : region && inRegion.length === ids.length && inRegion.every(city => ids.includes(city.id))
      ? cityWords(region).replace(/ /g, '-') : custom;
  return 'flow-' + business + '-' + scope;
}
