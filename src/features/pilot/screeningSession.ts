import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { freshTally, parseScreeningTally, tallyTotal, type ScreeningTally } from './screeningTally.ts';

export type TallySession = { tally: ScreeningTally; storage: 'tab' | 'memory' | 'invalid' };
const originalKey = 'flow-nyc-screening-tally-v1';
const pending = new Map<string, ScreeningTally>();

function tallyKey(borough?: AtlasBoroughId) {
  // Existing tallies have no recorded collection location.
  return borough ? originalKey + ':' + borough : originalKey;
}

export function openTally(borough?: AtlasBoroughId): TallySession {
  const key = tallyKey(borough);
  const unsaved = pending.get(key);
  if (unsaved) return { tally: unsaved, storage: 'memory' };
  let raw: string | null;
  try { raw = window.sessionStorage.getItem(key); }
  catch { return { tally: freshTally(), storage: 'memory' }; }
  try { return { tally: parseScreeningTally(raw), storage: 'tab' }; }
  catch { return { tally: freshTally(), storage: 'invalid' }; }
}

export function hasPendingTally(borough?: AtlasBoroughId) {
  return pending.has(tallyKey(borough));
}

export function saveTally(tally: ScreeningTally, borough?: AtlasBoroughId): TallySession {
  const key = tallyKey(borough);
  try {
    if (tallyTotal(tally) === 0) {
      try { window.sessionStorage.removeItem(key); }
      catch { window.sessionStorage.setItem(key, JSON.stringify(tally)); }
    } else window.sessionStorage.setItem(key, JSON.stringify(tally));
    pending.delete(key);
    return { tally, storage: 'tab' };
  } catch {
    pending.set(key, tally);
    return { tally, storage: 'memory' };
  }
}
