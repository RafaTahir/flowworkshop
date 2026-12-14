import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Download } from 'lucide-react';
import { downloadText } from '../../lib/downloadText';
import { downloadPaidPilotPdf } from './pilotExports';
import { downloadPaidPilotWorkbook } from './pilotWorkbooks';
import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute';
import { boroughInvestingPlanPath } from '../entry/boroughInvestingRoute';
import { boroughPlanTitle } from '../entry/planBookmarks';
import { collectionLocation, screeningPilotPath } from './screeningPilotRoute';
import { TileDate, TileNumber, TileSelect, type NumberKeypad } from '../voice/AnswerTiles';
import { numericTileValue } from '../voice/spokenValues';
import { paidPilotCollectionNote, paidPilotExcel, paidPilotPaymentNote, paidPilotPaymentSource, paidPilotRoute, paidPilotSheetPdf } from './paidPilotGuide';
import { PaidPilotTerms } from './PaidPilotTerms';
import { hasPrice, paidPilotValue, paidValueKeys, paidValueLabels, paidValueNote, paidValueTitle, showPaidValue } from './paidPilotValue';
import { PilotLocationPicker } from './PilotLocationPicker';
import { openPaidPilotSession, savePaidPilotSession } from './paidPilotSession';
import {
  blankPaidPilotResults, formatPaidPilotResults, hasPaidPilotObservations, paidPilotArms, paidPilotChannels, paidPilotFields,
  paidPilotIssue, paidPilotMethods, paidPilotMetrics, paidPilotProblem, paidPilotReading, paidPilotToday,
  type PaidPilotArm, type PaidPilotCohort, type PaidPilotKey, type PaidPilotResults,
} from './paidPilotResults';
import '../voice/answers.css';
import './paidPilotResults.css';

const measures = [
  { id: 'conversion', label: 'First payments', fields: ['qualified', 'paid'], instruction: 'Count each qualified person offered this price once. Count a subscriber when their first payment completes.' },
  { id: 'acquisition', label: 'Acquisition cost', fields: ['spend', 'paid'], instruction: 'Use this group’s acquisition spend and the same first-month paying subscribers counted under First payments.' },
  { id: 'renewal', label: 'Month-two renewals', fields: ['eligible', 'renewed'], instruction: 'Count only subscribers whose second payment was due by your observation date. Then count how many of those payments completed.' },
] as const;

function amountField(key: PaidPilotKey) {
  return paidPilotFields.find(field => field.key === key)!;
}

function amountLimits(key: PaidPilotKey) {
  const count = amountField(key).unit === 'count';
  return { min: '0', max: '1000000000', step: count ? '1' : '0.01', quantity: count ? 'count' : 'usd' } as const;
}

function amountId(key: PaidPilotKey) {
  return 'pp-amount-' + key;
}

function NumberTile({ fieldKey, value, onChoose, keypad, problem }: {
  fieldKey: PaidPilotKey; value?: number; onChoose: (value: number | undefined) => void; keypad: NumberKeypad; problem?: string;
}) {
  const field = amountField(fieldKey);
  const problemId = problem ? amountId(fieldKey) + '-problem' : undefined;
  return <div className="pp-field">
    {value !== undefined && <span className="pp-field-name">{field.label}</span>}
    {problem && <p className="pp-error" id={problemId} role="alert">{problem}</p>}
    <TileNumber id={amountId(fieldKey)} label={field.label} value={String(value ?? '')} {...amountLimits(fieldKey)}
      keypad={keypad} describedBy={problemId} localOnly
      onChoose={raw => onChoose(raw === '' ? undefined : Number(raw))}/>
  </div>;
}

function CohortComparison({ results }: { results: PaidPilotResults }) {
  const a = paidPilotMetrics(results.A);
  const b = paidPilotMetrics(results.B);
  const details = [
    { label: 'Acquisition channel', read: (cohort: PaidPilotCohort) => cohort.channel },
    { label: 'Monthly subscription price', read: (cohort: PaidPilotCohort) => cohort.price === undefined ? undefined : cohort.price.toLocaleString('en-US', { style: 'currency', currency: 'USD' }) },
    { label: 'Observed through', read: (cohort: PaidPilotCohort) => cohort.observedOn },
  ];
  return <table className="pp-table" aria-label="Paid pilot measures by cohort">
    <thead><tr><th scope="col">Measure</th>{paidPilotArms.map(arm => <th scope="col" key={arm}>Cohort {arm}</th>)}</tr></thead>
    <tbody>{a.map((metric, index) => <tr key={metric.id}>
      <th scope="row">{metric.name}</th>
      {[metric, b[index]].map((row, column) => <td key={column}>
        <strong>{row.value}</strong>
        {row.unit === '%' && row.actual !== null && <span className="pp-rate" aria-hidden="true">
          <span style={{ width: row.actual + '%' }}/>
        </span>}
        {(row.numerator.value !== null || row.denominator.value !== null) && <small>{row.detail}</small>}
      </td>)}
    </tr>)}
    {details.filter(detail => paidPilotArms.some(arm => detail.read(results[arm]) !== undefined)).map(detail =>
      <tr key={detail.label}><th scope="row">{detail.label}</th>
        {paidPilotArms.map(arm => <td key={arm}>{detail.read(results[arm]) ?? 'Unknown'}</td>)}
      </tr>)}</tbody>
  </table>;
}

function SubscriptionValue({ results }: { results: PaidPilotResults }) {
  if (!hasPrice(results)) return null;
  const values = paidPilotArms.map(arm => paidPilotValue(results[arm]));
  const needsReview = values.some(value => value.first === 'Check inputs');
  const peak = Math.max(0, ...values.flatMap(({ first, second }) =>
    [first, second].map(value => typeof value === 'number' ? value : 0)));
  return <section className="pp-value">
    <h3 id="pp-value-title">{paidValueTitle}</h3>
    <p id="pp-value-note">{paidValueNote}</p>
    <table className="pp-table" aria-labelledby="pp-value-title" aria-describedby="pp-value-note">
      <thead><tr><th scope="col">Estimate</th>{paidPilotArms.map(arm => <th scope="col" key={arm}>Cohort {arm}</th>)}</tr></thead>
      <tbody>{paidValueKeys.map(key => <tr key={key}>
        <th scope="row">{paidValueLabels[key]}</th>
        {values.map((row, i) => {
          const value = row[key];
          return <td key={i}>
            {typeof value === 'number' ? <strong>{showPaidValue(value)}</strong> : value}
            {key !== 'afterSpend' && typeof value === 'number' && peak > 0 &&
              <span className="pp-rate" aria-hidden="true"><span style={{ width: 100 * value / peak + '%' }}/></span>}
          </td>;
        })}
      </tr>)}</tbody>
    </table>
    {needsReview && <p className="pp-error">Check the price and payment counts. A paid subscription needs a positive price. Large totals may exceed the workbook limit.</p>}
    {values.some((v, i) => results[paidPilotArms[i]].price !== undefined && v.afterSpend === 'Unknown') &&
      <p>To see a total, record first payments, renewals and acquisition spend for that cohort. Leave unobserved amounts blank.</p>}
  </section>;
}

export default function PaidPilotPage({ borough }: { borough?: AtlasBoroughId }) {
  const route = paidPilotRoute(borough);
  const template = paidPilotExcel(borough);
  const templatePdf = paidPilotSheetPdf(borough);
  const [session, setSession] = useState(() => openPaidPilotSession(borough));
  const [arm, setArm] = useState<PaidPilotArm>('A');
  const [measureIndex, setMeasureIndex] = useState(0);
  const [draft, setDraft] = useState<Partial<Record<PaidPilotKey, number | undefined>>>({});
  const [keypads, setKeypads] = useState<Partial<Record<PaidPilotKey, { text: string; voiceActive: boolean }>>>({});
  const [problem, setProblem] = useState<{ message: string; field?: PaidPilotKey } | null>(null);
  const [detailProblem, setDetailProblem] = useState('');
  const [message, setMessage] = useState('');
  const [editMessage, setEditMessage] = useState('');
  const [copy, setCopy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [editorVersion, setEditorVersion] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const comparisonHeading = useRef<HTMLHeadingElement>(null);
  const resetTrigger = useRef<HTMLButtonElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  const wasClearing = useRef(false);
  const output = useRef<HTMLTextAreaElement>(null);
  const errorNotice = useRef<HTMLParagraphElement>(null);
  const details = useRef<HTMLDetailsElement>(null);
  const measure = measures[measureIndex];
  const cohort = session.results[arm];
  const edited = { ...cohort, ...draft };
  const amountFields = [...measure.fields, 'price'] as const;
  const dirty = amountFields.some(key => edited[key] !== cohort[key] || Boolean(keypads[key]?.text));
  const voiceField = amountFields.find(key => keypads[key]?.voiceActive);
  const unsaved = dirty || voiceField !== undefined;
  const observed = hasPaidPilotObservations(session.results);
  const reading = paidPilotReading(session.results);

  useEffect(() => {
    if (copy) { output.current?.focus(); output.current?.select(); }
  }, [copy]);
  useEffect(() => {
    if (clearing) keep.current?.focus();
    else if (wasClearing.current) (resetTrigger.current ?? heading.current)?.focus();
    wasClearing.current = clearing;
  }, [clearing]);
  useEffect(() => {
    if (!unsaved) return;
    const leave = (event: Event) => { if (!window.confirm('Leave without saving this measure?')) event.preventDefault(); };
    const unload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('flow:before-navigate', leave);
    window.addEventListener('beforeunload', unload);
    return () => {
      window.removeEventListener('flow:before-navigate', leave);
      window.removeEventListener('beforeunload', unload);
    };
  }, [unsaved]);

  function record(results: PaidPilotResults) {
    const next = savePaidPilotSession(session, results);
    setSession(next); setCopy(false);
    return next;
  }

  function keypadFor(key: PaidPilotKey): NumberKeypad {
    return {
      draft: keypads[key]?.text ?? null,
      onDraftChange(text) {
        setKeypads(previous => {
          const next = { ...previous };
          if (text === null) delete next[key];
          else next[key] = { text, voiceActive: previous[key]?.voiceActive ?? false };
          return next;
        });
        setProblem(null);
        if (text !== null) { setEditMessage(''); setMessage(''); setCopy(false); }
      },
      onVoiceActivityChange(voiceActive) {
        if (keypads[key]?.voiceActive === voiceActive) return;
        setKeypads(previous => {
          const entry = previous[key];
          if (!entry || entry.voiceActive === voiceActive) return previous;
          return { ...previous, [key]: { ...entry, voiceActive } };
        });
      },
    };
  }

  function showMeasureProblem(message: string, field?: PaidPilotKey) {
    setProblem({ message, field }); setEditMessage(''); setMessage(''); setCopy(false);
    if (field === 'price' && details.current) details.current.open = true;
    requestAnimationFrame(() => {
      const input = field === undefined ? null : document.getElementById(amountId(field));
      (input ?? errorNotice.current)?.focus();
    });
  }

  function saveMeasure(announce = true): PaidPilotResults | null {
    if (voiceField !== undefined) {
      showMeasureProblem(`Confirm or cancel the spoken amount for ${amountField(voiceField).label} before continuing.`, voiceField);
      return null;
    }

    const proposed = { ...edited };
    for (const key of amountFields) {
      const text = keypads[key]?.text;
      if (!text) continue;
      const number = text.endsWith('.') ? null : numericTileValue(text, amountLimits(key));
      if (number === null) {
        const field = amountField(key);
        const range = field.unit === 'count' ? 'a whole number from 0 to 1,000,000,000' : 'a complete amount from $0 to $1,000,000,000';
        showMeasureProblem(`Enter ${range} for ${field.label}, or cancel the amount.`, key);
        return null;
      }
      proposed[key] = number;
    }

    const changed = amountFields.filter(key => proposed[key] !== cohort[key]);
    const issue = paidPilotIssue(proposed);
    if (issue) {
      const field = issue.field !== undefined && changed.includes(issue.field) ? issue.field : changed[0];
      showMeasureProblem(issue.message, field);
      return null;
    }

    setKeypads({}); setDraft({}); setProblem(null);
    if (!changed.length) {
      if (announce) setEditMessage('No changes to save.');
      return session.results;
    }

    const next = record({ ...session.results, [arm]: proposed });
    if (announce) setEditMessage(`${measure.label} ${next.storage === 'tab' ? 'saved' : 'updated in memory'} for Cohort ${arm}.`);
    return next.results;
  }
  function selectMeasure(nextArm: PaidPilotArm, nextMeasure: number) {
    setArm(nextArm); setMeasureIndex(nextMeasure);
    setProblem(null); setDetailProblem(''); setMessage(''); setEditMessage(''); setCopy(false);
  }
  function choose(nextArm: PaidPilotArm, nextMeasure: number) {
    if ((nextArm !== arm || nextMeasure !== measureIndex) && saveMeasure(false)) selectMeasure(nextArm, nextMeasure);
  }
  function focusComparison() {
    comparisonHeading.current?.focus({ preventScroll: true });
    comparisonHeading.current?.scrollIntoView({ block: 'start' });
  }
  function viewComparison() {
    if (saveMeasure(false)) focusComparison();
  }
  function enterNextObservation() {
    const saved = saveMeasure(false);
    if (!saved) return;
    const next = paidPilotReading(saved).next;
    if (!next) { focusComparison(); return; }
    selectMeasure(next.arm, measures.findIndex(item => item.id === next.metric));
    requestAnimationFrame(() => document.getElementById(amountId(next.field))?.focus());
  }
  function enterPrice(nextArm: PaidPilotArm) {
    if (!saveMeasure(false)) return;
    selectMeasure(nextArm, measureIndex);
    requestAnimationFrame(() => {
      if (details.current) details.current.open = true;
      document.getElementById(amountId('price'))?.focus();
    });
  }
  function saveDetail(change: Partial<PaidPilotCohort>) {
    const next = { ...cohort, ...change };
    const issue = paidPilotProblem(next);
    if (issue) { setDetailProblem(issue); return; }
    const saved = record({ ...session.results, [arm]: next });
    setDetailProblem(''); setEditMessage(saved.storage === 'tab' ? 'Cohort details saved.' : 'Cohort details updated in memory.');
  }
  async function download(format: 'pdf' | 'xlsx' | 'text') {
    const results = saveMeasure(false);
    if (!results) return;
    setExporting(true);
    try {
      if (format === 'pdf') await downloadPaidPilotPdf(route.resultFilename, results, borough);
      else if (format === 'xlsx') await downloadPaidPilotWorkbook(route.resultFilename, results, borough);
      else downloadText(route.resultFilename, formatPaidPilotResults(results, undefined, borough));
      setCopy(false); setMessage('Comparison sent to downloads.');
    } catch {
      setCopy(true); setMessage('Copy the comparison below to keep your results.');
    } finally {
      setExporting(false);
    }
  }
  function clear() {
    const next = savePaidPilotSession(session, blankPaidPilotResults(), true);
    setSession(next); setKeypads({}); setDraft({}); setArm('A'); setMeasureIndex(0); setEditorVersion(version => version + 1);
    setClearing(false); setCopy(false); setProblem(null); setDetailProblem(''); setEditMessage('');
    setMessage(next.storage === 'tab' ? 'Results cleared from this tab.' : 'Results cleared in memory. Retry saving to clear the stored copy.');
  }

  return <article className="fe-wrap fe-page pp-page">
    <a href={screeningPilotPath(borough)} className="fe-back">‹ Back to the screening test</a>
    <p className="fs-location" id="pp-location">{collectionLocation(borough)}</p>
    <h1 ref={heading} tabIndex={-1} aria-describedby="pp-location">Compare paid pilots</h1>
    <p className="fe-lede">Tap or speak totals for two groups offered a subscription. See how many paid, what it cost to gain a subscriber and how many renewed. Download the comparison to keep it.</p>
    <PilotLocationPicker kind="paid" borough={borough}/>
    <section className="pp-editor" aria-label="Enter cohort observations">
      <div className="pp-choices" role="group" aria-label="Choose a cohort">{paidPilotArms.map(item =>
        <button type="button" key={item} aria-pressed={arm === item} onClick={() => choose(item, measureIndex)}>Cohort {item}</button>
      )}</div>
      <div className="pp-choices pp-measures" role="group" aria-label="Choose a measure">{measures.map((item, index) =>
        <button type="button" key={item.label} aria-pressed={measureIndex === index} onClick={() => choose(arm, index)}>{item.label}</button>
      )}</div>
      <div key={`${arm}-${measureIndex}-${editorVersion}`} className="pp-inputs">
        <p>{measure.instruction} Leave unobserved totals blank.</p>
        <div className="pp-pair" role="group" aria-label={`Cohort ${arm}, ${measure.label}`}>{measure.fields.map(key => <NumberTile key={key} fieldKey={key} value={edited[key]} keypad={keypadFor(key)}
          problem={problem?.field === key ? problem.message : undefined} onChoose={value => {
            setDraft(previous => ({ ...previous, [key]: value })); setProblem(null); setCopy(false); setMessage(''); setEditMessage('');
          }}/>)}</div>
        {problem && problem.field === undefined && <p className="pp-error" ref={errorNotice} tabIndex={-1} role="alert">{problem.message}</p>}
        <div className="pp-actions">
          <button className="fe-button fe-ink" type="button" onClick={() => saveMeasure()}>Save measure</button>
          {observed && !unsaved && reading.next && <button className="fe-button" type="button" onClick={enterNextObservation}>{reading.next.label}<ArrowRight size={16} aria-hidden="true"/></button>}
          {dirty && <button className="fe-button" type="button" onClick={() => { setKeypads({}); setDraft({}); setProblem(null); setEditMessage('Unsaved changes discarded.'); }}>Discard changes</button>}
          <button className="fe-small-link pp-view" type="button" onClick={viewComparison}>View comparison</button>
        </div>
      </div>
      <p className="pp-feedback" role="status">{editMessage}</p>
      <details key={`${arm}-${editorVersion}`} ref={details} className="pp-cohort-details"><summary>Cohort details</summary>
        <p>Optionally record this group’s channel, actual monthly price and last observation date.</p>
        <div className="pp-detail-field"><strong>Acquisition channel</strong>
          <TileSelect localOnly label="Acquisition channel" value={cohort.channel ?? ''} onChoose={value => {
            saveDetail({ channel: paidPilotChannels.find(channel => channel === value) });
          }}>
            <option value="">No channel recorded</option>
            {paidPilotChannels.filter(channel => channel !== 'Unassigned').map(channel => <option key={channel}>{channel}</option>)}
          </TileSelect>
        </div>
        <NumberTile fieldKey="price" value={cohort.price} keypad={keypadFor('price')}
          problem={problem?.field === 'price' ? problem.message : undefined} onChoose={price => saveDetail({ price })}/>
        <div className="pp-detail-field"><strong>Observed through</strong>
          <TileDate localOnly label="Observed through" value={cohort.observedOn ?? ''} max={paidPilotToday()} onChoose={value => saveDetail({ observedOn: value || undefined })}/>
          {cohort.observedOn && <button className="fe-small-link" type="button" onClick={() => saveDetail({ observedOn: undefined })}>Clear date</button>}
        </div>
        {detailProblem && <p className="pp-error" role="alert">{detailProblem}</p>}
      </details>
    </section>

    <section aria-labelledby="pp-comparison">
      <h2 ref={comparisonHeading} tabIndex={-1} id="pp-comparison">Cohort comparison</h2>
      <div className="pp-reading">
        {reading.lines.map(line => <p key={line}>{line}</p>)}
        {!reading.lines.length && <p>Start with the number of people who received an offer and how many made their first payment. You can add costs and renewals as you observe them.</p>}
        {reading.context.map(note => <p className="pp-context" key={note}>{note}</p>)}
        {reading.next && <button type="button" className="fe-small-link pp-view" onClick={enterNextObservation}>{reading.next.label}<ArrowRight size={16} aria-hidden="true"/></button>}
      </div>
      <div className="pp-actions pp-downloads">
        {observed || unsaved ? <>
          <button className="fe-button fe-ink" type="button" disabled={exporting} onClick={() => void download('pdf')}>
            <Download size={16} aria-hidden="true"/>Download results PDF
          </button>
          <button className="fe-button" type="button" disabled={exporting} onClick={() => void download('xlsx')}>
            Download editable Excel
          </button>
        </> : <>
          <a className="fe-button fe-ink" href={template.url} download={template.download}>{template.title}</a>
          <a className="fe-button" href={templatePdf.url} download={templatePdf.download}>{templatePdf.title}</a>
        </>}
        <div className="pp-alternates">
          {(observed || unsaved) && <>
            <a className="fe-small-link" href={templatePdf.url} download={templatePdf.download}>Blank PDF</a>
            <button className="fe-small-link fe-text-export" type="button" aria-label="Download results" title="Download plain text" disabled={exporting} onClick={() => void download('text')}>Results (.txt)</button>
          </>}
          <a className="fe-small-link fe-text-export" href={route.worksheetPath} download={route.worksheetFilename} title="Download plain text" aria-label="Download blank worksheet">Blank (.txt)</a>
        </div>
      </div>
      {copy && <textarea ref={output} className="pp-copy" aria-label="Paid pilot results text" readOnly value={formatPaidPilotResults(session.results, undefined, borough)}/>}
      <p className="pp-feedback" role="status">{message}</p>
      <CohortComparison results={session.results}/>
      <SubscriptionValue results={session.results}/>
      {paidPilotArms.map(key => {
        const item = session.results[key];
        if (item.paid === undefined && item.renewed === undefined) return null;
        const invalidPrice = item.price === 0 && ((item.paid ?? 0) > 0 || (item.renewed ?? 0) > 0);
        if (!invalidPrice && item.price !== undefined) return null;
        return <button type="button" className="fe-small-link pp-view" key={key} onClick={() => enterPrice(key)}>
          {invalidPrice ? 'Check' : 'Add'} Cohort {key} price to estimate subscription value <ArrowRight size={16} aria-hidden="true"/>
        </button>;
      })}
      <details className="fe-disclosure"><summary>How the measures are calculated</summary>
        <ul>{paidPilotMethods.map(method => <li key={method}>{method}</li>)}</ul>
        <p>{paidPilotPaymentNote} <a href={paidPilotPaymentSource.url} target="_blank" rel="noopener noreferrer">{paidPilotPaymentSource.title}</a></p>
      </details>
      <PaidPilotTerms/>
    </section>
    {session.storage === 'tab' ? <p className="pp-storage">{paidPilotCollectionNote(borough)} Only aggregate observations are saved in this tab. Download your results before closing it.</p> :
      <div className="pp-storage pp-warning" role="status">
        <p>{session.storage === 'protected'
          ? 'This tab’s saved results could not be safely restored. You can use the comparison in memory. Reset results to replace the stored copy.'
          : 'This browser couldn’t save the latest results. Download them before reloading or closing this tab.'}</p>
        {session.storage === 'memory' && <button className="fe-button" type="button" onClick={() => {
          const next = record(session.results); setMessage(next.storage === 'tab' ? 'Storage restored.' : 'Storage is still unavailable.');
        }}>Retry saving</button>}
      </div>}
    {(observed || unsaved || session.storage === 'protected') && (clearing ?
      <div className="pp-reset" role="group" aria-label="Confirm reset">
        <p>Clear both cohorts and any unsaved entries? Download any results you want to keep first.</p>
        <div className="pp-actions"><button ref={keep} type="button" className="fe-button" onClick={() => setClearing(false)}>Keep results</button>
          <button type="button" className="fe-button" onClick={clear}>Clear results</button></div>
      </div> : <button ref={resetTrigger} className="fe-small-link pp-reset-trigger" type="button" onClick={() => setClearing(true)}>Reset results</button>)}
    {borough && <nav className="fe-crosslinks" aria-label="Launch plan">
      <a href={boroughInvestingPlanPath(borough) + '?day=90'}>Return to the {boroughPlanTitle(borough)}</a>
    </nav>}
  </article>;
}
