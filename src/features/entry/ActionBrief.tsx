import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, Bookmark, Building2, Check, Download, Link2, MapPinned, Sheet, SlidersHorizontal } from 'lucide-react';
import type { GlobeCity } from '../../data/globeCities';
import { downloadText } from '../../lib/downloadText';
import { downloadPlanPdf } from './actionPlanPdf';
import { screeningPilotPath } from '../pilot/screeningPilotRoute';
import { investingPlanBorough, savedAtlasPath } from '../../lib/publicResearchLocation';
import { buildActionPlan, checklistStatus, formatActionPlan } from './actionPlan';
import { buildBoroughInvestingPlan } from './boroughInvestingPlan';
import { BoroughSnapshot } from './BoroughEvidence';
import { screeningRuleChangeLink } from './screeningExample';
import { boroughInvestingFilename, boroughInvestingPlanPath, boroughInvestingPlansPath } from './boroughInvestingRoute';
import { boroughPlanTitle } from './planBookmarks';
import { paidPilotRoute } from '../pilot/paidPilotGuide';
import { buyerBriefPath } from '../resources/procurement';
import { atlasPath, type AtlasBoroughId } from '../nyc/boroughAtlasRoute';
import { planTracker, usePlanTracking, type ActionStepId } from './actionProgress';
import { actionPlanFilename, allIndustriesOption } from './planMetadata';
import { ProgressNotice } from './ProgressNotice';
import { entryHref, industryChoices } from './selection';
import './actionProgress.css';

type DownloadLocation = 'header' | 'checklist';
type PlanDownload = { location: DownloadLocation; copyText?: string; tracker?: boolean };

export default function ActionBrief({ city, industry, day, borough }: { city: GlobeCity; industry: string; day?: string | null; borough?: AtlasBoroughId }) {
  const option = industryChoices(city).find(item => item.id === industry);
  const { id: chosen, label: industryLabel } = option ?? allIndustriesOption;
  const plan = useMemo(() => borough ? buildBoroughInvestingPlan(borough) : buildActionPlan(city, chosen, industryLabel), [city, chosen, industryLabel, borough]);
  const workspace = usePlanTracking();
  const tracked = workspace.plans.find(row => row.cityId === city.id && row.industry === chosen && row.borough === borough);
  const completed = tracked?.completed ?? [];
  const saved = tracked?.bookmarked ?? false;
  const status = checklistStatus(plan.phases, completed);
  const next = status.next;
  const mapOrigin = window.history.state?.flowAtlasReturn;
  const boroughEvidence = borough && (investingPlanBorough(mapOrigin) === borough ? savedAtlasPath(mapOrigin) : null);
  const selection = { cityId: city.id, industry: chosen, borough };
  const tiles = useRef(new Map<ActionStepId, HTMLButtonElement>());
  const phaseHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!phaseHeading.current) return;
    const frame = window.requestAnimationFrame(() => phaseHeading.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [day]);
  const [message, setMessage] = useState('');
  const [planDownload, setPlanDownload] = useState<PlanDownload | null>(null);
  const copyText = useRef<HTMLTextAreaElement>(null);
  const [showLink, setShowLink] = useState(false);
  const [exporting, setExporting] = useState(false);
  const publicLink = 'https://flowworkshop.vercel.app' + (borough ? boroughInvestingPlanPath(borough) : '/' + entryHref(city.id, chosen));
  const progressKey = completed.join(',');

  useEffect(() => { setPlanDownload(null); }, [progressKey]);
  useEffect(() => {
    const output = copyText.current;
    if (!planDownload?.copyText || !output) return;
    output.focus();
    output.select();
  }, [planDownload]);

  function toggleSaved() {
    setPlanDownload(null);
    planTracker.set(selection, 'bookmark', !saved);
    const state = planTracker.getSnapshot();
    if (state.pending || !state.readable) { setMessage(''); return; }
    setMessage(saved
      ? (completed.length ? 'Bookmark removed. Your checklist is still in Saved work.' : 'Removed from saved work.')
      : 'Saved on this device.');
  }

  async function download(location: DownloadLocation, format: 'pdf' | 'text' | 'xlsx') {
    const filename = borough ? boroughInvestingFilename(borough) : actionPlanFilename(city.id, chosen);
    setMessage('');
    setPlanDownload(null);
    setExporting(true);
    try {
      if (format === 'pdf') {
        const title = borough ? boroughPlanTitle(borough) : city.name + ' 90-day launch plan';
        await downloadPlanPdf(filename, plan, completed, title);
      } else if (format === 'xlsx') {
        const [{ actionPlanWorkbook }, { downloadSelectionWorkbook }] = await Promise.all([
          import('./actionPlanWorkbook'), import('../../lib/selectionWorkbook'),
        ]);
        await downloadSelectionWorkbook(filename.replace(/\.txt$/, '.xlsx'), actionPlanWorkbook(plan, completed, publicLink));
      } else {
        downloadText(filename, formatActionPlan(plan, completed));
      }
      setPlanDownload({ location, tracker: format === 'xlsx' });
    } catch {
      setPlanDownload({ location, copyText: formatActionPlan(plan, completed) });
    } finally {
      setExporting(false);
    }
  }

  function downloadFeedback(location: DownloadLocation) {
    const result = planDownload?.location === location ? planDownload : null;
    let notice = location === 'header' ? message : '';
    if (result) notice = result.copyText ? 'The download could not start. Copy the plan text below.' : 'Download requested.';
    if (result?.tracker) notice = 'Open Tasks in Excel to assign owners, set dates and update progress. Changes stay in your workbook.';
    return <>
      <p className="fe-feedback" role="status">{notice}</p>
      {result?.copyText && <textarea ref={copyText} className="fe-copyable-text" rows={8} readOnly
        aria-label="Plan text for copying" value={result.copyText}/>}
    </>;
  }

  async function copyLink() {
    setPlanDownload(null);
    try {
      await navigator.clipboard.writeText(publicLink);
      setShowLink(false);
      setMessage('Copied a link to the public plan. Checklist progress stays in this browser.');
    } catch {
      setShowLink(true);
      setMessage('Copy the public plan link below.');
    }
  }

  const nextTask = next ?
    <button type="button" className="fe-next-task" aria-labelledby="next-action-day next-action-title"
      aria-describedby={borough ? undefined : 'next-action-detail'} onClick={() => tiles.current.get(next.id)?.focus()}>
      <span className="fe-next-task-text">
        <span id="next-action-day" className="fe-next-task-day">View next task · By day {next.day}</span>
        <strong id="next-action-title">{next.title}</strong>
        {!borough && <span id="next-action-detail" className="fe-next-task-detail">{next.detail}</span>}
      </span>
      <ArrowDown size={18} aria-hidden="true"/>
    </button> :
    <p className="fe-next-task fe-finished"><Check size={18} aria-hidden="true"/>
      <strong>{borough ? 'Plan complete.' : 'Plan complete. Download your checklist and market evidence.'}</strong>
    </p>;

  return <article className="fe-wrap fe-page fe-brief">
    <a className="fe-back" href="#/">‹ Home</a>
    <header>
      {!borough && <p className="fe-overline">Market-entry action plan</p>}
      <h1>{borough ? boroughPlanTitle(borough) : city.name}</h1>
      <p className="fe-lede">{borough
        ? 'Download a 90-day checklist with local evidence, pilot steps and your current progress.'
        : plan.industry + ' · ' + status.overview}</p>
    </header>
    {!borough && nextTask}
    <div className="fe-actions">
      <button className="fe-button fe-ink fe-plan-download" aria-label="Download plan PDF" type="button" disabled={exporting} onClick={() => void download('header', 'pdf')}>
        <Download size={17} aria-hidden="true"/><span><span className="fe-plan-verb">Download </span>plan PDF</span>
      </button>
      <button className="fe-button fe-plan-download" type="button" disabled={exporting} onClick={() => void download('header', 'xlsx')}>
        <Sheet size={17} aria-hidden="true"/>Track in Excel
      </button>
      <button className="fe-small-link fe-text-export" type="button" title="Download plain text" disabled={exporting} onClick={() => void download('header', 'text')}>
        Download plan<span aria-hidden="true"> (.txt)</span>
      </button>
      <button className="fe-button" aria-pressed={saved} onClick={toggleSaved}>
        {saved ? <Check size={16} aria-hidden="true"/> : <Bookmark size={16} aria-hidden="true"/>}{saved ? 'Saved' : 'Save plan'}
      </button>
      <button type="button" className="fe-small-link" onClick={() => void copyLink()}><Link2 size={15} aria-hidden="true"/>Copy public link</button>
      <a className="fe-small-link" href={borough ? boroughInvestingPlansPath : '#/markets/' + city.id}>
        <SlidersHorizontal size={15} aria-hidden="true"/>{borough ? 'Choose another borough' : 'Change industry'}
      </a>
    </div>
    {downloadFeedback('header')}
    {showLink && <a className="fe-copyable-link" href={publicLink}>{publicLink}</a>}
    {borough && nextTask}
    <ProgressNotice readable={workspace.readable} pending={workspace.pending}/>
    {!option && <p className="fe-status">This industry is unavailable for {city.name}. Showing the all-industry plan.</p>}
    {city.id === 'new-york' && <div className="fe-crosslinks">
      {chosen === '52' && !borough ? <a href={boroughInvestingPlansPath}><MapPinned aria-hidden="true"/>Choose a halal investing launch plan</a>
        : <a href={boroughEvidence ?? (borough ? atlasPath({ borough, layer: 'finance' }) : '/nyc/muslim-markets')}><MapPinned aria-hidden="true"/>{borough ? 'Open the borough evidence' : 'Muslim markets in New York'}</a>}
      {borough ? <a href="/nyc/investing#fi-products"><Building2 aria-hidden="true"/>Compare investing products</a>
        : <a href={'/nyc/industries' + (chosen !== 'all' ? '/' + chosen : '')}><Building2 aria-hidden="true"/>{chosen === 'all' ? 'Research all 20 industries' : 'Open the industry evidence'}</a>}
    </div>}

    {borough && <BoroughSnapshot borough={borough}/>}
    <section className="fe-tracker" aria-labelledby="checklist-heading">
      <div className="fe-tracker-head">
        <div><h2 id="checklist-heading">Your {status.days}-day plan</h2>
          <p>Tap a task when you finish. Find your progress in <a href="#/saved">Saved work</a>.</p>
        </div>
        <div className="fe-tracker-progress">
          <strong aria-live="polite" aria-atomic="true">{status.done} of {status.total} tasks complete</strong>
          <progress aria-label="Action plan progress" value={status.done} max={status.total}/>
        </div>
      </div>
      <ol className="fe-milestones">
        {plan.phases.map(phase => <li key={phase.day}>
          <p className="fe-overline">By day {phase.day}</p><h3 tabIndex={-1}
            ref={day === String(phase.day) ? phaseHeading : undefined}>{phase.title}</h3>
          <ul className="fe-task-list">{phase.steps.map(step => {
            const checked = completed.includes(step.id);
            return <li key={step.id}><button type="button" role="checkbox" aria-checked={checked}
              aria-labelledby={'task-' + step.id} aria-describedby={'detail-' + step.id}
              ref={node => { if (node) tiles.current.set(step.id, node); else tiles.current.delete(step.id); }}
              onClick={() => { setMessage(''); planTracker.set(selection, step.id, !checked); }}>
              <span className="fe-check-mark" aria-hidden="true">{checked && <Check size={15}/>}</span>
              <span><strong id={'task-' + step.id}>{step.title}</strong><span id={'detail-' + step.id}>{step.detail}</span></span>
            </button></li>;
          })}</ul>
          <p className="fe-outcome"><strong>What you’ll create</strong> {phase.deliverable}</p>
          {phase.buyerEvidence && <div className="fe-buyer-step">
            <p><strong>{phase.buyerEvidence.title}.</strong> {phase.buyerEvidence.reading}</p>
            <a className="fe-button" href={buyerBriefPath}>Explore City buyers</a>
          </div>}
          {city.id === 'new-york' && chosen === '52' && phase.steps.some(step => step.id === 'pilot') &&
            <a className="fe-button" href={borough ? '/nyc/investing#fi-checks' : '/nyc/investing/pilot'}>{borough ? 'Review the launch requirements' : 'Test stock screening with NYC volunteers'}</a>}
          {borough && phase.day === 30 && <a className="fe-button" href={screeningPilotPath(borough)}>Run the one-question screening test</a>}
          {borough && phase.day === 60 && <a className="fe-button" href={screeningRuleChangeLink.url}>{screeningRuleChangeLink.title}</a>}
          {borough && phase.day === 90 && <a className="fe-button" href={paidPilotRoute(borough).path}>Compare paid pilot results</a>}
        </li>)}
      </ol>
      {!next && <div className="fe-completed-export">
        <button type="button" className="fe-button fe-ink" disabled={exporting} onClick={() => void download('checklist', 'pdf')}>
          <Download size={17} aria-hidden="true"/>Download completed checklist PDF
        </button>
        <button className="fe-button" type="button" disabled={exporting} onClick={() => void download('checklist', 'xlsx')}>
          <Sheet size={17} aria-hidden="true"/>Download completed tracker (Excel)
        </button>
        <button className="fe-small-link fe-text-export" type="button" title="Download plain text" disabled={exporting} onClick={() => void download('checklist', 'text')}>
          Download completed checklist<span aria-hidden="true"> (.txt)</span>
        </button>
        <p>Includes your checked tasks, market evidence and source links.</p>
        {downloadFeedback('checklist')}
      </div>}
    </section>

    <h2>What the evidence says</h2>
    <div className="fe-findings">{plan.findings.map(item => <section key={item.title}>
      <h3>{item.title}</h3><p>{item.reading}</p><small>{item.period}</small>
      <details><summary>Open question and next action</summary><p>{item.gap}</p><p>{item.action}</p></details>
      <ul className="fe-finding-sources" aria-label="Sources">{[{ title: item.source, url: item.url }, ...(item.relatedSources ?? [])].map(source =>
        <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a></li>
      )}</ul>
    </section>)}</div>
    {plan.sectorDetail && <details className="fe-disclosure"><summary>{borough ? 'Borough evidence and pilot resources' : 'Industry evidence included in this download'}</summary><p className="fe-preserve">{plan.sectorDetail}</p></details>}
    {plan.contextCredits.length > 0 && <details className="fe-disclosure"><summary>Sources and reuse notes</summary>{plan.contextCredits.map(line => <p key={line}>{line}</p>)}</details>}
    <div className="fe-crosslinks"><a href={'#/city/' + city.id + '/launch-path'}>Read the {city.name} launch guide</a>
      <a href="#/markets">Choose another market</a>{chosen !== 'all' && <a href={entryHref(city.id)}>All-industry plan</a>}
    </div>
  </article>;
}
