import { useEffect, useRef, useState } from 'react';
import { Check, Download } from 'lucide-react';
import { downloadText } from '../../lib/downloadText';
import { boroughPlanTitle } from '../entry/planBookmarks';
import { boroughInvestingPlanPath, boroughInvestingPlansPath } from '../entry/boroughInvestingRoute';
import { resolveSpokenChoice } from '../entry/selection';
import { boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute';
import { workspaceConfig } from '../client/workspaceConfig';
import SpeakAnswer from '../voice/SpeakAnswer';
import { screeningRecruitment } from './screeningRecruitment';
import {
  countAnswer, freshTally, screeningFinding, screeningLimit, screeningOptions, screeningPaidTest, screeningQuestion, screeningScenario, screeningScope, screeningSource,
  screeningTallyText, spokenScreeningChoice, tallyTotal, undoAnswer, type ScreeningChoice, type ScreeningTally,
} from './screeningTally';
import { screeningFieldCardFor } from './screeningFieldCards';
import { collectionLocation, screeningPilotPath, screeningTallyFilename } from './screeningPilotRoute';
import { hasPendingTally, openTally, saveTally, type TallySession } from './screeningSession';
import '../voice/answers.css';
import './screeningPilot.css';

type Screen = 'tally' | 'interview' | 'counted' | 'skipped' | 'handback';
function restoredScreen(session: TallySession): Screen {
  const saved = window.history.state?.screeningScreen;
  if (saved === 'interview' && session.storage !== 'invalid' && tallyTotal(session.tally) < screeningLimit) return 'interview';
  return saved === 'interview' || saved === 'counted' || saved === 'skipped' ? 'handback' : 'tally';
}
const locations = [
  { id: 'unspecified', label: 'Borough unspecified', href: screeningPilotPath() },
  ...boroughGeography.map(row => ({ id: row.id, label: row.name, href: screeningPilotPath(row.id) })),
];

function CollectionPicker({ borough }: { borough?: AtlasBoroughId }) {
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState('');
  const links = useRef<HTMLElement>(null);
  function chooseSpokenLocation(text: string) {
    const answer = text.trim().replace(/[.?!]+$/, '');
    const match = resolveSpokenChoice(/^(?:citywide|no borough|unspecified)$/i.test(answer) ? 'Borough unspecified' : answer, locations);
    const id = match.certain && match.choices[0]?.id;
    if (!id) { setHint('Choose one borough, or say “borough unspecified”.'); return; }
    setHint('');
    const link = links.current?.querySelector<HTMLAnchorElement>('[data-location="' + id + '"]');
    link?.focus();
    link?.click();
  }
  return <details className="fe-disclosure fs-location-picker" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Change collection location</summary>
    <p>Choose where you’re running the interviews. Each location has its own tally in this tab. Earlier tallies without a recorded borough are under Borough unspecified.</p>
    <nav ref={links} aria-label="Collection locations" className="fs-actions">{locations.map(location =>
      <a key={location.id} data-location={location.id} href={location.href} className="fe-button"
        aria-current={location.id === (borough ?? 'unspecified') ? 'page' : undefined}>{location.label}</a>)}</nav>
    {open && <SpeakAnswer localOnly label="Speak a collection location" maxLength={80} onAnswer={chooseSpokenLocation}/>}
    {hint && <p role="status">{hint}</p>}
  </details>;
}

export default function ScreeningPilot({ borough }: { borough?: AtlasBoroughId }) {
  const [session, setSession] = useState(() => openTally(borough));
  const [screen, setScreen] = useState<Screen>(() => restoredScreen(session));
  const [choice, setChoice] = useState<ScreeningChoice | null>(null);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceSession, setVoiceSession] = useState(0);
  const [message, setMessage] = useState('');
  const [clearing, setClearing] = useState(false);
  const [copy, setCopy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const resetTrigger = useRef<HTMLButtonElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  const wasClearing = useRef(false);
  const output = useRef<HTMLTextAreaElement>(null);
  const { tally, storage } = session;
  const total = tallyTotal(tally);
  const full = total >= screeningLimit;
  const invalid = storage === 'invalid';
  const fieldCard = screeningFieldCardFor(borough);
  const options = total % 2 === 0 ? screeningOptions : [screeningOptions[1], screeningOptions[0], screeningOptions[2]];

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [screen]);
  useEffect(() => {
    if (copy) { output.current?.focus(); output.current?.select(); }
  }, [copy]);
  useEffect(() => {
    if (clearing) keep.current?.focus();
    else if (wasClearing.current) (resetTrigger.current ?? heading.current)?.focus();
    wasClearing.current = clearing;
  }, [clearing]);

  function show(next: Screen, feedback = '') {
    // Restore the participant view on Back, Forward or reload without putting choices in the URL.
    try { window.history.replaceState({ ...window.history.state, screeningScreen: next }, ''); }
    catch { /* The active view still works when browser history storage is unavailable. */ }
    setChoice(null); setVoiceActive(false); setMessage(feedback); setClearing(false); setCopy(false); setScreen(next);
  }
  function update(next: ScreeningTally, feedback: string) {
    setSession(saveTally(next, borough)); setMessage(feedback); setCopy(false); setClearing(false);
  }
  function count() {
    if (!choice || voiceActive || screen !== 'interview' || invalid || full) return;
    setSession(saveTally(countAnswer(tally, choice), borough));
    show('counted');
  }
  function download() {
    try { downloadText(screeningTallyFilename(borough), screeningTallyText(tally, borough)); setCopy(false); setMessage('Tally sent to downloads.'); }
    catch { setCopy(true); setMessage('Copy your tally below to keep it.'); }
  }
  function selectSpoken(text: string) {
    const selected = spokenScreeningChoice(text);
    setChoice(selected);
    setMessage(selected ? '' : 'Choose one tile or say “free”, “five dollars” or “neither”.');
  }
  function selectTile(selected: ScreeningChoice) {
    if (voiceActive) {
      // A tile replaces the pending recording or draft, even if it was already selected.
      setVoiceSession(previous => previous + 1);
      setVoiceActive(false);
    }
    setChoice(selected);
    setMessage('');
  }

  if (screen === 'interview') return <article className="fe-wrap fe-page fs-pilot">
    <h1 className="sr-only">Stock screening interview</h1>
    <h2 className="fs-prompt" ref={heading} tabIndex={-1}>{screeningQuestion}</h2>
    <p className="fe-lede">{screeningScenario} This is voluntary. Your choice adds one answer to a tally on this device. There’s no purchase.</p>
    <div className="fs-options" role="group" aria-label="Stock screening options">
      {options.map(option => <button key={option.id} type="button" className="fs-option" aria-pressed={choice === option.id}
        aria-labelledby={'fs-' + option.id} aria-describedby={'fs-detail-' + option.id}
        onClick={() => selectTile(option.id)}>
        <span><strong id={'fs-' + option.id}>{option.label}</strong><small id={'fs-detail-' + option.id}>{option.detail}</small></span>
        {choice === option.id && <Check size={20} aria-hidden="true"/>}
      </button>)}
    </div>
    <SpeakAnswer key={voiceSession} localOnly label="Speak my choice" maxLength={100}
      onActivityChange={setVoiceActive} onAnswer={selectSpoken}/>
    <p className="fs-feedback" role="status" id="fs-choice-feedback">
      {voiceActive && choice ? 'Confirm your spoken choice or tap a tile before counting.' : message}
    </p>
    <div className="fs-actions">
      <button type="button" className="fe-button fe-ink" disabled={!choice || voiceActive}
        aria-describedby={voiceActive && choice ? 'fs-choice-feedback' : undefined} onClick={count}>Count this answer</button>
      <button type="button" className="fe-button" onClick={() => show('skipped')}>Skip without answering</button>
    </div>
  </article>;

  if (screen !== 'tally') return <article className="fe-wrap fe-page fs-pilot">
    <h1 ref={heading} tabIndex={-1}>{screen === 'counted' ? 'Answer counted' : screen === 'skipped' ? 'Interview skipped' : 'Return the device'}</h1>
    <p className="fe-lede">Thank you. Hand the device back to the person running the interviews.</p>
    <div className="fs-actions">
      <button type="button" className="fe-button fe-ink" onClick={() => show('tally')}>Return to tally</button>
      {!full && !invalid && <button type="button" className="fe-button" onClick={() => show('interview')}>Next interview</button>}
    </div>
  </article>;

  return <article className="fe-wrap fe-page fs-pilot">
    <a href="/nyc/investing" className="fe-back">‹ Investing guide</a>
    <p className="fs-location" id="fs-location">{collectionLocation(borough)}</p>
    <h1 ref={heading} tabIndex={-1} aria-describedby="fs-location">{full ? 'Screening test results' : 'Test a $5 screening subscription'}</h1>
    <p className="fe-lede">{total ? screeningFinding(tally) : 'Invite up to ten NYC volunteers, one at a time. Each person can tap or say which stock screening option they’d choose. You get a tally you can download.'}</p>
    {!invalid && !full && <button type="button" className="fe-button fe-ink" onClick={() => show('interview')}>Start an interview</button>}
    <CollectionPicker borough={borough}/>
    {invalid ? <p role="alert">This location’s saved tally could not be read. Start a new tally to replace it.</p> : <>
      <section className="fs-summary" aria-labelledby="fs-totals">
        <h2 id="fs-totals">{total} of {screeningLimit} answers</h2>
        <dl>{screeningOptions.map(option => <div key={option.id}><dt>{option.label}</dt><dd>{tally.counts[option.id]}</dd></div>)}</dl>
        {total > 0 && <p>{screeningScope}</p>}
        <div className="fs-actions">
          <button type="button" className="fe-button" disabled={!total} onClick={download}><Download size={16} aria-hidden="true"/>Download tally</button>
          <button type="button" className="fe-button" disabled={!tally.last} onClick={() => update(undoAnswer(tally), 'Last answer removed.')}>Undo last answer</button>
        </div>
        {full && <div className="fs-next-test"><h3>Next paid test</h3><p>{screeningPaidTest}</p>
          <a className="fe-button" href="/nyc/investing#fi-example-report">View the sample screening report</a>
        </div>}
      </section>
    </>}
    <p className="fs-feedback" role="status">{message}</p>
    {copy && <textarea className="fs-copy" ref={output} value={screeningTallyText(tally, borough)} aria-label="Tally text" readOnly/>}
    {storage === 'memory' ? <div className="fs-storage" role="status">
      <p>This browser couldn’t save the latest tally. Reloading may restore earlier counts. Download any results before leaving the page.</p>
      {hasPendingTally(borough) && <button type="button" className="fe-button" onClick={() => update(tally, 'Storage checked.')}>Retry saving</button>}
    </div> : !invalid && <p className="fs-storage">Only the counts and the last choice for Undo are saved in this tab. Download the tally before closing it. A shared link contains the question only.</p>}
    {(total > 0 || invalid) && (clearing ? <div className="fs-reset" role="group" aria-label="Confirm new tally">
      <p>Starting over clears this location’s tally in this tab. Download any results you want to keep first.</p>
      <div className="fs-actions">
        <button type="button" className="fe-button" ref={keep} onClick={() => setClearing(false)}>Keep tally</button>
        <button type="button" className="fe-button" onClick={() => update(freshTally(), 'New tally started.')}>Clear this tally</button>
      </div>
    </div> : <button type="button" className="fe-small-link" ref={resetTrigger} onClick={() => setClearing(true)}>Start a new tally</button>)}
    <details className="fe-disclosure"><summary>Where the price comparison comes from</summary>
      <p>Zoya publishes a free stock screening status and charges for detailed reports and status alerts. The $5 monthly option here is a proposed price to test.</p>
      <a href={screeningSource.url} target="_blank" rel="noopener noreferrer">{screeningSource.title}</a>
    </details>
    <details className="fe-disclosure">
      <summary>Take the interview offline</summary>
      <p>Once this pilot is open, you can keep counting taps in this tab if the connection drops. For a visit without internet, save the field card first. Volunteers can point or answer aloud. A printed copy includes a facilitator tally.</p>
      <div className="fs-actions">
        <a className="fe-button" href={fieldCard.path} target="_blank" rel="noopener noreferrer">Open the field card</a>
        <a className="fe-button" href={fieldCard.path} download={fieldCard.filename}>Save for offline use</a>
      </div>
    </details>
    <details className="fe-disclosure fs-recruitment">
      <summary>{screeningRecruitment.title}</summary>
      <p>{screeningRecruitment.period}</p>
      <p>{screeningRecruitment.steps} {screeningRecruitment.test}</p>
      <p>{screeningRecruitment.limits}</p>
      <ul className="fe-crosslinks" aria-label="Recruiting sources">
        {screeningRecruitment.sources.map(source => <li key={source.url}>
          <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a>
        </li>)}
      </ul>
    </details>
    <nav aria-label="Next research steps" className="fe-crosslinks">
      <a href="/nyc/investing/paid-pilots">Compare paid pilots</a>
      <a href="/nyc/investing?filter=screening">Compare screening services</a>
      {borough ? <a href={boroughInvestingPlanPath(borough) + '?day=90'}>Open the {boroughPlanTitle(borough)}</a> :
        <a href={boroughInvestingPlansPath}>Choose a borough for your launch plan</a>}
      {workspaceConfig && <a href="/#/client">Open the private workspace for paid pilots</a>}
    </nav>
  </article>;
}
