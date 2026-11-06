import { MARKETS } from '../data/marketCatalog.ts';
import { createLocalSession, type LocalStorageAccess } from './citySessions.ts';
import type { DecisionSaveResult } from './decisionSession.ts';

export const MARKET_SHORTLIST_KEY = 'flow-market-shortlist-v1';
export interface MarketShortlist { version: 1; countries: string[] }
export interface MarketShortlistState {
  countries: string[];
  status: DecisionSaveResult;
  saved: boolean;
  hasDraft: boolean;
  original: string | null;
}
type SelectionUpdate = string[] | ((previous: string[]) => string[]);
const supported = new Set(MARKETS.map(market => market.id));
const empty = (): MarketShortlist => ({ version: 1, countries: ['singapore', 'thailand'] });

/** Reject unsupported records as a whole: filtering them would lose data on a later edit. */
function parseShortlist(value: unknown): MarketShortlist {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || Object.keys(value).some(key => key !== 'version' && key !== 'countries')
    || !('version' in value) || value.version !== 1 || !('countries' in value)
    || !Array.isArray(value.countries) || value.countries.length > 10000
    || value.countries.some(id => typeof id !== 'string' || !supported.has(id))) {
    throw new Error('The saved SEA shortlist is unreadable or unsupported.');
  }
  return { version: 1, countries: [...new Set(value.countries as string[])] };
}

export function availableMarketStorage(): LocalStorageAccess | undefined {
  try { return typeof window === 'undefined' ? undefined : window.localStorage; }
  catch { return undefined; }
}

/**
 * A single App-owned session. Reads, rendering, and event checks never write.
 * Only selection handlers and explicit recovery actions may persist a record.
 * The shared session compares the raw baseline immediately before each write;
 * localStorage has no atomic compare-and-swap across simultaneous tab writes.
 */
export function createMarketShortlistSession(getStorage = availableMarketStorage) {
  const session = createLocalSession(MARKET_SHORTLIST_KEY, empty, parseShortlist);
  let observedRaw: string | null = null;
  const storage = (): LocalStorageAccess | undefined => {
    try {
      const target = getStorage();
      if (!target) return undefined;
      return {
        getItem(key) { const raw = target.getItem(key); observedRaw = raw; return raw; },
        setItem(key, raw) { target.setItem(key, raw); observedRaw = raw; },
      };
    } catch { return undefined; }
  };
  let current = session.read(storage());
  let status = session.status();
  let persisted = status === 'saved' && observedRaw !== null;
  let hasDraft = false;
  const snapshot = (): MarketShortlistState => ({
    countries: [...current.countries], status, hasDraft,
    saved: persisted && status === 'saved' && !hasDraft,
    original: session.original(),
  });
  const check = () => {
    const result = session.preflight(storage());
    // A successful read/preflight is not evidence that a failed draft was saved.
    status = result === 'saved' && hasDraft ? 'unavailable' : result;
    return snapshot();
  };
  const save = (replace = false) => {
    status = replace ? session.replaceUnreadable(current, storage()) : session.save(current, storage());
    if (status === 'saved') { persisted = true; hasDraft = false; }
    return snapshot();
  };
  return {
    snapshot,
    check,
    select(update: SelectionUpdate) {
      const next = parseShortlist({ version: 1, countries: typeof update === 'function' ? update([...current.countries]) : update });
      if (next.countries.length === current.countries.length && next.countries.every((id, index) => id === current.countries[index])) return snapshot();
      current = next;
      hasDraft = true;
      return save();
    },
    retry() { return hasDraft ? save() : check(); },
    loadLatest() {
      try {
        current = session.reload(storage());
        persisted = observedRaw !== null;
        hasDraft = false;
      } catch { /* A failed reload must not discard this tab's draft. */ }
      status = session.status();
      return snapshot();
    },
    // The UI must confirm this destructive recovery action before calling it.
    replaceUnreadable() {
      if (status !== 'unreadable') return check();
      hasDraft = true;
      return save(true);
    },
    draftText: () => JSON.stringify(current, null, 2),
  };
}
