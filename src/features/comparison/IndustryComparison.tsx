import { useEffect, useMemo, useRef, useState, type Ref } from 'react';
import { ChevronDown, Download } from 'lucide-react';
import { downloadReportPdf } from '../../lib/textReportPdf';
import { NYC_CHECKED_ON, NYC_SECTORS, NYC_SOURCES } from '../nyc';
import { NYC_SECTOR_NAMES, type NYCSectorCode } from '../nyc/sectorNames';
import SpeakAnswer from '../voice/SpeakAnswer';
import { resolveSpokenChoice } from '../entry/selection';
import {
  boroughValue, comparisonContent, comparisonDownload, comparisonHref, comparisonPair,
  coverage, dataSources, differentCohorts, disclosure, measures, totalValue, type Measure,
} from './comparison';
import { comparisonStartingSector } from './comparisonRoute';
import './comparison.css';

type Side = 'left' | 'right';
const sides: readonly Side[] = ['left', 'right'];
const metricChoices = Object.keys(measures) as Measure[];
const sectorChoices = NYC_SECTORS.map(sector => ({ id: sector.code, label: sector.title }));

function IndustryChoices({ side, excluded, selected, href, onClose, onFeedback }: {
  side: Side;
  excluded: NYCSectorCode;
  selected?: NYCSectorCode;
  href: (sector: NYCSectorCode) => string;
  onClose?: () => void;
  onFeedback: (message: string) => void;
}) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  return <section id="comparison-choices" className="flow-compare-choices" aria-label={'Choose the ' + (side === 'left' ? 'first' : 'second') + ' industry'}
    onKeyDown={event => { if (event.key === 'Escape') onClose?.(); }}>
    {onClose && <button className="fe-small-link" type="button" onClick={onClose}>Close choices</button>}
    <SpeakAnswer label="Speak an industry" onAnswer={text => {
      const result = resolveSpokenChoice(text, sectorChoices);
      const matching = result.choices.filter(choice => choice.id !== excluded);
      const exact = NYC_SECTORS.find(sector => result.certain && matching[0]?.id === sector.code);
      if (exact) {
        onClose?.();
        onFeedback('');
        window.location.hash = href(exact.code);
      } else {
        setSuggestions(matching.map(choice => choice.id));
        onFeedback(matching.length ? 'Tap the industry you meant.' : result.choices.length ? 'That industry is already in the comparison. Choose a different industry.' : 'No listed industry matched. Choose a tile or try speaking again.');
      }
    }}/>
    {suggestions.length > 0 && <button type="button" className="fe-small-link" onClick={() => { setSuggestions([]); onFeedback(''); }}>Show all choices</button>}
    <div>{NYC_SECTORS.filter(sector => sector.code !== excluded && (!suggestions.length || suggestions.includes(sector.code))).map(sector =>
      <a key={sector.code} href={href(sector.code)} aria-current={selected === sector.code ? 'true' : undefined} onClick={event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        onClose?.();
        onFeedback('');
      }}>{sector.title}<small>NAICS {sector.code}</small></a>
    )}</div>
  </section>;
}

export default function IndustryComparison({ route }: { route: string }) {
  const startingSector = comparisonStartingSector(route);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStart = useRef<NYCSectorCode | null>(null);

  useEffect(() => {
    if (previousStart.current === startingSector) return;
    const frame = requestAnimationFrame(() => {
      previousStart.current = startingSector;
      heading.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [startingSector]);

  return startingSector
    ? <StartingIndustryComparison key={startingSector} sector={startingSector} heading={heading}/>
    : <CompleteIndustryComparison route={route} heading={heading}/>;
}

function StartingIndustryComparison({ sector, heading }: { sector: NYCSectorCode; heading: Ref<HTMLHeadingElement> }) {
  const [feedback, setFeedback] = useState('');
  const title = NYC_SECTOR_NAMES[sector];
  return <article className="fe-wrap fe-page flow-comparison">
    <a className="fe-back" href={'/nyc/industries/' + sector}>‹ {title} evidence</a>
    <h1 ref={heading} tabIndex={-1}>Choose a second industry</h1>
    <p className="fe-lede">Compare with {title} using payroll data across the five boroughs.</p>
    <p role="status" className="fe-feedback">{feedback}</p>
    <IndustryChoices side="right" excluded={sector}
      href={right => comparisonHref({ left: sector, right, measure: 'establishments' })} onFeedback={setFeedback}/>
  </article>;
}

function CompleteIndustryComparison({ route, heading }: { route: string; heading: Ref<HTMLHeadingElement> }) {
  const pair = useMemo(() => comparisonPair(route), [route]);
  const data = useMemo(() => comparisonContent(pair), [pair]);
  const [chooser, setChooser] = useState<Side | null>(null);
  const [feedback, setFeedback] = useState('');
  const triggers = useRef<Partial<Record<Side, HTMLButtonElement | null>>>({});
  const { left, right, measure } = data;

  function closeChooser() {
    if (chooser) triggers.current[chooser]?.focus();
    setChooser(null);
  }

  function changeMeasure(value: Measure) {
    closeChooser(); setFeedback(''); window.location.hash = comparisonHref({ ...pair, measure: value });
  }

  async function download() {
    try {
      await downloadReportPdf('flow-nyc-' + pair.left + '-vs-' + pair.right + '-' + measure + '.pdf', {
        title: left.brief.title + ' and ' + right.brief.title, subtitle: measures[measure].period, lines: comparisonDownload(data, window.location.href),
        table: { title: measures[measure].unit, columns: ['Borough', left.brief.title, right.brief.title], rows: left.brief.rows.map((row,i) => [row.borough.name, boroughValue(row,measure), boroughValue(right.brief.rows[i],measure)]) },
      });
      setFeedback('The comparison is ready to download.');
    } catch { setFeedback('The download could not start. Try again.'); }
  }

  async function downloadExcel() {
    try {
      const { downloadSelectionWorkbook } = await import('../../lib/selectionWorkbook');
      await downloadSelectionWorkbook('flow-nyc-' + pair.left + '-vs-' + pair.right + '-' + measure + '.xlsx', {
        title: left.brief.title + ' and ' + right.brief.title,
        subtitle: measures[measure].period,
        sheets: [{
          name: 'Borough comparison', description: measures[measure].unit + '. ' + coverage, widths: [24, 34, 34, 38, 38, 44],
          columns: ['Borough', left.brief.title, right.brief.title, 'First industry source', 'Second industry source', 'Your notes'],
          editableColumns: [5], rows: left.brief.rows.map((row, i) => {
            const other = right.brief.rows[i];
            return [row.borough.name, row[measure] ?? boroughValue(row, measure), other[measure] ?? boroughValue(other, measure),
              { text: row.borough.name + ' source', hyperlink: row.url }, { text: other.borough.name + ' source', hyperlink: other.url }, null];
          }),
        }],
      });
      setFeedback('Your Excel comparison is ready.');
    } catch { setFeedback('The workbook could not download. Try again.'); }
  }

  return <article className="fe-wrap fe-page flow-comparison">
    <a className="fe-back" href="/nyc/industries">‹ New York industries</a>
    <div className="fe-intro"><div><h1 ref={heading} tabIndex={-1}>Compare NYC industries</h1>
      <p className="fe-lede">Compare payroll activity across the five boroughs, then choose a question to test with buyers.</p></div>
      <button className="fe-button fe-ink" type="button" onClick={download}><Download size={17} aria-hidden="true"/>Download comparison (PDF)</button>
      <button className="fe-button" type="button" onClick={downloadExcel}>Download data (.xlsx)</button>
    </div>
    <p role="status" className="fe-feedback">{feedback}</p>
    <div className="flow-compare-selectors">
      {sides.map(side => <button type="button" key={side} className="flow-compare-selector"
        ref={node => { triggers.current[side] = node; }} aria-expanded={chooser === side}
        aria-controls={chooser === side ? 'comparison-choices' : undefined}
        onClick={() => { setFeedback(''); setChooser(current => current === side ? null : side); }}>
        <span>{side === 'left' ? 'First industry' : 'Second industry'}</span>
        <strong>{data[side].brief.title}</strong><small>NAICS {pair[side]} · {data[side].brief.cohort}</small>
        <ChevronDown size={18} aria-hidden="true"/>
      </button>)}
    </div>
    {chooser && <IndustryChoices key={chooser} side={chooser} excluded={pair[chooser === 'left' ? 'right' : 'left']}
      selected={pair[chooser]} href={sector => comparisonHref({ ...pair, [chooser]: sector })}
      onClose={closeChooser} onFeedback={setFeedback}/>}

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
