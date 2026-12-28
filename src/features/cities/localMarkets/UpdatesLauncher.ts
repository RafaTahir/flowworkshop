/// <reference types="vite/client" />
import { createElement as el, Fragment, useState, type ComponentType } from 'react';
import { BarChart3, ChevronDown, Footprints } from 'lucide-react';
import type { Pair } from './pairSelection.ts';

type Props = { pair: Pair };

const streets = {
  sydney: { title: '125 walking survey sites · 2026', load: () => import('./SydneyStreets.tsx') },
  auckland: { title: 'City centre · Hourly counters', load: () => import('./AucklandStreets.tsx') },
  'new-york': { title: '114 survey sites · 2026', load: () => import('./NewYorkStreets.tsx') },
};

export function StreetLauncher({ city }: { city: keyof typeof streets }) {
  const [Panel, setPanel] = useState<ComponentType>();
  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState(false);
  function load() {
    setFailed(false);
    // Static guide generation bundles this module in Node. Leave the stylesheet
    // to Vite's browser build and request it only when the panel opens.
    const styles = import.meta.glob('./streetTraffic.css');
    const module = streets[city].load();
    void Promise.all([module, styles['./streetTraffic.css']()])
      .then(([module]) => setPanel(() => module.default)).catch(() => setFailed(true));
  }
  return el('div', { className: 'sx' },
    el('button', { type: 'button', className: 'sx-launch', 'aria-expanded': expanded, onClick: () => {
      if (!expanded && !Panel) load();
      setExpanded(!expanded);
    } }, el(Footprints, { size: 19, 'aria-hidden': true }),
    el('span', null, 'Compare street traffic', el('small', null, streets[city].title)),
    el(ChevronDown, { size: 18, 'aria-hidden': true })),
    expanded && (Panel ? el(Panel) : failed ?
      el('div', { className: 'sx-loading', role: 'alert' }, 'Street data could not load. ',
        el('button', { type: 'button', onClick: load }, 'Try again')) :
      el('div', { className: 'sx-loading', role: 'status' }, 'Opening street comparison…')));
}

export function UpdatesLauncher({ pair }: Props) {
  const [Panel, setPanel] = useState<ComponentType<Props>>();
  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState(false);
  function toggle() {
    setExpanded(!expanded);
    if (!expanded && !Panel) {
      setFailed(false);
      void import('./MarketUpdates.tsx').then(module => setPanel(() => module.default)).catch(() => setFailed(true));
    }
  }

  if (pair.city === 'auckland' || pair.city === 'new-york') {
    return el(StreetLauncher, { city: pair.city, key: pair.city });
  }
  if (['berlin', 'san-francisco'].includes(pair.city)) return null;
  const updates = el('div', { className: 'mu' },
    el('button', { className: 'mu-toggle', type: 'button', 'aria-expanded': expanded, onClick: toggle },
      el(BarChart3, { size: 19, 'aria-hidden': true }),
      'Neighbourhood updates',
      el(ChevronDown, { size: 18, 'aria-hidden': true })),
    expanded && (Panel ? el(Panel, { pair, key: pair.city }) : el('p', { role: 'status' }, failed ? 'Could not load updates. Close and reopen to retry.' : 'Opening…')));
  return el(Fragment, null, updates, pair.city === 'sydney' && el(StreetLauncher, { city: 'sydney', key: 'sydney' }));
}
