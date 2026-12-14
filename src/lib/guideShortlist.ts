import { isReleasedCity, type ReleasedCityId } from '../data/cityReleases.ts';
import { CITY_SHORTLIST_KEY, encodeShortlistEntries, readShortlistEntries, type LocalStorageAccess } from './citySessions.ts';

export type GuideShortlist = { ids: ReleasedCityId[]; issue: string };
const unavailable = 'Browser storage is unavailable. The shortlist could not be accessed.';
const unreadable = 'This shortlist can’t be read. The original was left untouched.';
const failed = 'Could not save the shortlist. Check browser storage and try again.';
const changed = 'The shortlist changed elsewhere. Review the latest list and try again.';

function record(storage: LocalStorageAccess | undefined) {
  let raw: string | null;
  try {
    if (!storage) return { issue: unavailable };
    raw = storage.getItem(CITY_SHORTLIST_KEY);
  } catch { return { issue: unavailable }; }
  try { return { raw, entries: readShortlistEntries(raw) }; }
  catch { return { issue: unreadable }; }
}

function view(data: ReturnType<typeof record>): GuideShortlist {
  return { ids: [...new Set(data.entries?.filter(isReleasedCity))], issue: data.issue ?? '' };
}

export function readGuideShortlist(storage: LocalStorageAccess | undefined) {
  return view(record(storage));
}

export function setGuideCity(storage: LocalStorageAccess | undefined, id: ReleasedCityId, saved: boolean, before?: ReleasedCityId): GuideShortlist {
  return updateCities(storage, [id], saved, before);
}

export function saveGuideCities(storage: LocalStorageAccess | undefined, ids: readonly ReleasedCityId[]): GuideShortlist {
  return updateCities(storage, ids, true);
}

// Validate the full selection before changing the latest list. Each action makes at most one write.
function updateCities(storage: LocalStorageAccess | undefined, ids: readonly ReleasedCityId[], saved: boolean, before?: ReleasedCityId): GuideShortlist {
  const current = record(storage);
  const original = current.entries;
  if (!storage || !original) return view(current);
  const pending = new Set<string>();
  for (const id of ids) {
    if (!isReleasedCity(id)) return { ...view(current), issue: 'Choose an available city.' };
    if (original.includes(id) !== saved) pending.add(id);
  }
  if (!pending.size) return view(current);
  const entries = saved ? [...original] : original.filter(entry => !pending.has(entry));
  if (saved) {
    const index = before ? entries.indexOf(before) : -1;
    entries.splice(index < 0 ? entries.length : index, 0, ...pending);
  }
  let next: string;
  try { next = encodeShortlistEntries(entries); }
  catch { return { ...view(current), issue: 'The shortlist is full. Remove a city before saving another.' }; }
  let issue = changed;
  try {
    if (storage.getItem(CITY_SHORTLIST_KEY) === current.raw) {
      storage.setItem(CITY_SHORTLIST_KEY, next);
      const result = record(storage);
      if (result.raw === next) return view(result);
      issue = result.raw === current.raw ? failed : changed;
    }
  } catch { issue = failed; }
  const latest = readGuideShortlist(storage);
  return { ...latest, issue: latest.issue || issue };
}
