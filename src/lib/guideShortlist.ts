import { isReleasedCity, type ReleasedCityId } from '../data/cityReleases.ts';
import { CITY_SHORTLIST_KEY, type LocalStorageAccess } from './citySessions.ts';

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
  try {
    const entries: unknown = raw === null ? [] : JSON.parse(raw);
    if (Array.isArray(entries) && entries.every(id => typeof id === 'string')) {
      return { raw, entries: entries as string[] };
    }
  } catch { /* An unreadable original must never become an empty replacement. */ }
  return { issue: unreadable };
}

function view(data: ReturnType<typeof record>): GuideShortlist {
  return { ids: [...new Set(data.entries?.filter(isReleasedCity))], issue: data.issue ?? '' };
}

export function readGuideShortlist(storage: LocalStorageAccess | undefined) {
  return view(record(storage));
}

// Apply an explicit save/remove intent to the latest list, retaining other tabs' additions and unknown IDs.
export function setGuideCity(storage: LocalStorageAccess | undefined, id: ReleasedCityId, saved: boolean, before?: ReleasedCityId): GuideShortlist {
  const current = record(storage);
  if (!storage || !current.entries) return view(current);
  if (!isReleasedCity(id)) return { ...view(current), issue: 'Choose an available city.' };
  if (current.entries.includes(id) === saved) return view(current);
  const entries = current.entries.filter(entry => entry !== id);
  if (saved) {
    const index = before ? entries.indexOf(before) : -1;
    entries.splice(index < 0 ? entries.length : index, 0, id);
  }
  const next = JSON.stringify(entries);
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
