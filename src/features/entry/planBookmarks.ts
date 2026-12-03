export type SavedBrief = { cityId: string; industry: string };
export const publicBookmarkPrefix = 'flow-public-action-plan-v1:';

export function entryHref(cityId: string, industry = 'all') {
  const base = '#/entry/' + encodeURIComponent(cityId);
  return industry === 'all' ? base : base + '?industry=' + encodeURIComponent(industry);
}

export function readSavedBriefs(): SavedBrief[] {
  const saved: SavedBrief[] = [];
  const storage = window.localStorage;
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (!key?.startsWith(publicBookmarkPrefix)) continue;
    const value = storage.getItem(key);
    if (value === null) continue;
    try {
      const record = JSON.parse(value);
      if (record && typeof record.cityId === 'string' && typeof record.industry === 'string') saved.push(record);
    } catch {
      // A damaged bookmark should not hide the other saved plans.
      continue;
    }
  }
  return saved.sort((a, b) => a.cityId.localeCompare(b.cityId) || a.industry.localeCompare(b.industry));
}

export function saveSelection(selection: SavedBrief, saved: boolean) {
  const key = publicBookmarkPrefix + entryHref(selection.cityId, selection.industry);
  if (saved) window.localStorage.setItem(key, JSON.stringify(selection));
  else window.localStorage.removeItem(key);
}
