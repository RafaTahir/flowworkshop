import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { createMarketShortlistSession, MARKET_SHORTLIST_KEY } from '../lib/marketShortlistSession';

export function useMarketShortlist() {
  const [session] = useState(createMarketShortlistSession);
  const [state, setState] = useState(session.snapshot);
  // Run functional updates outside React's state updater: StrictMode can replay
  // updater functions, but must never replay a storage write or selection action.
  const setSelectedCountries: Dispatch<SetStateAction<string[]>> = useCallback(update => {
    setState(session.select(update));
  }, [session]);
  useEffect(() => {
    const check = () => setState(session.check());
    const changed = (event: StorageEvent) => {
      if (event.key === MARKET_SHORTLIST_KEY || event.key === null) check();
    };
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (session.snapshot().hasDraft) { event.preventDefault(); event.returnValue = ''; }
    };
    window.addEventListener('storage', changed);
    window.addEventListener('focus', check);
    window.addEventListener('beforeunload', beforeUnload);
    check(); // Covers a saved change between the initial read and subscription.
    return () => {
      window.removeEventListener('storage', changed);
      window.removeEventListener('focus', check);
      window.removeEventListener('beforeunload', beforeUnload);
    };
  }, [session]);
  return {
    ...state,
    selectedCountries: state.countries,
    shortlistSaved: state.saved,
    setSelectedCountries,
    retry: () => setState(session.retry()),
    loadLatest: () => setState(session.loadLatest()),
    replaceUnreadable: () => setState(session.replaceUnreadable()),
    draftText: session.draftText,
  };
}
