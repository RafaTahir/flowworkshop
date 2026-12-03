import { boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute';

export type SavedBrief = { cityId: string; industry: string; borough?: AtlasBoroughId };
export const publicBookmarkPrefix = 'flow-public-action-plan-v1:';

export function readPlanBorough(cityId: string, industry: string, candidate: unknown) {
  if (cityId !== 'new-york' || industry !== '52') return undefined;
  return boroughGeography.find(row => row.id === candidate)?.id;
}

export function boroughPlanTitle(borough: AtlasBoroughId) {
  return boroughGeography.find(row => row.id === borough)!.name + ' halal investing launch plan';
}

export function entryHref(cityId: string, industry = 'all', borough?: AtlasBoroughId) {
  const base = '#/entry/' + encodeURIComponent(cityId);
  if (industry === 'all') return base;
  const scope = readPlanBorough(cityId, industry, borough);
  return base + '?industry=' + encodeURIComponent(industry) + (scope ? '&borough=' + scope : '');
}

export function comparePlanSelections(a: SavedBrief, b: SavedBrief) {
  return a.cityId.localeCompare(b.cityId) || a.industry.localeCompare(b.industry) || (a.borough ?? '').localeCompare(b.borough ?? '');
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
      if (!record || typeof record.cityId !== 'string' || typeof record.industry !== 'string') continue;
      const { cityId, industry } = record;
      const borough = readPlanBorough(cityId, industry, record.borough);
      if (record.borough !== undefined && !borough) continue;
      if (key !== publicBookmarkPrefix + entryHref(cityId, industry, borough)) continue;
      saved.push(borough ? { cityId, industry, borough } : { cityId, industry });
    } catch {
      // A damaged bookmark should not hide the other saved plans.
      continue;
    }
  }
  return saved.sort(comparePlanSelections);
}

export function saveSelection(selection: SavedBrief, saved: boolean) {
  if (selection.borough !== undefined && !readPlanBorough(selection.cityId, selection.industry, selection.borough)) return;
  const key = publicBookmarkPrefix + entryHref(selection.cityId, selection.industry, selection.borough);
  if (saved) window.localStorage.setItem(key, JSON.stringify(selection));
  else window.localStorage.removeItem(key);
}
