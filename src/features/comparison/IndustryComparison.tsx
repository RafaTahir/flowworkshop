import { useMemo, useRef, useState } from 'react';
import { ChevronDown, Download } from 'lucide-react';
import { downloadText } from '../../lib/downloadText';
import { NYC_CHECKED_ON, NYC_SECTORS, NYC_SOURCES } from '../nyc';
import SpeakAnswer from '../voice/SpeakAnswer';
import { resolveSpokenChoice } from '../entry/selection';
import {
  boroughValue, comparisonContent, comparisonDownload, comparisonHref, comparisonPair,
  coverage, dataSources, differentCohorts, disclosure, measures, totalValue, type Measure,
} from './comparison';
import './comparison.css';

type Side = 'left' | 'right';
const sides: readonly Side[] = ['left', 'right'];
const metricChoices = Object.keys(measures) as Measure[];
const sectorChoices = NYC_SECTORS.map(sector => ({ id: sector.code, label: sector.title }));

export default function IndustryComparison({ route }: { route: string }) {
  const pair = useMemo(() => comparisonPair(route), [route]);
  const data = useMemo(() => comparisonContent(pair), [pair]);
  const [chooser, setChooser] = useState<Side | null>(null);
  const [feedback, setFeedback] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const triggers = useRef<Partial<Record<Side, HTMLButtonElement | null>>>({});
  const { left, right, measure } = data;

  function closeChooser() {
    if (chooser) triggers.current[chooser]?.focus();
    setChooser(null);
    setSuggestions([]);
  }

  function changeMeasure(value: Measure) {
    closeChooser(); setFeedback(''); window.location.hash = comparisonHref({ ...pair, measure: value });
  }

  function download() {
    try {
      downloadText('flow-nyc-' + pair.left + '-vs-' + pair.right + '-' + measure + '.txt', comparisonDownload(data, window.location.href));
      setFeedback('The comparison is ready to download.');
    } catch { setFeedback('The download could not start. Try again.'); }
  }

  return <article className="fe-wrap fe-page flow-comparison">
    <a className="fe-back" href="#/nyc/industries">‹ New York industries</a>
    <div className="fe-intro"><div><h1>Compare NYC industries</h1>
      <p className="fe-lede">Compare payroll activity across the five boroughs, then choose a question to test with buyers.</p></div>
      <button className="fe-button fe-ink" type="button" onClick={download}><Download size={17} aria-hidden="true"/>Download comparison</button>
    </div>
    <p role="status" className="fe-feedback">{feedback}</p>
    <div className="flow-compare-selectors">
      {sides.map(side => <button type="button" key={side} className="flow-compare-selector"
        ref={node => { triggers.current[side] = node; }} aria-expanded={chooser === side}
        aria-controls={chooser === side ? 'comparison-choices' : undefined}
        onClick={() => { setSuggestions([]); setFeedback(''); setChooser(current => current === side ? null : side); }}>
        <span>{side === 'left' ? 'First industry' : 'Second industry'}</span>
        <strong>{data[side].brief.title}</strong><small>NAICS {pair[side]} · {data[side].brief.cohort}</small>
        <ChevronDown size={18} aria-hidden="true"/>
      </button>)}
    </div>
    {chooser && <section id="comparison-choices" className="flow-compare-choices" aria-label={'Choose the ' + (chooser === 'left' ? 'first' : 'second') + ' industry'}
      onKeyDown={event => { if (event.key === 'Escape') closeChooser(); }}>
      <button className="fe-small-link" type="button" onClick={closeChooser}>Close choices</button>
      <SpeakAnswer label="Speak an industry" onAnswer={text => {
        const other = pair[chooser === 'left' ? 'right' : 'left'];
        const result = resolveSpokenChoice(text, sectorChoices);
        const matching = result.choices.filter(choice => choice.id !== other);
        const exact = NYC_SECTORS.find(sector => result.certain && matching[0]?.id === sector.code);
        if (exact) {
          closeChooser(); setFeedback(''); window.location.hash = comparisonHref({ ...pair, [chooser]: exact.code });
        } else {
          setSuggestions(matching.map(choice => choice.id));
          setFeedback(matching.length ? 'Tap the industry you meant.' : result.choices.length ? 'That industry is already in the comparison. Choose a different industry.' : 'No listed industry matched. Choose a tile or try speaking again.');
        }
      }}/>
      {suggestions.length > 0 && <button type="button" className="fe-small-link" onClick={() => { setSuggestions([]); setFeedback(''); }}>Show all choices</button>}
      <div>{NYC_SECTORS.filter(sector => sector.code !== pair[chooser === 'left' ? 'right' : 'left'] && (!suggestions.length || suggestions.includes(sector.code))).map(sector =>
        <a key={sector.code} href={comparisonHref({ ...pair, [chooser]: sector.code })}
          aria-current={pair[chooser] === sector.code ? 'true' : undefined} onClick={event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            closeChooser();
            setFeedback('');
          }}>{sector.title}<small>NAICS {sector.code}</small></a>
      )}</div>
    </section>}

    <section aria-labelledby="comparison-boroughs">
      <h2 id="comparison-boroughs">Payroll activity by borough</h2>
      <div className="flow-compare-measures" role="group" aria-label="Measure to compare">
        {metricChoices.map(value => <button type="button" key={value} aria-pressed={value === measure} onClick={() => changeMeasure(value)}>{measures[value].label}</button>)}
        <SpeakAnswer label="Speak a measure" onAnswer={text => {
          const result = resolveSpokenChoice(text, metricChoices.map(id => ({ id, label: measures[id].label })));
          const selected = metricChoices.find(id => result.choices.length === 1 && result.choices[0].id === id);
          if (selected) changeMeasure(selected);
          else setFeedback('Choose establishments, jobs or annual wages.');
        }}/>
      </div>
      <p className="flow-compare-period">{measures[measure].unit} · {measures[measure].period} · <a href={NYC_SOURCES.qcew.url} target="_blank" rel="noreferrer">BLS Quarterly Census of Employment and Wages</a></p>
      {left.brief.cohort !== right.brief.cohort && <p className="fe-status">{differentCohorts}</p>}
      <table className="flow-compare-table">
        <caption className="sr-only">{measures[measure].label} by borough for {left.brief.title} and {right.brief.title}</caption>
        <thead><tr><th scope="col">Borough</th>{sides.map(side => <th scope="col" key={side}>{data[side].brief.title}<small>NAICS {pair[side]}</small></th>)}</tr></thead>
        <tbody>{left.brief.rows.map((row, index) => <tr key={row.borough.id}>
          <th scope="row"><a href={row.url} target="_blank" rel="noreferrer" aria-label={row.borough.name + ' BLS data'}>{row.borough.name}</a></th>
          <td>{boroughValue(row, measure)}</td><td>{boroughValue(right.brief.rows[index], measure)}</td>
        </tr>)}</tbody>
        <tfoot><tr><th scope="row">Five boroughs</th>{sides.map(side => <td key={side}>{totalValue(data[side].brief, measure)}</td>)}</tr></tfoot>
      </table>
      <p className="flow-compare-note">{coverage}</p>
      <details className="fe-disclosure"><summary>Coverage, withheld values and sources</summary>
        <p>{disclosure}</p><p>Source checked {NYC_CHECKED_ON}.</p>
        <ul>{dataSources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.publisher} · {source.title}</a></li>)}</ul>
      </details>
    </section>

    <section aria-labelledby="comparison-questions"><h2 id="comparison-questions">What to ask buyers</h2>
      <div className="flow-compare-interviews">{sides.map(side => <section key={side}>
        <h3>{data[side].brief.title}</h3><p>{data[side].question}</p>
        <div><a href={data[side].evidence} aria-label={'Sector evidence for ' + data[side].brief.title}>Sector evidence</a>
          <a href={data[side].plan} aria-label={'90-day action plan for ' + data[side].brief.title}>90-day action plan</a></div>
      </section>)}</div>
    </section>
  </article>;
}
