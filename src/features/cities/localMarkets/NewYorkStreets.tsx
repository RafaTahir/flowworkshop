import { useSyncExternalStore } from 'react';
import { LocationMap, SiteComparison } from './StreetLocations.tsx';
import { series } from './streetLocations.ts';
import {
  areas, groups, links, mapped, months, periodLabel, periods, reading, surveyPair, version, type Block,
} from './nycTraffic.ts';

const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format;
const show = (value: number | null) => value === null ? 'No count' : format(value);
const borough = (block: Block) => block.area;
type Choice = { ids: number[]; month: number; slot: number };

let current: Choice = { ids: [53, 47], month: 1, slot: 1 };
const snapshot = () => current;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function change(next: Partial<Choice>) {
  current = { ...current, ...next };
  listeners.forEach(notify => notify());
}

function HourlyChart({ data, month, slot }: { data: ReturnType<typeof surveyPair>; month: number; slot: number }) {
  const { pair, bars, maximum, names } = data;
  return <div className="sx-chart">
    <strong>Average passes per hour</strong>
    <p>Tap a time to see the full count above. Each bar shows the total divided by hours observed, rounded to the nearest pass.</p>
    <div className="sx-bars" role="group" aria-label="Hourly averages in New York local time">
      {periods.map(({ day, time }, i) => <button type="button" key={time}
        aria-label={periodLabel(i) + ' · A ' + show(bars[i][0]) + ' · B ' + show(bars[i][1]) + ' per hour'}
        aria-pressed={slot === i} onClick={() => change({ slot: i })}>
        <span>{day}<small>{time}</small></span>
        {bars[i].map((value, j) => <span key={j} data-series={series[j]}>
          <b>{series[j]}</b><i>{value !== null && <i style={{ width: value / maximum * 100 + '%' }}/>}</i>
          <span>{value === null ? '—' : format(value)}</span>
        </span>)}
      </button>)}
    </div>
    <details className="sx-table">
      <summary>See both survey rounds</summary>
      <table>
        <caption>Total passes · 2026 · New York time. Wk = weekday. Sat = Saturday.</caption>
        <thead><tr><th scope="col">Window</th>
          {names.map((name, i) => <th key={i} scope="col" aria-label={series[i] + ' · ' + name}>{series[i]}</th>)}
        </tr></thead>
        <tbody>{months.map((name, m) => periods.map(({ time }, i) =>
          <tr key={name + time} data-highlight={month === m && slot === i}>
            <th scope="row" aria-label={name + ' · ' + periodLabel(i)}>{name.slice(0, 3)} · {i === 2 ? 'Sat' : 'Wk'} {time}</th>
            {pair.map(block => <td key={block.id}>{show(reading(block, m, i).count)}</td>)}
          </tr>))}</tbody>
      </table>
    </details>
  </div>;
}

function Sources() {
  return <details className="sx-source">
    <summary>Sources &amp; survey limits</summary>
    <p>NYC DOT counted people crossing a line on a street or bridge on one weekday and an adjacent Saturday.
      Passes can repeat. The figures don’t measure unique visitors, customers or sales.</p>
    <p>Flow shows May and September 2026 totals and calculated hourly averages. Missing or zero entries mean no count.
      Jay Street has no 2026 readings. Site 99 on Richmond Hill Road has conflicting location details, so Flow leaves it off the map.</p>
    <p>Flow checked abbreviated street names against NYC street data and simplified the borough outlines.
      Map links use the published count points. Confirm the site before a field visit.</p>
    <p>NYC DOT · Bi-Annual Pedestrian Counts · <time dateTime={version}>17 Nov 2026</time> edition</p>
    <div>
      <a href={links.counts}>Counts</a><a href={links.method}>Method (PDF)</a>
      <a href={links.locations}>Street names</a><a href={links.boroughs}>Boroughs</a>
      <a href={links.bridge}>Bridge names</a>
    </div>
  </details>;
}

export default function NewYorkStreets() {
  const { ids, month, slot } = useSyncExternalStore(subscribe, snapshot);
  const data = surveyPair(ids, month, slot);
  const { pair, totals, selection } = data;
  return <div className="sx-content sx-ny">
    <div className="sx-intro">
      <div>
        <h4>Which block is busier?</h4>
        <p>Compare pedestrian passes on two streets or bridges. NYC DOT surveyed each location on one weekday and one Saturday.</p>
      </div>
      <div className="sx-filters">
        <div role="group" aria-label="Survey month">
          {months.map((label, i) => <button key={label} type="button" aria-pressed={month === i}
            onClick={() => change({ month: i })}>{label}</button>)}
        </div>
      </div>
    </div>
    <SiteComparison pair={pair} groups={groups} areaName={borough}
      hint="Choose a borough or a group of bridges." period={selection}
      caption={'Total passes · ' + selection} amount={block => reading(block, month, slot).count}
      detail={(_, i) => totals[i] === null ? 'No 2026 reading' : periods[slot].hours + ' hours'}
      onChange={ids => change({ ids })}>
      <HourlyChart data={data} month={month} slot={slot}/>
      <LocationMap city="New York" pair={pair} areas={areas} mapped={mapped} areaName={borough}/>
    </SiteComparison>
    <Sources/>
  </div>;
}
