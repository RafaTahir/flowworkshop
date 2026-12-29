import { useState, useSyncExternalStore } from 'react';
import { SiteComparison } from './StreetLocations.tsx';
import { series, markerPositions } from './streetLocations.ts';
import type { Pair } from './pairSelection.ts';
import {
  areas, areaView, count, exact, guideAreas, labels, latest, money, quarter,
  registrationDate, sectorName, sectorTotal, sectors, sources, taxDate, type Sector,
} from './sanFranciscoCommerce.ts';

type Model = ReturnType<typeof areaView>;
type Choice = { key: string; ids: number[]; index: number; mix: boolean; sector: Sector };
let current: Choice | null = null;
const snapshot = () => current;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function choose(choice: Choice) {
  current = choice;
  listeners.forEach(notify => notify());
}

function AreaMap({ pair }: Pick<Model, 'pair'>) {
  const markers = markerPositions(pair);
  return <figure className="sx-map">
    <svg viewBox="0 0 250 260" role="img"
      aria-label={'San Francisco analysis areas. ' + pair.map((s, i) => series[i] + ', ' + s.name).join('. ')}>
      <g className="sx-land">
        {areas.map(area => <path key={area.name} d={area.path} fillRule="evenodd"
          data-series={series[pair.findIndex(a => a.id === area.id)]}/>)}
      </g>
      {markers.map(({ tag, x, y, cx, cy }) => <g key={tag} data-series={tag}>
        <path d={`M${cx} ${cy}L${x} ${y}`} stroke="white" strokeWidth="1.2"/>
        <circle cx={x} cy={y} r="1.8" fill="var(--sx-ink)"/>
        <circle cx={cx} cy={cy} r="11" fill="var(--pin)" stroke="var(--sx-ink)" strokeWidth="1.5"/>
        <text x={cx} y={cy + 4.2} textAnchor="middle">{tag}</text>
      </g>)}
      <text x="22" y="27" textAnchor="middle" fill="currentColor">N</text>
      <path d="M22 35v21m-5-14 5-8 5 8" fill="none" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
    <figcaption>
      <strong>41 reporting areas · DataSF</strong>
      {pair.map((s, i) => <div key={s.id} data-series={series[i]}>
        <b className="sx-tag">{series[i]}</b><span>{s.name}</span>
      </div>)}
    </figcaption>
  </figure>;
}

function Quarterly({ data: { pair, maximum }, choice }: { data: Model; choice: Choice }) {
  return <div className="sx-chart">
    <strong>Sales tax collected · USD</strong>
    <p>Tap a quarter to see exact receipts. A dash means the city hasn’t published an amount.</p>
    <div className="sx-bars" role="group" aria-label="Quarterly sales tax collected in US dollars">
      {labels.map((label, i) => <button key={label} aria-pressed={choice.index === i} type="button"
        aria-label={quarter(i) + ' · A ' + exact(pair[0].history[i]) + ' · B ' + exact(pair[1].history[i])}
        onClick={() => choose({ ...choice, index: i })}>
        <span>{label.slice(4)}<small>{label.slice(0, 4)}</small></span>
        {pair.map((s, j) => {
          const value = s.history[i];
          return <span data-series={series[j]} key={s.id}>
            <b>{series[j]}</b>
            <i>{value !== null && <i style={{ width: value / maximum * 100 + '%' }}/>}</i>
            <span>{value === null ? '—' : money(value)}</span>
          </span>;
        })}
      </button>)}
    </div>
    <details className="sx-table">
      <summary>All quarterly receipts</summary>
      <table>
        <caption>Sales tax collected · USD · Nominal amounts</caption>
        <thead><tr><th scope="col">Date</th>
          {pair.map((s, i) => <th key={s.id} scope="col" aria-label={series[i] + ' · ' + s.name}>{series[i]}</th>)}
        </tr></thead>
        <tbody>{labels.map((label, i) =>
          <tr key={label} data-highlight={choice.index === i}>
            <th scope="row">{quarter(i)}</th>
            {pair.map(s => <td key={s.id}>{exact(s.history[i])}</td>)}
          </tr>)}</tbody>
      </table>
    </details>
  </div>;
}

function Industry({ data: { pair, sectorMax }, choice }: { data: Model; choice: Choice }) {
  const [expanded, expand] = useState(false);
  const shown = expanded ? sectors : sectors.filter(([id], i) => i < 6 || id === choice.sector);
  return <div className="sx-chart">
    <strong>{sectorName(choice.sector)} · NAICS {choice.sector}</strong>
    <p>Registered locations on 30 Jun 2026. Counts can miss businesses without a matching industry code.</p>
    <div className="sf-comparison">
      {pair.map((s, i) => <div data-series={series[i]} key={s.id}>
        <span><b>{series[i]} · {s.name}</b><strong>{count(s.value)}</strong></span>
        <i><i style={{ width: (s.value ?? 0) / sectorMax * 100 + '%' }}/></i>
      </div>)}
    </div>
    <details className="sx-table">
      <summary>Check industry coverage</summary>
      <table>
        <caption>Registered locations · 30 Jun 2026</caption>
        <thead><tr><th scope="col">Status</th>{pair.map((s, i) =>
          <th key={s.id} scope="col" aria-label={series[i] + ' · ' + s.name}>{series[i]}</th>)}</tr></thead>
        <tbody>
          <tr><th scope="row">Matched code</th>{pair.map(s => <td key={s.id}>{count(s.classified)}</td>)}</tr>
          <tr><th scope="row">Unmatched</th>{pair.map(s => <td key={s.id}>{count(s.unmatched)}</td>)}</tr>
          <tr><th scope="row">Missing</th>{pair.map(s => <td key={s.id}>{count(s.missing)}</td>)}</tr>
          <tr data-highlight="true"><th scope="row">All locations</th>{pair.map(s => <td key={s.id}>{count(s.total)}</td>)}</tr>
        </tbody>
      </table>
    </details>
    <div className="sf-sectors" role="group" aria-label="Industry counts for the two areas">
      <div><strong>Compare industries</strong><b>A</b><b>B</b></div>
      {shown.map(([id, name]) => <button key={id} type="button" aria-pressed={id === choice.sector}
        onClick={() => choose({ ...choice, sector: id })}
        aria-label={name + pair.map((s, i) => ' · ' + series[i] + ' ' + count(sectorTotal(s, id))).join('')}>
        <span>{name}</span>{pair.map(s => <b key={s.id}>{count(sectorTotal(s, id))}</b>)}
      </button>)}
    </div>
    <div className="sx-row">
      <button type="button" aria-expanded={expanded} onClick={() => expand(!expanded)}>
        {expanded ? 'Show fewer industries' : 'See all industries'}
      </button>
    </div>
    <p>Sector 72 includes accommodation and food &amp; drink. Some businesses report only the broader code.</p>
  </div>;
}

const release = (stamp: string) => new Date(stamp).toLocaleDateString('en-GB', {
  timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric',
});

function Sources() {
  return <details className="sx-source">
    <summary>Sources &amp; coverage limits</summary>
    <p>The San Francisco Controller publishes quarterly sales tax receipts by analysis area.
      Multiple-location taxpayers are excluded. The city can combine areas for privacy and revise earlier returns.
      The figures cover taxable transactions and do not measure total purchases or what residents spend.</p>
    <p>Flow uses the Treasurer’s register to count distinct location IDs with a neighbourhood,
      a start date on or before 30 Jun 2026 and no business or location end date by that day.
      One company can register multiple locations. Some locations may have closed or may not serve walk-in customers.</p>
    <p>Businesses choose their own industry codes. Flow counts only matches to the US Census Bureau’s
      2022 NAICS structure, including broad sector codes. Other codes remain unclassified.
      A zero means zero matching registrations.</p>
    <p>DataSF reporting areas combine census tracts. Their sizes, populations and mixes of visitors vary.
      Flow simplified the boundaries and grouped registrations by industry.
      Map labels identify areas. The positions do not identify individual businesses.</p>
    <p>Tax release <time dateTime={taxDate}>{release(taxDate)}</time> · Register <time dateTime={registrationDate}>{release(registrationDate)}</time></p>
    <div>
      <a href={sources.receipts}>DataSF · Sales tax</a><a href={sources.locations}>Business register</a>
      <a href={sources.boundaries}>Area boundaries</a><a href={sources.codes}>2022 NAICS (Excel)</a>
      <a href={sources.licence}>DataSF · PDDL</a>
    </div>
  </details>;
}

export default function SanFranciscoAreas({ pair }: { pair?: Pair }) {
  const saved = useSyncExternalStore(subscribe, snapshot);
  const { key, defaults, notes } = guideAreas(pair ?? { city: 'san-francisco', first: 0, second: 1 });
  const choice: Choice = saved?.key === key ? saved : { key, ids: defaults, index: latest, mix: false, sector: '722' };
  const { ids, mix, sector, index } = choice;
  const data = areaView(ids, index, mix ? sector : null);
  const custom = ids.some((id, i) => id !== defaults[i]);
  const period = mix ? sectorName(sector) + ' · 30 Jun 2026' : 'Sales tax · ' + quarter(index);
  return <div className="sx-content sx-sf">
    <div className="sx-intro">
      <div>
        <h4>{mix ? 'Which industries are here?' : 'How is local trade changing?'}</h4>
        <p>{mix ? 'Compare registrations by industry. Businesses report their own codes, and registration alone can’t confirm an active competitor.' :
          'Compare local sales tax receipts over two years. These amounts are tax revenue. They exclude multi-location businesses and can’t tell you total customer spending.'}</p>
      </div>
      <div className="sx-filters">
        <div role="group" aria-label="San Francisco business indicators">
          <button type="button" aria-pressed={!mix} onClick={() => choose({ ...choice, mix: false })}>Sales tax</button>
          <button type="button" aria-pressed={mix} onClick={() => choose({ ...choice, mix: true })}>Business mix</button>
        </div>
      </div>
    </div>
    <div className="sx-row sf-scope">
      <small>{custom ? 'Custom areas · Your guide pins stay the same.' :
        notes.length ? notes.join(' ') : 'DataSF reporting areas · Wider than a single street'}</small>
      {custom && <button type="button" onClick={() => choose({ ...choice, ids: defaults })}>Reset areas</button>}
    </div>
    <SiteComparison pair={data.pair} groups={data.groups} noun="area"
      areaName={() => mix ? 'Registered locations' : 'Tax receipts'}
      hint="Choose the first letter of an area, then tap its name." period={period} caption={period}
      amount={s => s.value} display={mix ? count : money}
      detail={s => mix ? 'NAICS ' + sector : exact(s.value)}
      onChange={ids => choose({ ...choice, ids })}>
      {mix ? <Industry data={data} choice={choice}/> : <Quarterly data={data} choice={choice}/>}
      <AreaMap pair={data.pair}/>
    </SiteComparison>
    <Sources/>
  </div>;
}
