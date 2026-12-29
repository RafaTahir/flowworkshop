import { useSyncExternalStore } from 'react';
import { LocationMap, SiteComparison } from './StreetLocations.tsx';
import data from './sydneyStreets.json' with { type: 'json' };
import {
  areas, day, groups, hourLabel, passes, rounds, series, sites,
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
  const pair = ids.map(id => streets.get(id)!);
  const readings = pair.map(site => summary(site, round, slot));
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
    <SiteComparison pair={pair} groups={groups} areaName={areaName}
      hint="Choose a City of Sydney village area or browse sites without an area match."
      period={'Estimated passes · ' + rounds[round] + ' · ' + timeLabel(slot)}
      caption={'Estimated passes · ' + timeLabel(slot)}
      amount={site => passes(site.counts[round], slot)}
      detail={(_, i) => readings[i].peaks.length ? 'Peak ' + readings[i].peaks.join(' / ') : 'No passes'}
      onChange={ids => change({ ids })}>
      <TrafficChart readings={readings} slot={slot}/>
      <LocationMap city="Sydney" pair={pair} areas={areas} mapped={mapped} areaName={areaName}/>
    </SiteComparison>
    <Sources/>
  </div>;
}
