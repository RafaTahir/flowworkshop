import { createElement as el, useEffect, useRef, useState, type ComponentType } from 'react';
import { Activity } from 'lucide-react';
import type { Pair } from './pairSelection.ts';

type LauncherProps = { pair: Pair; choosePair: (first: number, second: number) => void };
type Panel = ComponentType<LauncherProps & { close: () => void }>;

export function FieldLauncher({ pair, choosePair }: LauncherProps) {
  const [Panel, setPanel] = useState<Panel>();
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  async function open() {
    setWorking(true);
    setFailed(false);
    try {
      const component = await import('./FieldPanel.tsx');
      setPanel(() => component.default);
    } catch { setFailed(true); }
    finally { setWorking(false); }
  }

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('field') === '1') void open();
  }, []);

  function close() {
    setPanel(undefined);
    const url = new URL(window.location.href);
    if (url.searchParams.has('field')) {
      url.searchParams.delete('field');
      window.history.replaceState(window.history.state, '', url);
    }
    trigger.current?.focus({ preventScroll: true });
  }

  return el('div', { style: { display: 'contents' } },
    el('button', { type: 'button', ref: trigger, className: 'nm-field-open', onClick: open,
      disabled: working, 'aria-haspopup': 'dialog' },
      el(Activity, { size: 17, 'aria-hidden': true }), working ? 'Opening…' : failed ? 'Retry field test' : 'Field test'),
    Panel && el(Panel, { pair, choosePair, close }));
}
