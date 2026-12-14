import { useCallback, useSyncExternalStore } from 'react';
import type { ReleasedCityId } from '../data/cityReleases.ts';
import { CITY_SHORTLIST_KEY } from '../lib/citySessions.ts';
import { readGuideShortlist, saveGuideCities, setGuideCity, type GuideShortlist } from '../lib/guideShortlist.ts';

function storage() {
  try { return window.localStorage; } catch { return undefined; }
}

const listeners = new Set<() => void>();
const initial: GuideShortlist = { ids: [], issue: '' };
let snapshot: GuideShortlist | undefined;
const current = () => snapshot ??= readGuideShortlist(storage());
function publish(next: GuideShortlist) {
  snapshot = next;
  listeners.forEach(listener => listener());
}
const refresh = () => publish(readGuideShortlist(storage()));
function onStorage(event: StorageEvent) {
  if (event.key === CITY_SHORTLIST_KEY || event.key === null) refresh();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', refresh);
    refresh();
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', refresh);
      snapshot = undefined;
    }
  };
}

function update(action: () => GuideShortlist) {
  const apply = () => publish(action());
  const failed = () => publish({ ...readGuideShortlist(storage()), issue: 'Could not update the shortlist. Please try again.' });
  try {
    if (navigator.locks) void navigator.locks.request(CITY_SHORTLIST_KEY, apply).catch(failed);
    else apply();
  } catch { failed(); }
}

function saveMany(ids: readonly ReleasedCityId[]): void {
  const selected = [...ids];
  update(() => saveGuideCities(storage(), selected));
}

export function useGuideShortlist() {
  const { ids, issue } = useSyncExternalStore(subscribe, current, () => initial);
  const toggle = useCallback((id: ReleasedCityId, before?: ReleasedCityId) => {
    const saved = !ids.includes(id);
    update(() => setGuideCity(storage(), id, saved, before));
  }, [ids]);
  return { ids, issue, toggle, saveMany };
}
