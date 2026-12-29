import { useSyncExternalStore } from 'react';
import { RefreshCw } from 'lucide-react';
import { LocationMap, SiteComparison } from './StreetLocations.tsx';
import { series, streetLabel } from './streetLocations.ts';
import { usePublicReadings } from './usePublicReadings.ts';
import { areas, comparison, dateLabel, dayLabel, dayView, links, type Segment } from './berlinTraffic.ts';

const format = new Intl.NumberFormat('en-GB').format;
const show = (count: number | null) => count === null ? 'No count' : format(count);
const district = (site: Segment) => site.district;
type Network = NonNullable<ReturnType<typeof comparison>>;
type Choice = { ids: number[]; stamp: string | null };
let current: Choice = { ids: [], stamp: null };
const snapshot = () => current;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function change(next: Choice) {
  current = next;
  listeners.forEach(notify => notify());
}

function Sources() {
  return <details className="sx-source">
    <summary>Sources &amp; sensor limits</summary>
    <p>Flow uses the reported two-way pedestrian estimates for 12:00–13:00 in Berlin.
      Sensors can miss or misclassify people. The same person may pass more than once.</p>
    <p>Flow keeps hours with at least 90% sensor uptime. A dash means no usable reading.
      Zero means the sensor reported zero. The first day shown can have gaps as monthly archives change.</p>
    <p>Street selection reviewed 1–28 Dec 2026. Pins mark the start of a street segment.
      Flow matched segments to Berlin’s street network and simplified the neighbourhood outlines.
      Sources disagree on the street name for segment 1833 in Adlershof.</p>
    <p>Counts and locations adapted from Berlin zählt Mobilität (Telraam) · CC BY 4.0.
      Roads and neighbourhoods from the State of Berlin · DL-DE Zero 2.0.</p>
    <div>
      <a href={links.source}>Berlin zählt Mobilität</a><a href={links.data}>Hourly archive</a>
      <a href={links.method}>Data notes</a><a href={links.limits}>Sensor limits</a>
      <a href={links.licence}>CC BY 4.0</a><a href={links.streets}>Street network</a>
      <a href={links.districts}>Boundaries</a>
    </div>
  </details>;
}

function Comparison({ network }: { network: Network }) {
  const selection = useSyncExternalStore(subscribe, snapshot);
  const { starts, channels, limited } = network;
  const { pair, index, available, maximum, groups, latest } = dayView(network, selection.ids, selection.stamp);
  const period = dateLabel(starts[index]) + ' · 12:00–13:00';
  function choose(i: number) {
    change({ ids: pair.map(site => site.id), stamp: i === starts.length - 1 ? null : starts[i] });
  }
  return <>
    <h4>Which street is busier at noon?</h4>
    <p>Estimated pedestrian passes over one hour, in Berlin time. These counts can’t tell you how many people visited a shop or made a purchase.</p>
    {limited ? <p role="status" className="sx-notice">The wider archive is unavailable. Showing the latest shared hour for the three reference streets.</p> :
      <div className="sx-row sx-date">
        <small>{available} of {channels.length} segments reporting · {latest ? 'Latest' : 'Earlier day'}</small>
        {!latest && <button type="button" onClick={() => choose(starts.length - 1)}>Latest day</button>}
      </div>}
    <SiteComparison pair={pair} groups={groups} areaName={district}
      hint="Choose a borough, then a segment. The same street can have more than one sensor."
      period={'Estimated passes · ' + period} caption={period}
      amount={site => site.counts[index]}
      detail={site => site.counts[index] === null ? 'No usable reading' : 'Est. passes'}
      onChange={ids => change({ ids, stamp: latest ? null : starts[index] })}>
      <div className="sx-chart">
        <strong>{limited ? 'Estimated passes' : 'Seven days at noon'}</strong>
        {!limited && <p>Tap a date to compare both streets. A dash means no usable count.</p>}
        <div className="sx-bars" role="group" aria-label="Estimated passes from noon to 1 pm in Berlin">
          {starts.map((stamp, i) => {
            const label = dayLabel(stamp);
            return <button key={stamp} type="button" aria-pressed={i === index} disabled={limited}
              aria-label={dateLabel(stamp) + ' · A ' + show(pair[0].counts[i]) + ' · B ' + show(pair[1].counts[i])}
              onClick={() => choose(i)}>
              <span>{label.weekday}<small>{label.date}</small></span>
              {pair.map(({ counts, id }, side) => <span key={id} data-series={series[side]}>
                <b>{series[side]}</b><i>{counts[i] !== null && <i style={{ width: counts[i] / maximum * 100 + '%' }}/>}</i>
                <span>{counts[i] === null ? '—' : format(counts[i])}</span>
              </span>)}
            </button>;
          })}
        </div>
        {!limited && <details className="sx-table">
          <summary>See daily counts</summary>
          <table>
            <caption>Estimated passes · 12:00–13:00 · Berlin</caption>
            <thead><tr><th scope="col">Date</th>
              {pair.map((s, i) => <th key={s.id} scope="col" aria-label={series[i] + ' · ' + streetLabel(s)}>{series[i]}</th>)}
            </tr></thead>
            <tbody>{starts.map((date, i) => <tr key={date} data-highlight={index === i}>
              <th scope="row">{dateLabel(date)}</th>
              {pair.map(s => <td key={s.id}>{show(s.counts[i])}</td>)}
            </tr>)}</tbody>
          </table>
        </details>}
      </div>
      <LocationMap city="Berlin" pair={pair} areas={areas} mapped={channels} areaName={district}/>
    </SiteComparison>
    <small className="sx-byline">Berlin zählt Mobilität · Telraam · Segment starts</small>
  </>;
}

export default function BerlinStreets() {
  const { result, retry } = usePublicReadings('berlin', '/api/berlin-footfall');
  const network = result && comparison(result);
  return <div className="sx-content sx-berlin">
    {result === undefined ? <p role="status">Checking Berlin’s noon counts…</p> :
      network ? <Comparison network={network}/> : <div className="sx-row">
        <p role="status">Recent noon counts unavailable.</p>
        <button type="button" onClick={retry}><RefreshCw size={16} aria-hidden/>Retry</button>
      </div>}
    <Sources/>
  </div>;
}
