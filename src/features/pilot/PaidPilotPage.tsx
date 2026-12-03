import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { downloadText } from '../../lib/downloadText';
import { TileDate, TileNumber, TileSelect } from '../voice/AnswerTiles';
import { paidPilotPaymentNote, paidPilotPaymentSource, paidPilotWorksheetPath } from './paidPilotGuide';
import {
  blankPaidPilotResults, formatPaidPilotResults, paidPilotArms, paidPilotChannels, paidPilotFields,
  paidPilotMethods, paidPilotMetrics, paidPilotProblem, paidPilotResultFilename, paidPilotStorageKey,
  paidPilotToday, parsePaidPilotResults, serializePaidPilotResults,
  type PaidPilotArm, type PaidPilotCohort, type PaidPilotKey, type PaidPilotResults,
} from './paidPilotResults';
import '../voice/answers.css';
import './paidPilotResults.css';

const measures = [
  { label: 'First payments', fields: ['qualified', 'paid'], instruction: 'Count each qualified person offered this price once. Count a subscriber when their first payment completes.' },
  { label: 'Acquisition cost', fields: ['spend', 'paid'], instruction: 'Use this group’s acquisition spend and the same first-month paying subscribers counted under First payments.' },
  { label: 'Month-two renewals', fields: ['eligible', 'renewed'], instruction: 'Count only subscribers whose second payment was due by your observation date. Then count how many of those payments completed.' },
] as const;

type Session = {
  results: PaidPilotResults;
  storage: 'tab' | 'memory' | 'protected';
  original?: string | null;
  replacementAuthorized?: boolean;
};
// Survives navigation within this document when browser storage refuses a read or write.
let memorySession: Session | undefined;

function openSession(): Session {
  if (memorySession) return memorySession;
  let original: string | null;
  try { original = window.sessionStorage.getItem(paidPilotStorageKey); }
  catch { return { results: blankPaidPilotResults(), storage: 'memory' }; }
  try { return { results: parsePaidPilotResults(original), storage: 'tab', original }; }
  catch { return { results: blankPaidPilotResults(), storage: 'protected', original }; }
}

function saveSession(session: Session, results: PaidPilotResults, reset = false): Session {
  const replacementAuthorized = reset || session.replacementAuthorized;
  try {
    const store = window.sessionStorage;
    // If the original was unreadable or changed, preserve it until an explicit reset.
    if (!replacementAuthorized) {
      const current = store.getItem(paidPilotStorageKey);
      if (session.storage === 'protected' || (current !== null && current !== session.original)) {
        memorySession = { ...session, results, storage: 'protected' };
        return memorySession;
      }
    }
    const empty = !hasObservations(results);
    const original = empty ? null : serializePaidPilotResults(results);
    if (original === null) store.removeItem(paidPilotStorageKey);
    else store.setItem(paidPilotStorageKey, original);
    memorySession = undefined;
    return { results, storage: 'tab', original };
  } catch {
    memorySession = { ...session, results, storage: session.storage === 'protected' && !reset ? 'protected' : 'memory', replacementAuthorized };
    return memorySession;
  }
}

function hasObservations(results: PaidPilotResults) {
  return paidPilotArms.some(arm => Object.values(results[arm]).some(value => value !== undefined));
}

function NumberTile({ fieldKey, value, onChoose }: {
  fieldKey: PaidPilotKey; value?: number; onChoose: (value: number | undefined) => void;
}) {
  const field = paidPilotFields.find(item => item.key === fieldKey)!;
  return <div className="pp-field">
    {value !== undefined && <span className="pp-field-name">{field.label}</span>}
    <TileNumber label={field.label} value={String(value ?? '')} min="0" max="1000000000"
      step={field.unit === 'count' ? '1' : '0.01'} localOnly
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
        {(row.numerator.value !== null || row.denominator.value !== null) && <small>{row.detail}</small>}
      </td>)}
    </tr>)}
    {details.filter(detail => paidPilotArms.some(arm => detail.read(results[arm]) !== undefined)).map(detail =>
      <tr key={detail.label}><th scope="row">{detail.label}</th>
        {paidPilotArms.map(arm => <td key={arm}>{detail.read(results[arm]) ?? 'Unknown'}</td>)}
      </tr>)}</tbody>
  </table>;
}

export default function PaidPilotPage() {
  const [session, setSession] = useState(openSession);
  const [arm, setArm] = useState<PaidPilotArm>('A');
  const [measureIndex, setMeasureIndex] = useState(0);
  const [draft, setDraft] = useState<Partial<Record<PaidPilotKey, number | undefined>>>({});
  const [problem, setProblem] = useState('');
  const [detailProblem, setDetailProblem] = useState('');
  const [message, setMessage] = useState('');
  const [editMessage, setEditMessage] = useState('');
  const [copy, setCopy] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [editorVersion, setEditorVersion] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const resetTrigger = useRef<HTMLButtonElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  const wasClearing = useRef(false);
  const output = useRef<HTMLTextAreaElement>(null);
  const errorNotice = useRef<HTMLParagraphElement>(null);
  const measure = measures[measureIndex];
  const cohort = session.results[arm];
  const edited = { ...cohort, ...draft };
  const dirty = measure.fields.some(key => edited[key] !== cohort[key]);

  useEffect(() => {
    if (copy) { output.current?.focus(); output.current?.select(); }
  }, [copy]);
  useEffect(() => {
    if (clearing) keep.current?.focus();
    else if (wasClearing.current) (resetTrigger.current ?? heading.current)?.focus();
    wasClearing.current = clearing;
  }, [clearing]);
  useEffect(() => {
    if (!dirty) return;
    const leave = (event: Event) => { if (!window.confirm('Leave without saving this measure?')) event.preventDefault(); };
    const unload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('flow:before-navigate', leave);
    window.addEventListener('beforeunload', unload);
    return () => {
      window.removeEventListener('flow:before-navigate', leave);
      window.removeEventListener('beforeunload', unload);
    };
  }, [dirty]);

  function record(results: PaidPilotResults) {
    const next = saveSession(session, results);
    setSession(next); setCopy(false);
    return next;
  }
  function saveMeasure(announce = true): PaidPilotResults | null {
    if (!dirty) {
      if (announce) setEditMessage('No changes to save.');
      return session.results;
    }
    const issue = paidPilotProblem(edited);
    if (issue) {
      setProblem(issue); setEditMessage('');
      requestAnimationFrame(() => errorNotice.current?.focus());
      return null;
    }
    const next = record({ ...session.results, [arm]: edited });
    setDraft({}); setProblem('');
    if (announce) setEditMessage(`${measure.label} ${next.storage === 'tab' ? 'saved' : 'updated in memory'} for Cohort ${arm}.`);
    return next.results;
  }
  function choose(nextArm: PaidPilotArm, nextMeasure: number) {
    if ((nextArm === arm && nextMeasure === measureIndex) || !saveMeasure(false)) return;
    setArm(nextArm); setMeasureIndex(nextMeasure); setDraft({});
    setProblem(''); setDetailProblem(''); setMessage(''); setEditMessage(''); setCopy(false);
  }
  function saveDetail(change: Partial<PaidPilotCohort>) {
    const next = { ...cohort, ...change };
    const issue = paidPilotProblem(next);
    if (issue) { setDetailProblem(issue); return; }
    const saved = record({ ...session.results, [arm]: next });
    setDetailProblem(''); setEditMessage(saved.storage === 'tab' ? 'Cohort details saved.' : 'Cohort details updated in memory.');
  }
  function download() {
    const results = saveMeasure(false);
    if (!results) return;
    try {
      downloadText(paidPilotResultFilename, formatPaidPilotResults(results));
      setCopy(false); setMessage('Comparison sent to downloads.');
    } catch {
      setCopy(true); setMessage('Copy the comparison below to keep your results.');
    }
  }
  function clear() {
    const next = saveSession(session, blankPaidPilotResults(), true);
    setSession(next); setDraft({}); setArm('A'); setMeasureIndex(0); setEditorVersion(version => version + 1);
    setClearing(false); setCopy(false); setProblem(''); setDetailProblem(''); setEditMessage('');
    setMessage(next.storage === 'tab' ? 'Results cleared from this tab.' : 'Results cleared in memory. Retry saving to clear the stored copy.');
  }

  return <article className="fe-wrap fe-page pp-page">
    <a href="/nyc/investing/pilot" className="fe-back">‹ Back to the screening test</a>
    <h1 ref={heading} tabIndex={-1}>Compare paid pilots</h1>
    <p className="fe-lede">See how many people paid, what it cost to acquire a subscriber and how many renewed. Enter group totals to download a side-by-side comparison. Your observations stay in this tab.</p>
    <section className="pp-editor" aria-label="Enter cohort observations">
      <div className="pp-choices" role="group" aria-label="Choose a cohort">{paidPilotArms.map(item =>
        <button type="button" key={item} aria-pressed={arm === item} onClick={() => choose(item, measureIndex)}>Cohort {item}</button>
      )}</div>
      <div className="pp-choices pp-measures" role="group" aria-label="Choose a measure">{measures.map((item, index) =>
        <button type="button" key={item.label} aria-pressed={measureIndex === index} onClick={() => choose(arm, index)}>{item.label}</button>
      )}</div>
      <div key={`${arm}-${measureIndex}-${editorVersion}`} className="pp-inputs">
        <p>{measure.instruction} Leave unobserved totals blank.</p>
        <div className="pp-pair">{measure.fields.map(key => <NumberTile key={key} fieldKey={key} value={edited[key]} onChoose={value => {
          setDraft(previous => ({ ...previous, [key]: value })); setProblem(''); setCopy(false); setMessage(''); setEditMessage('');
        }}/>)}</div>
        {problem && <p className="pp-error" ref={errorNotice} tabIndex={-1} role="alert">{problem}</p>}
        <div className="pp-actions">
          <button className="fe-button fe-ink" type="button" onClick={() => saveMeasure()}>Save measure</button>
          {dirty && <button className="fe-button" type="button" onClick={() => { setDraft({}); setProblem(''); setEditMessage('Unsaved changes discarded.'); }}>Discard changes</button>}
        </div>
      </div>
      <details key={`${arm}-${editorVersion}`} className="pp-cohort-details"><summary>Cohort details</summary>
        <p>Optionally record this group’s channel, actual monthly price and last observation date.</p>
        <div className="pp-detail-field"><strong>Acquisition channel</strong>
          <TileSelect localOnly label="Acquisition channel" value={cohort.channel ?? ''} onChoose={value => {
            saveDetail({ channel: paidPilotChannels.find(channel => channel === value) });
          }}>
            <option value="">No channel recorded</option>
            {paidPilotChannels.filter(channel => channel !== 'Unassigned').map(channel => <option key={channel}>{channel}</option>)}
          </TileSelect>
        </div>
        <NumberTile fieldKey="price" value={cohort.price} onChoose={price => saveDetail({ price })}/>
        <div className="pp-detail-field"><strong>Observed through</strong>
          <TileDate localOnly label="Observed through" value={cohort.observedOn ?? ''} max={paidPilotToday()} onChoose={value => saveDetail({ observedOn: value || undefined })}/>
          {cohort.observedOn && <button className="fe-small-link" type="button" onClick={() => saveDetail({ observedOn: undefined })}>Clear date</button>}
        </div>
        {detailProblem && <p className="pp-error" role="alert">{detailProblem}</p>}
      </details>
      <p className="pp-feedback" role="status">{editMessage}</p>
    </section>

    <section aria-labelledby="pp-comparison">
      <h2 id="pp-comparison">Cohort comparison</h2>
      <CohortComparison results={session.results}/>
      <details className="fe-disclosure"><summary>How the measures are calculated</summary>
        <ul>{paidPilotMethods.map(method => <li key={method}>{method}</li>)}</ul>
        <p>{paidPilotPaymentNote} <a href={paidPilotPaymentSource.url} target="_blank" rel="noopener noreferrer">{paidPilotPaymentSource.title}</a></p>
      </details>
      <div className="pp-actions">
        <button className="fe-button fe-ink" type="button" disabled={!dirty && !hasObservations(session.results)} onClick={download}>
          <Download size={16} aria-hidden="true"/>Download results
        </button>
        <a className="fe-button" href={paidPilotWorksheetPath} download>Download blank worksheet</a>
      </div>
      {copy && <textarea ref={output} className="pp-copy" aria-label="Paid pilot results text" readOnly value={formatPaidPilotResults(session.results)}/>}
    </section>
    <p className="pp-feedback" role="status">{message}</p>
    {session.storage === 'tab' ? <p className="pp-storage">Only aggregate observations are saved in this tab. Download your results before closing it.</p> :
      <div className="pp-storage pp-warning" role="status">
        <p>{session.storage === 'protected'
          ? 'This tab’s saved results could not be safely restored. You can use the comparison in memory. Reset results to replace the stored copy.'
          : 'This browser couldn’t save the latest results. Download them before reloading or closing this tab.'}</p>
        {session.storage === 'memory' && <button className="fe-button" type="button" onClick={() => {
          const next = record(session.results); setMessage(next.storage === 'tab' ? 'Storage restored.' : 'Storage is still unavailable.');
        }}>Retry saving</button>}
      </div>}
    {(hasObservations(session.results) || dirty || session.storage === 'protected') && (clearing ?
      <div className="pp-reset" role="group" aria-label="Confirm reset">
        <p>Clear both cohorts and any unsaved entries? Download any results you want to keep first.</p>
        <div className="pp-actions"><button ref={keep} type="button" className="fe-button" onClick={() => setClearing(false)}>Keep results</button>
          <button type="button" className="fe-button" onClick={clear}>Clear results</button></div>
      </div> : <button ref={resetTrigger} className="fe-small-link pp-reset-trigger" type="button" onClick={() => setClearing(true)}>Reset results</button>)}
  </article>;
}
