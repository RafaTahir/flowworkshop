import { useRef, useState } from 'react';
import { resolveSpokenChoice } from '../entry/selection';
import { boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute';
import SpeakAnswer from '../voice/SpeakAnswer';
import { paidPilotRoute } from './paidPilotGuide';
import { screeningPilotPath } from './screeningPilotRoute';
import './pilotLocationPicker.css';

const locations = [
  { id: 'unspecified', label: 'Borough unspecified', borough: undefined },
  ...boroughGeography.map(row => ({ id: row.id, label: row.name, borough: row.id })),
];

export function PilotLocationPicker({ borough, kind }: { borough?: AtlasBoroughId; kind: 'screening' | 'paid' }) {
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState('');
  const links = useRef<HTMLElement>(null);
  function chooseSpokenLocation(text: string) {
    const answer = text.trim().replace(/[.?!]+$/, '');
    const match = resolveSpokenChoice(/^(?:citywide|no borough|unspecified)$/i.test(answer) ? 'Borough unspecified' : answer, locations);
    const id = match.certain && match.choices[0]?.id;
    if (!id) { setHint('Choose one borough, or say “borough unspecified”.'); return; }
    setHint('');
    const link = links.current?.querySelector<HTMLAnchorElement>('[data-location="' + id + '"]');
    link?.focus();
    link?.click();
  }
  return <details className="fe-disclosure fs-location-picker" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Change collection location</summary>
    <p>{kind === 'paid'
      ? 'Each location keeps its own comparison in this tab. Open Borough unspecified for earlier records or a pilot run across locations.'
      : 'Choose where you’re running the interviews. Each location has its own tally in this tab. Earlier tallies without a recorded borough are under Borough unspecified.'}</p>
    <nav ref={links} aria-label="Collection locations" className="fe-actions">{locations.map(location =>
      <a key={location.id} data-location={location.id} className="fe-button"
        href={kind === 'paid' ? paidPilotRoute(location.borough).path : screeningPilotPath(location.borough)}
        aria-current={location.id === (borough ?? 'unspecified') ? 'page' : undefined}>{location.label}</a>)}</nav>
    {open && <SpeakAnswer localOnly label="Speak a collection location" maxLength={80} onAnswer={chooseSpokenLocation}/>}
    {hint && <p role="status">{hint}</p>}
  </details>;
}
