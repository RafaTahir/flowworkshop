import { useEffect, useState } from 'react';
import { loadPairs, savedPairsKey, updatePairs, type Pair } from './pairSelection.ts';

const changed = 'flow:updated-pairs';

function read() {
  try {
    return { items: loadPairs(window.localStorage), issue: '' };
  } catch {
    return { items: [] as Pair[], issue: 'Saved pairs are unavailable in this browser.' };
  }
}

export function useSavedPairs() {
  const [state, setState] = useState(read);
  useEffect(() => {
    const refresh = () => setState(read());
    const sync = (event: StorageEvent) => {
      if (!event.key || event.key === savedPairsKey) refresh();
    };
    window.addEventListener('pageshow', refresh);
    window.addEventListener(changed, refresh);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener(changed, refresh);
      window.removeEventListener('storage', sync);
    };
  }, []);
  function setSaved(pair: Pair, save: boolean) {
    try {
      updatePairs(window.localStorage, pair, save);
      window.dispatchEvent(new Event(changed));
      return true;
    } catch {
      setState({ ...read(), issue: 'This browser couldn’t update saved pairs. Copy the comparison link to keep it.' });
      return false;
    }
  }
  return { ...state, setSaved };
}
