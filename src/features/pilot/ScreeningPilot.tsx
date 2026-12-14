import { useEffect, useRef, useState } from 'react';
import { Check, Download } from 'lucide-react';
import { downloadText } from '../../lib/downloadText';
import { reportPdfFilename } from '../../lib/textReportPdf';
import { freeAlertFollowUp } from '../nyc/halalSh';
import { downloadScreeningPdf } from './pilotExports';
import { downloadScreeningWorkbook } from './pilotWorkbooks';
import { boroughPlanTitle } from '../entry/planBookmarks';
import { boroughInvestingPlanPath, boroughInvestingPlansPath } from '../entry/boroughInvestingRoute';
import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute';
import { workspaceConfig } from '../client/workspaceConfig';
import SpeakAnswer from '../voice/SpeakAnswer';
import { localRecognizer } from '../voice/capture';
import { screeningArabic } from './screeningArabic';
import { screeningBengali } from './screeningBengali';
import { spokenArabicChoice } from './spokenArabicChoice';
import { spokenBengaliChoice } from './spokenBengaliChoice';
import { screeningRecruitment } from './screeningRecruitment';
import { screeningOfferExample } from './screeningOfferExample';
import {
  countAnswer, freshTally, screeningFinding, screeningLimit, screeningOptions, screeningPaidTest, screeningQuestion, screeningReportingSource, screeningScenario, screeningScope, screeningSource,
  screeningMethodNote, screeningTallyText, spokenScreeningChoice, tallyTotal, undoAnswer, type ScreeningChoice, type ScreeningLanguage, type ScreeningTally,
} from './screeningTally';
import { screeningFieldCardFor } from './screeningFieldCards';
import { collectionLocation, screeningTallyFile, screeningTallyFilename } from './screeningPilotRoute';
import { paidPilotRoute } from './paidPilotGuide';
import { PilotLocationPicker } from './PilotLocationPicker';
import { hasPendingTally, openTally, saveTally, type TallySession } from './screeningSession';
import '../voice/answers.css';
import './screeningPilot.css';

type Screen = 'tally' | 'interview' | 'counted' | 'skipped' | 'handback';
const translations = { ar: screeningArabic, bn: screeningBengali };
function LocalizedChoiceVoice({ language, onAnswer, onActivityChange }: {
  language: keyof typeof translations;
  onAnswer: (answer: string) => void;
  onActivityChange: (active: boolean) => void;
}) {
  const [installed, setInstalled] = useState<string | null>();
  useEffect(() => {
    let current = true;
    async function findInstalledLanguage() {
      const preferred = navigator.languages.filter(locale => locale.split('-')[0].toLowerCase() === language);
      const defaults = language === 'ar' ? ['ar', 'ar-SA', 'ar-EG'] : ['bn-BD', 'bn-IN', 'bn'];
      for (const locale of new Set([...preferred, ...defaults])) {
        if (!current) return;
        if (await localRecognizer(locale)) {
          if (current) setInstalled(locale);
          return;
        }
      }
      if (current) setInstalled(null);
    }
    void findInstalledLanguage();
    return () => { current = false; };
  }, [language]);
  const { ui } = translations[language];
  return <>
    {!installed && <p className="fs-voice-help">{ui.facilitatorFallback}</p>}
    {installed !== undefined && <SpeakAnswer localOnly localizedInput={{ language: installed ?? language, method: installed ? 'native' : 'keyboard', copy: ui }}
      label={installed ? ui.speakChoice : ui.keyboardChoice} maxLength={100} onActivityChange={onActivityChange} onAnswer={onAnswer}/>}
  </>;
}

function restoredScreen(session: TallySession): Screen {
  const saved = window.history.state?.screeningScreen;
  if (saved === 'interview' && session.storage !== 'invalid' && tallyTotal(session.tally) < screeningLimit) return 'interview';
  return saved === 'interview' || saved === 'counted' || saved === 'skipped' ? 'handback' : 'tally';
}
function rememberScreen(screen: Screen, language: ScreeningLanguage) {
  try {
    const state = { ...window.history.state, screeningScreen: screen };
    if (screen !== 'tally' && language !== 'en') state.screeningLanguage = language;
    else delete state.screeningLanguage;
    window.history.replaceState(state, '');
  } catch { /* The active interview still works without browser history storage. */ }
}
export default function ScreeningPilot({ borough }: { borough?: AtlasBoroughId }) {
  const [session, setSession] = useState(() => openTally(borough));
  const [screen, setScreen] = useState<Screen>(() => restoredScreen(session));
  const [choice, setChoice] = useState<ScreeningChoice | null>(null);
  const [language, setLanguage] = useState<ScreeningLanguage>(() => {
    const saved = window.history.state?.screeningLanguage;
    return screen !== 'tally' && (saved === 'bn' || saved === 'ar') ? saved : 'en';
  });
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceSession, setVoiceSession] = useState(0);
  const [message, setMessage] = useState('');
  const [clearing, setClearing] = useState(false);
  const [copy, setCopy] = useState(false);
  const [exporting, setExporting] = useState(false);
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
  const tallyTemplate = screeningTallyFile(borough);
  const bengaliCard = screeningFieldCardFor(borough, 'bn');
  const arabicCard = screeningFieldCardFor(borough, 'ar');
  const translated = language === 'en' ? undefined : translations[language];
  const ui = translated?.ui;
  const choices = translated?.options ?? screeningOptions;
  const options = total % 2 === 0 ? choices : [choices[1], choices[0], choices[2]];
  const example = translated?.example ?? screeningOfferExample;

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

  function show(next: Screen, interviewLanguage: ScreeningLanguage = 'en') {
    const nextLanguage = next === 'interview' ? interviewLanguage : next === 'tally' ? 'en' : language;
    rememberScreen(next, nextLanguage);
    setLanguage(nextLanguage);
    setChoice(null); setVoiceActive(false); setMessage(''); setClearing(false); setCopy(false); setScreen(next);
  }
  function update(next: ScreeningTally, feedback: string) {
    setSession(saveTally(next, borough)); setMessage(feedback); setCopy(false); setClearing(false);
  }
  function count() {
    if (!choice || voiceActive || screen !== 'interview' || invalid || full) return;
    setSession(saveTally(countAnswer(tally, choice, language), borough));
    show('counted');
  }
  async function download(format: 'pdf' | 'xlsx' | 'text') {
    const filename = screeningTallyFilename(borough);
    setExporting(true);
    try {
      if (format === 'pdf') await downloadScreeningPdf(filename, tally, borough);
      else if (format === 'xlsx') await downloadScreeningWorkbook(filename, tally, borough);
      else downloadText(filename, screeningTallyText(tally, borough));
      setCopy(false); setMessage('Tally sent to downloads.');
    } catch {
      setCopy(true); setMessage('Copy your tally below to keep it.');
    } finally {
      setExporting(false);
    }
  }
  function selectSpoken(text: string) {
    const resolve = { en: spokenScreeningChoice, bn: spokenBengaliChoice, ar: spokenArabicChoice };
    const selected = resolve[language](text);
    setChoice(selected);
    setMessage(selected ? '' : (ui?.voiceHint ?? 'Choose one tile or say “free”, “five dollars” or “neither”.'));
  }
  function switchLanguage(next: ScreeningLanguage) {
    if (language === next) return;
    rememberScreen('interview', next);
    setLanguage(next);
    setVoiceActive(false);
    setMessage('');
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

  if (screen === 'interview') return <article className="fe-wrap fe-page fs-pilot" lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'}>
    <h1 className="sr-only">{ui?.interviewTitle ?? 'Stock screening interview'}</h1>
    <div className="fs-language" role="group" aria-label={ui?.languageLabel ?? 'Interview language'}>
      <button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => switchLanguage('en')}>English</button>
      <button type="button" lang="bn" aria-pressed={language === 'bn'} onClick={() => switchLanguage('bn')}>বাংলা</button>
      <button type="button" lang="ar" dir="rtl" aria-pressed={language === 'ar'} onClick={() => switchLanguage('ar')}>العربية</button>
    </div>
    <h2 className="fs-prompt" ref={heading} tabIndex={-1}>{translated?.question ?? screeningQuestion}</h2>
    <p className="fe-lede">{translated?.scenario ?? screeningScenario} {ui?.instructions ?? 'Tap or say a choice, then confirm to count it on this device. Taking part is voluntary. There’s no purchase.'}</p>
    <details className="fe-disclosure fs-offer-example">
      <summary>{example.summary}</summary>
      <p>{example.context}</p>
      <dl>
        <dt>{example.free.label}</dt><dd>{example.free.text}</dd>
        <dt>{example.monthly.label}</dt><dd>{example.monthly.text}</dd>
        <dd>{example.alert}</dd>
      </dl>
      <p>{example.limit}</p>
    </details>
    <div className="fs-options" role="group" aria-label={ui?.optionsLabel ?? 'Stock screening options'}>
      {options.map(option => <button key={option.id} type="button" className="fs-option" aria-pressed={choice === option.id}
        aria-labelledby={'fs-' + option.id} aria-describedby={'fs-detail-' + option.id}
        onClick={() => selectTile(option.id)}>
        <span><strong id={'fs-' + option.id}>{option.label}</strong><small id={'fs-detail-' + option.id}>{option.detail}</small></span>
        {choice === option.id && <Check size={20} aria-hidden="true"/>}
      </button>)}
    </div>
    {language !== 'en' ? <LocalizedChoiceVoice key={language + voiceSession} language={language} onActivityChange={setVoiceActive} onAnswer={selectSpoken}/> :
      <SpeakAnswer key={voiceSession} localOnly label="Speak my choice" maxLength={100} onActivityChange={setVoiceActive} onAnswer={selectSpoken}/>}
    <p className="fs-feedback" role="status" id="fs-choice-feedback">
      {voiceActive && choice ? (ui?.voicePending ?? 'Confirm your spoken choice or tap a tile before counting.') : message}
    </p>
    <div className="fs-actions">
      <button type="button" className="fe-button fe-ink" disabled={!choice || voiceActive}
        aria-describedby={voiceActive && choice ? 'fs-choice-feedback' : undefined} onClick={count}>{ui?.count ?? 'Count this answer'}</button>
      <button type="button" className="fe-button" onClick={() => show('skipped')}>{ui?.skip ?? 'Skip without answering'}</button>
    </div>
  </article>;

  if (screen !== 'tally') return <article className="fe-wrap fe-page fs-pilot" lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'}>
    <h1 ref={heading} tabIndex={-1}>{screen === 'counted' ? ui?.counted ?? 'Answer counted' :
      screen === 'skipped' ? ui?.skipped ?? 'Interview skipped' : ui?.handback ?? 'Return the device'}</h1>
    <p className="fe-lede">{ui?.thanks ?? 'Thank you. Hand the device back to the person running the interviews.'}</p>
    <div className="fs-actions">
      <button type="button" className="fe-button fe-ink" onClick={() => show('tally')}>{ui?.returnToTally ?? 'Return to tally'}</button>
      {!full && !invalid && <button type="button" className="fe-button" onClick={() => show('interview')}>{ui?.nextInterview ?? 'Next interview'}</button>}
    </div>
  </article>;

  return <article className="fe-wrap fe-page fs-pilot">
    <a href="/nyc/investing" className="fe-back">‹ Investing guide</a>
    <p className="fs-location" id="fs-location">{collectionLocation(borough)}</p>
    <h1 ref={heading} tabIndex={-1} aria-describedby="fs-location">{full ? 'Screening test results' : 'Test a $5 screening subscription'}</h1>
    <p className="fe-lede">{total ? screeningFinding(tally) : 'Invite up to ten NYC volunteers. Each person can tap or say one choice. Download the anonymous tally as a PDF or Excel sheet.'}</p>
    {!invalid && !full && <section className="fs-start" aria-label="Start a volunteer interview">
      <p id="fs-scope">The $5 monthly price is hypothetical. This test records preferences and collects no payments.</p>
      <div className="fs-actions">
        <button type="button" className="fe-button fe-ink" aria-describedby="fs-scope" onClick={() => show('interview')}>Start an interview</button>
        <button type="button" className="fe-button" aria-describedby="fs-scope" lang="bn" onClick={() => show('interview', 'bn')}>{screeningBengali.ui.start}</button>
        <button type="button" className="fe-button" aria-describedby="fs-scope" lang="ar" dir="rtl" onClick={() => show('interview', 'ar')}>{screeningArabic.ui.start}</button>
      </div>
    </section>}
    <PilotLocationPicker kind="screening" borough={borough}/>
    {invalid ? <p role="alert">This location’s saved tally could not be read. Start a new tally to replace it.</p> : <>
      <section className="fs-summary" aria-labelledby="fs-totals">
        <h2 id="fs-totals">{total} of {screeningLimit} answers</h2>
        <dl>{screeningOptions.map(option => <div key={option.id}>
          <dt>{option.label}</dt>
          <dd>
            <span className="fs-answer-marks" aria-hidden="true">
              {Array.from({ length: screeningLimit }, (_, index) =>
                <span key={index} className={index < tally.counts[option.id] ? 'counted' : undefined}/>)}
            </span>
            {tally.counts[option.id]}
          </dd>
        </div>)}</dl>
        {total > 0 && <><p>{screeningMethodNote(tally)}</p><p>{screeningScope} <a href={screeningReportingSource.url} target="_blank" rel="noreferrer">{screeningReportingSource.title}</a></p></>}
        <div className="fs-actions">
          <button type="button" className="fe-button fe-ink" disabled={!total || exporting} onClick={() => void download('pdf')}>
            <Download size={16} aria-hidden="true"/>Download tally PDF
          </button>
          <button type="button" className="fe-button" disabled={!total || exporting} onClick={() => void download('xlsx')}>Download editable Excel</button>
          <button type="button" className="fe-small-link fe-text-export" title="Download plain text" disabled={!total || exporting} onClick={() => void download('text')}>
            Download tally<span aria-hidden="true"> (.txt)</span>
          </button>
          <button type="button" className="fe-button" disabled={!tally.last} onClick={() => update(undoAnswer(tally), 'Last answer removed.')}>Undo last answer</button>
        </div>
        {full && <section className="fs-next-test" aria-labelledby="fs-free-title">
          <h3 id="fs-free-title">{freeAlertFollowUp.title}</h3>
          <p>{freeAlertFollowUp.context}</p>
          <p><strong>“{freeAlertFollowUp.question}”</strong></p>
          <a href={freeAlertFollowUp.source.url} target="_blank" rel="noreferrer">{freeAlertFollowUp.source.title}</a>
        </section>}
        {full && <section className="fs-next-test" aria-labelledby="fs-next-title">
          <h3 id="fs-next-title">Next paid test</h3><p>{screeningPaidTest}</p>
          <div className="fs-actions">
            <a className="fe-button" href="/nyc/investing#fi-example-report">View the sample screening report</a>
            <a className="fe-button fe-ink" href={paidPilotRoute(borough).path}>Compare paid pilots</a>
          </div>
        </section>}
      </section>
    </>}
    <p className="fs-feedback" role="status">{message}</p>
    {copy && <textarea className="fs-copy" ref={output} value={screeningTallyText(tally, borough)} aria-label="Tally text" readOnly/>}
    {storage === 'memory' ? <div className="fs-storage" role="status">
      <p>This browser couldn’t save the latest tally. Reloading may restore earlier counts. Download any results before leaving the page.</p>
      {hasPendingTally(borough) && <button type="button" className="fe-button" onClick={() => update(tally, 'Storage checked.')}>Retry saving</button>}
    </div> : !invalid && <p className="fs-storage">This tab saves counts and the last choice for Undo. Your counts stay here when you share the pilot link. Download them before closing the tab.</p>}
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
      <p>For a practice run, ask a reader of the interview language to explain the terms in their own words before counting volunteers.</p>
      <div className="fs-actions">
        <a className="fe-button fe-ink" href={reportPdfFilename(fieldCard.path)} download={reportPdfFilename(fieldCard.filename)}>Download field card PDF</a>
        <a className="fe-button" href={tallyTemplate.url} download={tallyTemplate.download}>Get a blank tally (Excel)</a>
        <a className="fe-button fe-ink" lang="bn" href={reportPdfFilename(bengaliCard.path)} download={reportPdfFilename(bengaliCard.filename)}>বাংলা কার্ডের PDF ডাউনলোড করুন</a>
        <a className="fe-button fe-ink" lang="ar" dir="rtl" href={reportPdfFilename(arabicCard.path)} download={reportPdfFilename(arabicCard.filename)}>نزّل البطاقة العربية بصيغة PDF</a>
        <a className="fe-button" href={fieldCard.path} target="_blank" rel="noopener noreferrer">Open the field card</a>
        <a className="fe-button" href={fieldCard.path} download={fieldCard.filename}>Save for offline use</a>
        <a className="fe-button" lang="bn" href={bengaliCard.path} target="_blank" rel="noopener noreferrer">{screeningBengali.card.openLabel}</a>
        <a className="fe-button" lang="bn" href={bengaliCard.path} download={bengaliCard.filename}>{screeningBengali.card.saveLabel}</a>
        <a className="fe-button" lang="ar" dir="rtl" href={arabicCard.path} target="_blank" rel="noopener noreferrer">{screeningArabic.card.openLabel}</a>
        <a className="fe-button" lang="ar" dir="rtl" href={arabicCard.path} download={arabicCard.filename}>{screeningArabic.card.saveLabel}</a>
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
      {!full && <a href={paidPilotRoute(borough).path}>Compare paid pilots</a>}
      <a href="/nyc/investing#fi-demand">See NYC investing evidence</a>
      <a href="/nyc/investing?filter=screening">Compare screening services</a>
      {borough ? <a href={boroughInvestingPlanPath(borough) + '?day=90'}>Open the {boroughPlanTitle(borough)}</a> :
        <a href={boroughInvestingPlansPath}>Choose a borough for your launch plan</a>}
      {workspaceConfig && <a href="/#/client">Open the private workspace for paid pilots</a>}
    </nav>
  </article>;
}
