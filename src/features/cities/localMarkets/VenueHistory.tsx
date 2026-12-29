import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Repeat2 } from 'lucide-react';
import { displayReading, movement, startingPair, studies, type HistoryProps, type Reading } from './venueHistory.ts';

const letters = ['A', 'B'];
type Choices = [number, number];

function Chart({ city, spending, pair, choose }: Omit<HistoryProps, 'selected'> & {
  pair: Choices;
  choose: (ids: Choices) => void;
}) {
  const { years, measures, sites, sources, context } = studies[city];
  const [index, select] = useState(spending && measures.length > 1 ? 1 : 0);
  const { unit, history, note } = measures[index];
  const [editing, edit] = useState<number | null>(null);
  const triggers = useRef<(HTMLButtonElement | null)[]>([]);
  const back = useRef<HTMLButtonElement>(null);
  const restore = useRef<number | null>(null);
  const format = (n: Reading) => displayReading(city, n);
  const last = years.length - 1;
  const top = Math.max(1, ...pair.flatMap(id => history[id].map(n => n ?? 0)));
  const group = city === 'lagos' ? 'cinema' : city === 'nairobi' ? 'attraction' : 'museum';
  const focusChoice = (side: number, id: number) => {
    const next: Choices = [...pair];
    if (next[1 - side] === id) next[1 - side] = next[side];
    next[side] = id;
    choose(next);
    edit(null);
  };
  useLayoutEffect(() => {
    if (editing === null && restore.current === null) return;
    const node = editing !== null ? back.current : triggers.current[restore.current!];
    restore.current = editing;
    node?.focus({ preventScroll: true });
    node?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [editing]);

  if (editing !== null) return <div className="vh-picker" onKeyDown={event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      edit(null);
    }
  }}>
    <button className="vh-back" type="button" ref={back} onClick={() => edit(null)}>
      <ArrowLeft size={17} aria-hidden/>Back to comparison
    </button>
    <strong>Choose {group} {letters[editing]}</strong>
    <p>{unit} · 2025{city === 'nairobi' && ' provisional'}</p>
    <div className="vh-list">
      {sites.map(({ name, area }, id) => {
        const side = pair.indexOf(id);
        return <button type="button" data-side={letters[side]} key={name}
          aria-pressed={editing === side} onClick={() => focusChoice(editing, id)}>
          <span>{name}<small>{area}{side >= 0 && (side === editing ?
            ' · Current ' + letters[side] : ' · Swap with ' + letters[side])}</small></span>
          <b>{format(history[id][last])}</b>
        </button>;
      })}
    </div>
  </div>;

  return <>
    {measures.length > 1 && <div className="mu-tabs" role="group" aria-label={'Compare ' + group + ' figures'}>
      {measures.map(({ label }, i) => <button key={label} type="button"
        onClick={() => select(i)} aria-pressed={index === i}>{label}</button>)}
    </div>}
    <div className="vh-body">
      <div>
        <h5 aria-live="polite">{unit} · 2025{city === 'nairobi' && ' provisional'}</h5>
        <div className="vh-pair">
          {pair.map((id, i) => {
            const site = sites[id], rows = history[id], change = movement(rows);
            return <button key={letters[i]} type="button" data-side={letters[i]}
              ref={node => { triggers.current[i] = node; }} onClick={() => edit(i)}
              aria-label={'Change ' + group + ' ' + letters[i] + ', ' + site.name + ', ' + site.area +
                '. ' + format(rows[last]) + ' · ' + unit + (change ? ', ' + change + ' vs 2024' : '')}>
              <span className="vh-label"><b>{letters[i]}</b><Repeat2 size={15} aria-hidden/>Change</span>
              <span>{site.name}<small>{site.area}</small></span>
              <strong>{format(rows[last])}</strong>
              {change && <small>{change} vs 2024</small>}
            </button>;
          })}
        </div>
        <p>{note}</p>
        {city === 'ho-chi-minh-city' && pair.includes(2) && index !== 1 &&
          <p className="vh-caveat">For 2024 the Fine Arts Museum lists 120,867 full-price and 36,133 half-price visits on page 14.
            They sum to 157,000. The summary on page 3 gives 156,000.</p>}
        {city === 'ho-chi-minh-city' && pair.includes(3) && index === 1 &&
          <p className="vh-caveat">War Remnants Museum · The signed report lists 48,600 million VND in 2025.
            This agrees with its total across seven sites. A city draft lists 48,006 million.</p>}
      </div>
      <table aria-label={unit + ' by year'}>
        <caption>{unit} · Both columns use the same scale</caption>
        <thead><tr><th scope="col">Year</th>{pair.map((id, i) =>
          <th key={id} scope="col" data-side={letters[i]} aria-label={letters[i] + ' · ' + sites[id].name}>
            <b>{letters[i]}</b> {sites[id].name}
          </th>)}</tr></thead>
        <tbody>{years.map((year, i) => <tr key={year}><th scope="row">{year}</th>
          {pair.map((id, side) => {
            const count = history[id][i];
            return <td key={id} data-side={letters[side]} aria-label={count === null ? 'No published count' : undefined}>
              {format(count)}
              <span className="mu-track" aria-hidden>
                {count !== null && <i style={{ width: count / top * 100 + '%' }}/>}
              </span>
            </td>;
          })}</tr>)}</tbody>
      </table>
    </div>
    <p>{context}</p>
    <div className="vh-links">
      {sources.map(([label, url]) => <a key={url} href={url}>{label}</a>)}
    </div>
  </>;
}

// Keep the two venues while switching from Visits to Spending. Switching
// guide pins remounts this component and restores the matching defaults.
export default function VenueHistory({ city, selected, spending }: HistoryProps) {
  const [pair, choose] = useState<Choices>(() => startingPair(city, selected));
  return <div className="vh">
    <Chart city={city} spending={spending} key={String(spending)} pair={pair} choose={choose}/>
  </div>;
}
