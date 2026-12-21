import { createElement as el, useState, type ComponentType } from 'react';
import { BarChart3, ChevronDown } from 'lucide-react';
import type { Pair } from './pairSelection.ts';

type Props = { pair: Pair };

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

  // The four original markets already have dedicated activity panels in the field recorder.
  if (['auckland', 'berlin', 'new-york', 'san-francisco'].includes(pair.city)) return null;
  return el('div', { className: 'mu' },
    el('button', { className: 'mu-toggle', type: 'button', 'aria-expanded': expanded, onClick: toggle },
      el(BarChart3, { size: 19, 'aria-hidden': true }),
      'Neighbourhood updates',
      el(ChevronDown, { size: 18, 'aria-hidden': true })),
    expanded && (Panel ? el(Panel, { pair, key: pair.city }) : el('p', { role: 'status' }, failed ? 'Could not load updates. Close and reopen to retry.' : 'Opening…')));
}
