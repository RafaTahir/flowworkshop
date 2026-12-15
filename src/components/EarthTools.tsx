import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Minus, Plus, X } from 'lucide-react';
import { cityHubPath } from '../data/cityReleases';
import type { GlobeCity } from '../data/globeCities';

export function ZoomKey({ direction, ready, zoom }: { direction: number; ready: boolean; zoom: (amount: number) => void }) {
  const repeat = useRef<number>();
  const held = useRef(false);
  const label = direction > 0 ? 'Zoom in' : 'Zoom out';
  function release() {
    clearTimeout(repeat.current);
    repeat.current = undefined;
  }
  useEffect(() => {
    window.addEventListener('blur', release);
    return () => { window.removeEventListener('blur', release); release(); };
  }, []);
  return <button type="button" title={label} aria-label={label} disabled={!ready}
    onContextMenu={event => event.preventDefault()}
    onPointerDown={event => {
      if (event.button || !event.isPrimary) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      held.current = false;
      function step() {
        held.current = true;
        zoom(direction * .46);
        repeat.current = window.setTimeout(step, 85);
      }
      repeat.current = window.setTimeout(step, 260);
    }}
    onPointerUp={release} onLostPointerCapture={release} onPointerCancel={release}
    onClick={event => { if (!held.current || !event.detail) zoom(direction); }}>
    {direction > 0 ? <Plus/> : <Minus/>}
  </button>;
}
export function EarthCard({ city, dismiss }: { city: GlobeCity; dismiss: () => void }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  return <aside className="earth-card" aria-label={city.name + ' market guide'}>
    <div aria-live="polite"><strong>{city.name}</strong>
      <span>{city.country} · {new Intl.DateTimeFormat('en-US', {
        timeZone: city.timezone, hour: 'numeric', minute: '2-digit',
      }).format(now)} local</span></div>
    <a href={cityHubPath(city.id)} data-city={city.id}>Open market guide <ArrowUpRight size={16}/></a>
    <button type="button" aria-label="Close city panel" onClick={dismiss}><X size={16}/></button>
  </aside>;
}
