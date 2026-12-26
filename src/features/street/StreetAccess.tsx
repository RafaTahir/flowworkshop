import { useRef, useState, type ComponentType } from 'react';
import { createPortal } from 'react-dom';
import { Footprints } from 'lucide-react';

type Props = { dismiss: () => void };

export function StreetAccess({ onOpen, onClose }: { onOpen?: () => void; onClose?: () => void }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [Street, setStreet] = useState<ComponentType<Props>>();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  async function enter() {
    if (loading) return;
    setLoading(true);
    try {
      const module = await import('./Passage');
      if (!trigger.current) return;
      onOpen?.();
      setStreet(() => module.default);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally { setLoading(false); }
  }

  function dismiss() {
    setStreet(undefined);
    onClose?.();
    trigger.current?.focus({ preventScroll: true });
  }

  return <>
    <button ref={trigger} className="street-access" type="button" aria-label="Walk Artillery Passage"
      aria-haspopup="dialog" aria-busy={loading} onClick={enter}>
      <Footprints size={17} aria-hidden="true"/>
      {loading ? 'Opening…' : failed ? 'Retry street view' : 'Walk Artillery Passage'}
    </button>
    {Street && createPortal(<Street dismiss={dismiss}/>, document.body)}
  </>;
}
