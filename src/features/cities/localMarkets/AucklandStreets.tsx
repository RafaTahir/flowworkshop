import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, ChevronDown, RefreshCw, Repeat2 } from 'lucide-react';
import { CountSiteLink } from './CountSiteLink.tsx';
import { usePublicReadings } from './usePublicReadings.ts';
import { comparison, hourView, span, type Channel, type Network } from './aucklandTraffic.ts';

const tags = ['A', 'B'];
const format = new Intl.NumberFormat('en-NZ').format;
const display = (n: number | null) => n == null ? 'No reading' : format(n);
const groups = [
  ['Queen Street', / Queen St/],
  ['Quay Street', /^\d+ Quay St/],
  ['Albert Street', /^\d+ Albert St/],
  ['Victoria Street', / Victoria St/],
  ['Commercial Bay', /^Commercial Bay/],
  ['K Road', / K Road/],
] as const;

// Share the two selected counter names within this visit, including the field dialog.
let selected = { names: ['210 Queen Street', '107 Quay Street'], stamp: null as string | null };
const snapshot = () => selected;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function update(next: Partial<typeof selected>) {
  selected = { ...selected, ...next };
  listeners.forEach(notify => notify());
}

function CounterPicker({ index, pair, channels, hour, close }: {
  index: number; pair: Channel[]; channels: Channel[]; hour: number; close: (counter?: Channel) => void;
}) {
  const back = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    back.current?.focus({ preventScroll: true });
    back.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, []);
  const sections = [...groups.map(([name]) => name), 'Other streets'].map((name, i) => ({
    name, items: channels.filter(c => {
      const group = groups.findIndex(([, pattern]) => pattern.test(c.name));
      return (group < 0 ? groups.length : group) === i;
    }).sort((a, b) => (b.counts[hour] ?? -1) - (a.counts[hour] ?? -1)),
  }));
  return <div className="sx-picker sx-counters" onKeyDown={event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
  }}>
    <div className="sx-row">
      <button type="button" ref={back} onClick={() => close()}><ArrowLeft size={16} aria-hidden/>Back to chart</button>
    </div>
    <h4>Choose counter {tags[index]}</h4>
    <p>Choose a street to see its counters for this hour. Direction labels identify separate readings.</p>
    {sections.map(({ name, items }) => items.length ? <details key={name}>
      <summary>{name}<span>{items.length}<ChevronDown size={17} aria-hidden/></span></summary>
      <div className="sx-list">
        {items.map(c => {
          const active = pair.indexOf(c);
          return <button key={c.code} data-counter={c.code} type="button" onClick={() => close(c)}
            aria-pressed={active === index} disabled={active >= 0 && active !== index}>
            <span>{c.name}{active !== -1 && <small>Selected for {tags[active]}</small>}</span>
            <b>{display(c.counts[hour])}</b>
          </button>;
        })}
      </div>
    </details> : null)}
  </div>;
}

function Counters({ network }: { network: Network }) {
  const { names, stamp } = useSyncExternalStore(subscribe, snapshot);
  const { channels, starts } = network;
  const { pair, index, available, latest, maximum } = hourView(network, names, stamp);
  const [editing, edit] = useState<number | null>(null);
  const returning = useRef<number | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  useLayoutEffect(() => {
    if (editing == null && returning.current != null) {
      const node = buttons.current[returning.current];
      returning.current = null;
      node?.focus({ preventScroll: true });
      node?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }, [editing]);
  const selectedHour = span(starts[index]);
  return <div className="sx-content sx-auckland">
    <h4>Where are people walking?</h4>
    <p>Heart of the City counts passes at individual counters. A person can pass several counters. These figures don’t measure visits or sales.</p>
    <p className="sx-caption" aria-live="polite" aria-atomic="true">
      <time dateTime={starts[index]}>{selectedHour.date} · {selectedHour.label}</time> Auckland time
      <span>{pair.map((c, i) => ' · ' + tags[i] + ' ' + c.name + ' ' + display(c.counts[index])).join('')}</span>
    </p>
    <p>{available} of {channels.length} counters reporting {latest ? 'in the latest available hour' : 'in this hour'}.</p>
    {editing !== null ? <CounterPicker index={editing} pair={pair} channels={channels} hour={index} close={channel => {
      if (channel) update({ names: pair.map((c, i) => i === editing ? channel.name : c.name) });
      returning.current = editing;
      edit(null);
    }}/> : <>
      <div className="sx-cards">
        {pair.map((c, i) => <div key={i} data-series={tags[i]}>
          <button type="button" data-series={tags[i]} onClick={() => edit(i)}
            ref={node => { buttons.current[i] = node; }}
            aria-label={'Change counter ' + tags[i] + ' · ' + c.name + ' · ' + display(c.counts[index])}>
            <span className="sx-site-head"><b className="sx-tag">{tags[i]}</b>
              <span>Counter</span><Repeat2 size={15} aria-hidden/>Change</span>
            <span className="sx-name">{c.name}</span>
            <span className="sx-total"><strong>{display(c.counts[index])}</strong>
              {c.counts[index] != null && <small>passes</small>}</span>
          </button>
          {c.point ? <CountSiteLink name={c.name} point={c.point}/> : <small>No verified map pin</small>}
        </div>)}
      </div>
      {starts.length > 1 && <div className="sx-chart">
        <div className="sx-row">
          <strong>By hour</strong>
          <button type="button" aria-pressed={latest} onClick={() => update({ stamp: null })}>Latest hour</button>
        </div>
        <p>Choose an hour to compare. A dash marks a missing reading.</p>
        <div className="sx-bars" role="group" aria-label="Pedestrian passes by hour">
          {starts.map((start, i) => {
            const { date, label } = span(start);
            return <button type="button" key={start} aria-pressed={index === i}
              onClick={() => update({ stamp: i === starts.length - 1 ? null : start })}
              aria-label={date + ' · ' + label + ' · A ' + display(pair[0].counts[i]) + ' · B ' + display(pair[1].counts[i])}>
              <span>{label}</span>
              {pair.map(({ counts }, j) => <span key={j} data-series={tags[j]}>
                <b>{tags[j]}</b><i>{counts[i] !== null && <i style={{ width: counts[i]! / maximum * 100 + '%' }}/>}</i>
                <span>{counts[i] === null ? '—' : format(counts[i]!)}</span>
              </span>)}
            </button>;
          })}
        </div>
      </div>}
    </>}
    <details className="sx-source">
      <summary>Sources &amp; counter coverage</summary>
      <p>Flow shows up to six completed hours from the reporting day beginning at 06:00. Allow time for updates.
        The latest common hour comes from 150 K Road, 210 Queen Street and 107 Quay Street.</p>
      <p>Coverage varies by counter. EW and NS identify east–west and north–south channels at a crossing.
        Flow checked the channels against three days in the November 2026 workbook and used April 2026 map locations where available.
        Two channels with conflicting figures are excluded.</p>
      <div>
        <a href="https://www.hotcity.co.nz/city-centre/results-and-statistics/pedestrian-counts">Heart of the City</a>
        <a href="https://heartofthecity.co.nz/pedestrian-count/">Dashboard</a>
        <a href="https://www.hotcity.co.nz/documents/pedestrian-geodata-update-dec-2023">Counter locations</a>
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
      </div>
    </details>
  </div>;
}

export default function AucklandStreets() {
  const { result, retry } = usePublicReadings('auckland', '/api/auckland-footfall');
  const network = result && comparison(result);
  if (result === undefined) return <div className="sx-loading" role="status">Looking up recent counts…</div>;
  if (!network) return <div className="sx-loading" role="alert">
    No recent comparison is available. <button type="button" onClick={retry}><RefreshCw size={16} aria-hidden/>Retry</button>
  </div>;
  return <Counters network={network}/>;
}
