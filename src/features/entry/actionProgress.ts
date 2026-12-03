import { useSyncExternalStore } from 'react';
import { comparePlanSelections, entryHref, publicBookmarkPrefix, readPlanBorough, readSavedBriefs, saveSelection, type SavedBrief } from './planBookmarks';
import { actionStepIds, type ActionStepId } from './planMetadata';

export { actionStepIds, type ActionStepId } from './planMetadata';
type Field = ActionStepId | 'bookmark';
type Change = SavedBrief & { field: Field; checked: boolean };
export type TrackedPlan = SavedBrief & { bookmarked: boolean; completed: ActionStepId[] };
type Snapshot = { plans: TrackedPlan[]; readable: boolean; pending: number };
const progressPrefix = 'flow-public-action-step-v1:';

const fieldKey = ({ cityId, industry, field, borough }: Change) =>
  JSON.stringify(borough ? [cityId, industry, field, borough] : [cityId, industry, field]);

function readChanges() {
  const stored = new Map<string, Change>();
  const storage = window.localStorage;
  for (const selection of readSavedBriefs()) {
    const bookmark: Change = { ...selection, field: 'bookmark', checked: true };
    stored.set(fieldKey(bookmark), bookmark);
  }
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (!key?.startsWith(progressPrefix) || storage.getItem(key) !== '1') continue;
    try {
      const parsed: unknown = JSON.parse(key.slice(progressPrefix.length));
      if (!Array.isArray(parsed) || (parsed.length !== 3 && parsed.length !== 4)) continue;
      const [cityId, industry, field, candidate] = parsed;
      if (typeof cityId !== 'string' || typeof industry !== 'string' || !actionStepIds.includes(field)) continue;
      const borough = readPlanBorough(cityId, industry, candidate);
      if (parsed.length === 4 && !borough) continue;
      const change = { cityId, industry, ...(borough && { borough }), field, checked: true };
      stored.set(fieldKey(change), change);
    } catch { /* Ignore a malformed entry. */ }
  }
  return stored;
}

function persist(change: Change) {
  const { field, checked, ...selection } = change;
  if (field === 'bookmark') return saveSelection(selection, checked);
  const key = progressPrefix + fieldKey(change);
  // Each task has its own key, so edits in different tabs cannot erase other tasks.
  if (checked) window.localStorage.setItem(key, '1');
  else window.localStorage.removeItem(key);
}

export function createPlanTracker() {
  let stored = new Map<string, Change>();
  const pending = new Map<string, Change>();
  const listeners = new Set<() => void>();
  let snapshot: Snapshot | undefined;

  function refresh() {
    let readable = true;
    try { stored = readChanges(); }
    catch { readable = false; }
    const fields = new Map([...stored, ...pending]);
    const rows = new Map<string, TrackedPlan>();
    for (const change of fields.values()) {
      if (!change.checked) continue;
      const { cityId, industry, borough } = change;
      const key = entryHref(cityId, industry, borough);
      const row = rows.get(key) ?? { cityId, industry, ...(borough && { borough }), bookmarked: false, completed: [] };
      if (change.field === 'bookmark') row.bookmarked = true;
      else row.completed.push(change.field);
      rows.set(key, row);
    }
    const plans = Array.from(rows.values()).sort(comparePlanSelections);
    for (const plan of plans) plan.completed.sort((a, b) => actionStepIds.indexOf(a) - actionStepIds.indexOf(b));
    const next = { plans, readable, pending: pending.size };
    if (JSON.stringify(snapshot) === JSON.stringify(next)) return;
    snapshot = next;
    listeners.forEach(listener => listener());
  }

  function tryWrite(change: Change) {
    const key = fieldKey(change);
    try {
      persist(change);
      pending.delete(key);
      if (change.checked) stored.set(key, change);
      else stored.delete(key);
    } catch {
      // Keep unsaved changes in this tab for navigation, retries and the download.
      pending.set(key, change);
    }
  }

  function onStorage(event: StorageEvent) {
    if (event.key == null || event.key.startsWith(progressPrefix) || event.key.startsWith(publicBookmarkPrefix)) refresh();
  }

  return {
    getSnapshot() {
      if (!snapshot) refresh();
      return snapshot!;
    },
    subscribe(listener: () => void) {
      if (!listeners.size) {
        window.addEventListener('storage', onStorage);
        window.addEventListener('pageshow', refresh);
      }
      listeners.add(listener);
      refresh();
      return () => {
        listeners.delete(listener);
        if (!listeners.size) {
          window.removeEventListener('storage', onStorage);
          window.removeEventListener('pageshow', refresh);
        }
      };
    },
    set(selection: SavedBrief, field: Field, checked: boolean) {
      if (selection.borough !== undefined && !readPlanBorough(selection.cityId, selection.industry, selection.borough)) return;
      tryWrite({ ...selection, field, checked });
      refresh();
    },
    retry() {
      for (const change of pending.values()) tryWrite(change);
      refresh();
    },
  };
}

export const planTracker = createPlanTracker();
export const usePlanTracking = () => useSyncExternalStore(planTracker.subscribe, planTracker.getSnapshot);
