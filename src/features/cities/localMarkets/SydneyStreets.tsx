import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, ChevronRight, MapPin, Repeat2, X } from 'lucide-react';
import { CountSiteLink } from './CountSiteLink.tsx';
import data from './sydneyStreets.json' with { type: 'json' };
import {
  areas, day, groups, hourLabel, markerPositions, passes, rounds, series, sites,
  streetLabel, streets, summary, timeLabel, windows, type Street,
} from './sydneyTraffic.ts';

const format = new Intl.NumberFormat('en-AU').format;
const areaName = (site: Street) => areas.find(a => a.code === site.area)?.name ??
  (site.point ? 'Other mapped sites' : 'Street description only');
const mapped = sites.filter(s => s.xy);
type Reading = ReturnType<typeof summary>;
type Choice = { ids: number[]; round: number; slot: number };

// The field recorder and the guide can both be open. Share only this comparison,
// for this visit. Survey figures never enter a user's saved field measurements.
let current: Choice = { ids: [47, 38], round: 2, slot: day };
const subscribers = new Set<() => void>();
function subscribe(listener: () => void) {
  subscribers.add(listener);
  return () => { subscribers.delete(listener); };
}
const choice = () => current;
function change(next: Partial<Choice>) {
  current = { ...current, ...next };
  subscribers.forEach(notify => notify());
}

function SitePicker({ index, onClose, pair, round, slot }: {
  index: number; onClose: (site?: Street) => void; pair: Street[]; round: number; slot: number;
}) {
  const [code, choose] = useState('');
  const group = groups.find(g => g.code === code);
  const list = group?.sites.map(site => ({ site, count: passes(site.counts[round], slot) }))
    .sort((a, b) => b.count - a.count || a.site.id - b.site.id);
  const back = useRef<HTMLButtonElement>(null);
  const lastGroup = useRef('');
  useLayoutEffect(() => {
    const previous = lastGroup.current;
    lastGroup.current = code;
    const trigger = code || !previous ? back.current :
      back.current?.parentElement?.parentElement?.querySelector<HTMLButtonElement>('[data-area="' + previous + '"]');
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
    <p>{group ? 'Estimated passes · ' + rounds[round] + ' · ' + timeLabel(slot) :
      'Choose a City of Sydney village area or browse sites without an area match.'}</p>
    {list ? <div className="sx-list">
      {list.map(({ site, count }) => {
        const selected = pair.indexOf(site);
        return <button type="button" key={site.id} disabled={selected >= 0 && selected !== index}
          onClick={() => onClose(site)} aria-pressed={selected === index} data-site={site.id}>
          <span><strong>{site.name}</strong><small>{site.description}</small>
            {selected !== -1 && <small>Selected for {series[selected]}</small>}</span>
          <b>{format(count)}</b>
        </button>;
      })}
    </div> : <div className="sx-areas">
      {groups.map(g => <button key={g.code} type="button" data-area={g.code} onClick={() => choose(g.code)}>
        <span>{g.name}<small>{g.sites.length} sites</small></span><ChevronRight size={16} aria-hidden/>
      </button>)}
    </div>}
  </div>;
}

function LocationMap({ pair }: { pair: Street[] }) {
  const markers = markerPositions(pair);
  return <figure className="sx-map">
    {markers.length > 0 && <svg viewBox="0 0 250 260" role="img"
      aria-label={'City of Sydney walking count locations. ' + markers.map(m =>
        m.tag + ', ' + streetLabel(m.site) + ', ' + areaName(m.site)).join('. ')}>
      <g className="sx-land">
        {areas.map(area => <path key={area.code} d={area.path} data-active={pair.some(site => site.area === area.code)}/>)}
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
      <strong>{markers.length ? 'Sydney · ' + mapped.length + ' mapped sites' : 'Street descriptions only'}</strong>
      {pair.map((site, i) => <div key={site.id} data-series={series[i]}>
        <b className="sx-tag">{series[i]}</b>
        {site.point ? <CountSiteLink name={streetLabel(site)} point={[site.point[0], site.point[1]]}/> :
          <span><MapPin size={14} aria-hidden/> No map pin</span>}
      </div>)}
    </figcaption>
  </figure>;
}

function HourTable({ readings, slot }: { readings: Reading[]; slot: number }) {
  return <details className="sx-table">
    <summary>See all 18 hours</summary>
    <table>
      <caption>Estimated passes per hour, starting at the local time shown.</caption>
      <thead><tr><th scope="col">Start</th>
        {readings.map(({ site }, i) => <th key={site.id} scope="col" aria-label={series[i] + ' · ' + streetLabel(site)}>{series[i]}</th>)}
      </tr></thead>
      <tbody>{readings[0].values.map((_, hour) =>
        <tr key={hour} data-highlight={Math.floor(hour / 3) === slot}>
          <th scope="row">{hourLabel(hour)}</th>
          {readings.map(r => <td key={r.site.id}>{format(r.values[hour])}</td>)}
        </tr>)}</tbody>
    </table>
  </details>;
}

function TrafficChart({ readings, slot }: { readings: Reading[]; slot: number }) {
  const maximum = Math.max(1, ...readings.flatMap(r => r.bars));
  return <div className="sx-chart">
    <div className="sx-row">
      <strong>Passes by time</strong>
      <button type="button" aria-pressed={slot === day} onClick={() => change({ slot: day })}>Full day</button>
    </div>
    <p>Pick a three-hour window. Sydney time.</p>
    <div className="sx-bars" role="group" aria-label="Estimated passes by time">
      {windows.map((window, i) => <button type="button" key={i}
        aria-label={timeLabel(i) + ' · A ' + format(readings[0].bars[i]) + ' · B ' + format(readings[1].bars[i])}
        aria-pressed={slot === i} onClick={() => change({ slot: slot === i ? day : i })}>
        <span>{window}</span>
        {readings.map(({ bars, site }, j) => <span key={site.id} data-series={series[j]}>
          <b>{series[j]}</b><i><i style={{ width: (bars[i] / maximum * 100) + '%' }}/></i>
          <span>{format(bars[i])}</span>
        </span>)}
      </button>)}
    </div>
    <HourTable readings={readings} slot={slot}/>
  </div>;
}

function Sources() {
  return <details className="sx-source">
    <summary>Sources &amp; survey limits</summary>
    <p>Each round covers one fair-weather weekday and one weekend day, 06:00 to midnight.
      People can pass more than once. Survey positions can change between rounds.</p>
    <p>Flow grouped published hourly estimates, matched site IDs and street descriptions,
      and simplified the village boundaries for display. Three locations have no area match.
      Ten have no matching coordinates. Use street descriptions to check the block.</p>
    <p>{data.publisher} · Checked <time dateTime={data.checked}>28 Dec 2026</time></p>
    <div>
      <a href={data.method}>Method</a><a href={data.links.hours}>Walking counts</a>
      <a href={data.links.pts}>Site locations</a><a href={data.links.villages}>Village areas</a>
      <a href={data.licence}>CC BY 4.0</a>
    </div>
  </details>;
}

export default function SydneyStreets() {
  const { ids, round, slot } = useSyncExternalStore(subscribe, choice);
  const [editing, edit] = useState<number | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const returning = useRef<number | null>(null);
  const pair = ids.map(id => streets.get(id)!);
  const readings = pair.map(site => summary(site, round, slot));
  useLayoutEffect(() => {
    if (editing === null && returning.current !== null) {
      const trigger = buttons.current[returning.current];
      returning.current = null;
      trigger?.focus({ preventScroll: true });
      trigger?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }, [editing]);
  return <div className="sx-content">
    <div className="sx-intro">
      <div>
        <h4>When do people walk by?</h4>
        <p>City of Sydney survey · Each hour is estimated from 10 minutes of counting.
          Passes can repeat and don’t measure sales.</p>
      </div>
      <div className="sx-filters">
        <div role="group" aria-label="Survey month">
          {['Mar 2026', 'Oct 2026'].map((month, i) => <button key={month} type="button"
            aria-pressed={Math.floor(round / 2) === i} onClick={() => change({ round: 2 * i + round % 2 })}>{month}</button>)}
        </div>
        <div role="group" aria-label="Survey day">
          {['Weekday', 'Weekend'].map((label, i) => <button key={label} type="button"
            aria-pressed={round % 2 === i} onClick={() => change({ round: round - round % 2 + i })}>{label}</button>)}
        </div>
      </div>
    </div>
    {editing !== null ?
      <SitePicker index={editing} pair={pair} round={round} slot={slot} onClose={site => {
        if (site) change({ ids: ids.map((id, i) => i === editing ? site.id : id) });
        returning.current = editing;
        edit(null);
      }}/> :
      <>
        <p className="sx-caption" aria-live="polite" aria-atomic="true">
          Estimated passes · {timeLabel(slot)}
          <span> · {rounds[round]} · {readings.map((r, i) => series[i] + ' ' + r.site.name + ' ' + format(r.amount)).join(' · ')}</span>
        </p>
        <div className="sx-cards">
          {readings.map(({ site, amount, peaks }, i) => <button key={i} type="button" data-series={series[i]}
            ref={node => { buttons.current[i] = node; }}
            aria-label={'Change site ' + series[i] + ' · ' + streetLabel(site) + ' · ' + format(amount) + ' estimated passes' +
              (peaks.length ? ' · Peak ' + peaks.join(', ') : '')}
            onClick={() => edit(i)}>
            <span className="sx-site-head"><b className="sx-tag">{series[i]}</b>
              <span>{areaName(site)}</span><Repeat2 size={15} aria-hidden/>Change</span>
            <span className="sx-name">{site.name}</span>
            <small>{site.description}</small>
            <span className="sx-total"><strong>{format(amount)}</strong>
              <small>{peaks.length ? 'Peak ' + peaks.join(' / ') : 'No passes'}</small></span>
          </button>)}
        </div>
        <div className="sx-visual">
          <TrafficChart readings={readings} slot={slot}/>
          <LocationMap pair={pair}/>
        </div>
      </>}
    <Sources/>
  </div>;
}
