import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import {
  blankPaidPilotResults, hasPaidPilotObservations, paidPilotStorageKey,
  parsePaidPilotResults, serializePaidPilotResults, type PaidPilotResults,
} from './paidPilotResults.ts';

type Session = {
  key: string;
  results: PaidPilotResults;
  storage: 'tab' | 'memory' | 'protected';
  original?: string | null;
  replacementAuthorized?: boolean;
};

// Keep edits for the selected collection location when the browser refuses storage.
const pending = new Map<string, Session>();

export function openPaidPilotSession(borough?: AtlasBoroughId): Session {
  const key = borough ? paidPilotStorageKey + ':' + borough : paidPilotStorageKey;
  const unsaved = pending.get(key);
  if (unsaved) return unsaved;
  let original: string | null;
  try { original = window.sessionStorage.getItem(key); }
  catch { return { key, results: blankPaidPilotResults(), storage: 'memory' }; }
  try { return { key, results: parsePaidPilotResults(original), storage: 'tab', original }; }
  catch { return { key, results: blankPaidPilotResults(), storage: 'protected', original }; }
}

export function savePaidPilotSession(session: Session, results: PaidPilotResults, reset = false): Session {
  const { key } = session;
  const replacementAuthorized = reset || session.replacementAuthorized;
  try {
    const store = window.sessionStorage;
    // Preserve a damaged or independently changed record until the facilitator resets this location.
    if (!replacementAuthorized && (session.storage === 'protected' || store.getItem(key) !== (session.original ?? null))) {
      const protectedSession = { ...session, results, storage: 'protected' as const };
      pending.set(key, protectedSession);
      return protectedSession;
    }
    const original = hasPaidPilotObservations(results) ? serializePaidPilotResults(results) : null;
    if (original === null) store.removeItem(key);
    else store.setItem(key, original);
    pending.delete(key);
    return { key, results, storage: 'tab', original };
  } catch {
    const next: Session = { ...session, results, storage: session.storage === 'protected' && !reset ? 'protected' : 'memory', replacementAuthorized };
    pending.set(key, next);
    return next;
  }
}
