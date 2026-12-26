import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Camera, Check, ChevronDown, ChevronRight, Focus, Minus, Navigation, Orbit, Plus, ScanLine, X } from 'lucide-react';
import { cityHubPath, releasedCities } from '../data/cityReleases';
import { boroughStops, destinationLabel, districtNames, minRange, type Destination, type EarthView } from '../lib/earthView';
import { featuredBuilding } from '../lib/featuredBuilding';
import { cityViews, hasOrbit, passage, viewKind, viewLabel, viewName, viewSource, type Site } from '../features/street/splatSites';
import type { GlobeCity } from '../data/globeCities';

export function ZoomKey({ direction, ready, zoom, holdZoom }: {
  direction: number; ready: boolean; zoom: (amount: number) => void; holdZoom?: (direction: number) => void;
}) {
  const repeat = useRef<number>();
  const continuous = useRef<typeof holdZoom>();
  const label = direction > 0 ? 'Zoom in' : 'Zoom out';
  function release() {
    clearTimeout(repeat.current);
    repeat.current = undefined;
    continuous.current?.(0);
    continuous.current = undefined;
  }
  useEffect(() => {
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', release);
    return () => {
      window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', release);
      release();
    };
  }, []);
  return <button type="button" title={label} aria-label={label} disabled={!ready}
    onContextMenu={event => event.preventDefault()}
    onPointerDown={event => {
      if (event.button || !event.isPrimary) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      zoom(direction);
      function step() {
        if (holdZoom) {
          continuous.current = holdZoom;
          holdZoom(direction);
          return;
        }
        zoom(direction * .46);
        repeat.current = window.setTimeout(step, 85);
      }
      repeat.current = window.setTimeout(step, 160);
    }}
    onPointerUp={release} onLostPointerCapture={release} onPointerCancel={release}
    onClick={event => { if (!event.detail) zoom(direction); }}>
    {direction > 0 ? <Plus/> : <Minus/>}
  </button>;
}
export function EarthDestinations({ group, selected, fly, dismiss }: {
  group: 'cities' | 'boroughs'; selected?: Destination; fly: (id: Destination) => void; dismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [nyc, setNyc] = useState(group === 'boroughs');
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const choices = nyc ? boroughStops.map(id => ({
    id, title: districtNames[id], subtitle: id === 'new-york' ? 'Financial District' :
      id === 'midtown' ? 'Times Square' : destinationLabel(id),
  })) : releasedCities.map(city => ({
    id: city.id, title: city.name, subtitle: destinationLabel(city.id),
  })).sort((a, b) => a.title.localeCompare(b.title, 'en'));
  function choose(id: Destination) {
    dialog.current?.close();
    fly(id);
  }
  return <dialog ref={dialog} className="earth-picker" aria-labelledby="earth-picker-title"
    onCancel={dismiss} onClick={event => { if (event.target === event.currentTarget) dismiss(); }}>
    <div className="earth-picker-content">
      <header><h2 id="earth-picker-title">Where to?</h2>
        <button className="earth-close" type="button" onClick={dismiss} aria-label="Close destinations"><X size={19}/></button></header>
      <div className="earth-switch" role="group" aria-label="Destination area">
        {['All 24 cities', 'New York boroughs'].map((name, i) =>
          <button key={name} type="button" aria-pressed={nyc === !!i}
            onClick={() => { setNyc(!!i); list.current?.scrollTo(0, 0); }}>{name}</button>)}
      </div>
      <div className="earth-places" ref={list}>{choices.map(({ id, title, subtitle }) =>
        <button key={id} type="button" aria-label={'Fly to ' + title} aria-current={selected === id ? 'location' : undefined}
          onClick={() => choose(id)}>
          <span>{title}<small>{subtitle}</small></span>
          {selected === id ? <Check size={17}/> : <Navigation size={15}/>}
        </button>)}</div>
    </div>
  </dialog>;
}

export function LandmarkViews({ city, active, choose, dismiss }: {
  city: string; active?: Site; choose: (site: Site) => void; dismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    node.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
    return () => node.close();
  }, []);
  function close() {
    dialog.current?.close();
    dismiss();
  }
  const views = cityViews(city);
  return <dialog className="earth-picker earth-views" data-count={views.length} ref={dialog} aria-labelledby="view-title"
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="earth-picker-content">
      <header>
        <div><small>{views.length} landmark views</small>
          <h2 id="view-title">{releasedCities.find(c => c.id === city)?.name}</h2></div>
        <button type="button" className="earth-close" aria-label="Close landmark views" onClick={close}><X size={19}/></button>
      </header>
      <div className="view-choices">{views.map(site => {
        const Icon = site === passage ? ScanLine : hasOrbit(site) ? Orbit : Camera;
        const selected = active?.id === site.id;
        const name = viewName(site);
        return <div key={site.id} className="view-card">
          <button type="button" aria-label={'Explore ' + name}
            aria-current={selected ? 'location' : undefined} aria-describedby={'method-' + site.id + ' date-' + site.id}
            onClick={() => { close(); if (!selected) choose(site); }}>
            <span className="view-preview">
              <Icon size={24} aria-hidden="true"/>
              <img src={'/earth/scans/previews/' + site.id + '.webp?earthRev=preview1'} alt=""
                width={288} height={180} decoding="async" onError={e => { e.currentTarget.hidden = true; }}/>
              {selected && <strong><Check size={14} aria-hidden="true"/><span>Current</span></strong>}
            </span>
            <span className="view-caption">{name}
              <small id={'method-' + site.id}>{viewKind(site)}</small>
              <span className="view-date" id={'date-' + site.id}>{site.sourceDate}</span>
            </span>
          </button>
          <a href={viewSource(site)} target="_blank" rel="noreferrer"
            aria-label={'Source for ' + name + ' by ' + site.author + ' (opens in a new tab)'}>
            {site.author}<ArrowUpRight size={15} aria-hidden="true"/>
          </a>
        </div>;
      })}</div>
      <p>Choose a view to fly in. Select a credit for source details.</p>
    </div>
  </dialog>;
}

export function EarthCard({ city, destination, change, closeUp, dismiss, explore, compactName }: {
  city: GlobeCity; destination: Destination; change: () => void; dismiss: () => void;
  closeUp: (view: EarthView, name: string) => void; explore: (opener: HTMLButtonElement) => void; compactName: string;
}) {
  const [now, setNow] = useState(Date.now);
  const clock = useMemo(() => new Intl.DateTimeFormat('en-US', {
    timeZone: city.timezone, hour: 'numeric', minute: '2-digit',
  }), [city.timezone]);
  const district = boroughStops.find(stop => stop === destination);
  const borough = district && districtNames[district];
  const place = destinationLabel(destination);
  const featured = featuredBuilding(destination);
  const capture = cityViews(city.id).find(site => site === passage || hasOrbit(site));
  const compact = Boolean(compactName);
  const picker = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  return <aside className="earth-card" data-closeup={compact || undefined} aria-label={city.name + ' market guide'}>
    {!compact && <div aria-live="polite"><strong>{city.name}</strong>
      <span>{city.country} · {clock.format(now)} local</span></div>}
    <button ref={picker} type="button" className="earth-district" onClick={change} aria-haspopup="dialog"
      aria-label={city.id === 'new-york' ? 'Explore New York boroughs' : 'Change 3D destination'}>
      {compact ? <span>{compactName}</span> : <>
        <Navigation size={13} aria-hidden="true"/>{borough && !place.includes(borough) ? borough + ' · ' + place : place}
      </>}<ChevronDown size={15} aria-hidden="true"/>
    </button>
    {featured && !compact && <button type="button" className="earth-closeup"
      aria-label={'See ' + featured.name + ' up close'} onClick={() => {
        picker.current?.focus({ preventScroll: true });
        closeUp(featured.view, featured.name);
      }}>
      <Focus size={15} aria-hidden="true"/> <span>{featured.name}</span>
    </button>}
    {capture && !compact && <button className="street-access" type="button"
      aria-label={'Centre globe on ' + capture.name} onClick={() => {
        picker.current?.focus({ preventScroll: true });
        closeUp({ lat: capture.lat, lng: capture.lng, bearing: 0,
          range: capture === passage ? 355 : minRange(capture) * 1.08, flat: false }, capture.name);
      }}><Focus size={15} aria-hidden="true"/>{capture.name}</button>}
    {!compact && <button className="earth-zoom-tip" type="button" aria-haspopup="dialog"
      aria-label={viewLabel(city.id)} onClick={event => explore(event.currentTarget)}>
      {cityViews(city.id).length} landmark views <ChevronRight size={16} aria-hidden="true"/>
    </button>}
    <a href={cityHubPath(city.id)} data-city={city.id} aria-label="Open market guide">
      {compact ? 'Guide' : 'Open market guide'} <ArrowUpRight size={16}/>
    </a>
    <button type="button" className="earth-close" aria-label="Close city panel" onClick={dismiss}><X size={16}/></button>
  </aside>;
}
