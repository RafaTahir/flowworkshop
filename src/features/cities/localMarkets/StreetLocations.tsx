import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, MapPin, X } from 'lucide-react';
import { CountSiteLink } from './CountSiteLink.tsx';
import { markerPositions, series, streetLabel, type StreetLocation } from './streetLocations.ts';

const format = new Intl.NumberFormat('en-US').format;

type PickerProps<T> = {
  index: number;
  pair: T[];
  groups: { code: string; name: string; sites: T[] }[];
  hint: string;
  period: string;
  amount: (site: T) => number | null;
  onClose: (site?: T) => void;
};

export function SitePicker<T extends StreetLocation>({ index, onClose, pair, groups, hint, period, amount }: PickerProps<T>) {
  const [code, choose] = useState('');
  const group = groups.find(g => g.code === code);
  const list = group?.sites.map(site => ({ site, count: amount(site) }))
    .sort((a, b) => (b.count ?? -1) - (a.count ?? -1) || a.site.id - b.site.id);
  const back = useRef<HTMLButtonElement>(null);
  const areaButtons = useRef(new Map<string, HTMLButtonElement>());
  const previous = useRef('');
  useLayoutEffect(() => {
    const trigger = !code && previous.current ? areaButtons.current.get(previous.current) : back.current;
    previous.current = code;
    trigger?.focus({ preventScroll: true });
    trigger?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [code]);
  const goBack = () => group ? choose('') : onClose();
  return <div className="sx-picker" onKeyDown={event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      goBack();
    }
  }}>
    <div className="sx-row">
      <button type="button" ref={back} onClick={goBack}><ArrowLeft size={16} aria-hidden/>{group ? 'All areas' : 'Back to chart'}</button>
      {group && <button type="button" aria-label="Close site picker" onClick={() => onClose()}><X size={19} aria-hidden/></button>}
    </div>
    <h4>{group ? group.name : 'Choose an area for ' + series[index]}</h4>
    <p>{group ? period : hint}</p>
    {list ? <div className="sx-list">
      {list.map(({ site, count }) => {
        const selected = pair.indexOf(site);
        return <button type="button" key={site.id} disabled={selected >= 0 && selected !== index}
          onClick={() => onClose(site)} aria-pressed={selected === index} data-site={site.id}>
          <span><strong>{site.name}</strong><small>{site.description}</small>
            {selected !== -1 && <small>Selected for {series[selected]}</small>}</span>
          <b>{count === null ? 'No count' : format(count)}</b>
        </button>;
      })}
    </div> : <div className="sx-areas">
      {groups.map(g => <button key={g.code} type="button" data-area={g.code} onClick={() => choose(g.code)}
        ref={el => { if (el) areaButtons.current.set(g.code, el); else areaButtons.current.delete(g.code); }}>
        <span>{g.name}<small>{g.sites.length} sites</small></span><ChevronRight size={16} aria-hidden/>
      </button>)}
    </div>}
  </div>;
}

export function LocationMap<T extends StreetLocation>({ pair, city, areas, mapped, areaName }: {
  pair: T[]; city: string; areas: { code: string; path: string }[]; mapped: T[];
  areaName: (site: T) => string;
}) {
  const markers = markerPositions(pair);
  return <figure className="sx-map">
    {markers.length > 0 && <svg viewBox="0 0 250 260" role="img"
      aria-label={city + ' pedestrian count locations. ' + markers.map(m =>
        m.tag + ', ' + streetLabel(m.site) + ', ' + areaName(m.site)).join('. ')}>
      <g className="sx-land">
        {areas.map(area => <path key={area.code} d={area.path} fillRule="evenodd" data-active={pair.some(site => site.area === area.code)}/>)}
      </g>
      <g className="sx-dots">{mapped.map(site => <circle key={site.id} cx={site.xy![0]} cy={site.xy![1]} r="1.25"/>)}</g>
      {markers.map(({ tag, x, y, cx, cy }) => <g key={tag} data-series={tag}>
        <path d={`M${cx} ${cy}L${x} ${y}`} stroke="currentColor" strokeWidth="1.4"/>
        <circle cx={x} cy={y} r="1.5" fill="var(--pin)" stroke="currentColor" strokeWidth=".6"/>
        <circle cx={cx} cy={cy} r="11" fill="var(--pin)" stroke="var(--sx-ink)" strokeWidth="1.5"/>
        <text x={cx} y={cy + 4.2} textAnchor="middle">{tag}</text>
      </g>)}
      <text x="22" y="27" textAnchor="middle" fill="currentColor">N</text>
      <path d="M22 35v21m-5-14 5-8 5 8" fill="none" stroke="currentColor" strokeWidth="1.5"/>
    </svg>}
    <figcaption>
      <strong>{markers.length ? city + ' · ' + mapped.length + ' mapped sites' : 'Street descriptions only'}</strong>
      {pair.map((site, i) => <div key={site.id} data-series={series[i]}>
        <b className="sx-tag">{series[i]}</b>
        {site.point ? <CountSiteLink name={streetLabel(site)} point={[site.point[0], site.point[1]]}/> :
          <span><MapPin size={14} aria-hidden/> No map pin</span>}
      </div>)}
    </figcaption>
  </figure>;
}
