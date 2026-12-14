import { releasedCities, type ReleasedCityId } from '../../data/cityReleases.ts';
import { spokenGlobeCity } from '../../lib/globeLandingState.ts';

/** Only apply a reviewed answer when every named city is on the list. */
export function spokenShortlist(answer: string, saved: readonly ReleasedCityId[]) {
  const text = answer.trim().replace(/[.!?]+$/, '').trim();
  if (/^all(?: (?:saved )?cities)?$/i.test(text)) return [...saved];
  const cities = releasedCities.filter(city => saved.includes(city.id));
  const parts = text.replace(/^(?:only|include|just) /i, '').split(/\s*(?:,\s*(?:and\s+)?|[&+]|\band\b)\s*/i);
  const ids = parts.map(name => spokenGlobeCity(name, cities));
  if (!ids.length || ids.includes(null)) return null;
  return saved.filter(id => ids.includes(id));
}

export function shortlistFilename(ids: readonly ReleasedCityId[], type: 'pdf' | 'xlsx' | 'zip') {
  const key = ids.length <= 3 ? ids.join('-') : ids.length + '-cities';
  return 'flow-shortlist-' + key + '.' + type;
}
