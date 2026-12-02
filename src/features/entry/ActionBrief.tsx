import { useEffect, useState } from 'react';
import { Bookmark, Check, Download, SlidersHorizontal, Building2, MapPinned, CalendarDays } from 'lucide-react';
import type { GlobeCity } from '../../data/globeCities';
import { buildActionPlan, formatActionPlan } from './actionPlan';
import { entryHref, industryChoices, saveSelection, readSavedBriefs } from './selection';
import { downloadText } from '../../lib/downloadText';

export default function ActionBrief({ city, industry }: { city: GlobeCity; industry: string }) {
  const option = industryChoices(city).find(item => item.id === industry);
  const chosen = option?.id ?? 'all';
  const plan = buildActionPlan(city, chosen, option?.label ?? 'All industries');
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    const refresh = () => {
      try { setSaved(readSavedBriefs().some(row => row.cityId === city.id && row.industry === chosen)); }
      catch { setSaved(false); }
    };
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [city.id, chosen]);
  function toggleSaved() {
    try { saveSelection({ cityId: city.id, industry: chosen }, !saved); setSaved(!saved); setMessage(saved ? 'Removed from saved work.' : 'Saved on this device.'); }
    catch { setMessage('Browser storage is unavailable. Download the plan to keep a copy.'); }
  }
  const isNY = city.id === 'new-york';
  return <article className="fe-wrap fe-page fe-brief">
    <a className="fe-back" href="#/">‹ Home</a>
    <div className="fe-intro"><div><p className="fe-overline">Market-entry action plan</p>
      <h1>{city.name}</h1><p className="fe-lede">{plan.industry} · Evidence and actions for your first 90 days.</p></div>
      <div className="fe-actions"><button className="fe-button fe-ink" onClick={() => { downloadText('flow-' + city.id + '-' + chosen.replace(/[^a-zA-Z0-9-]/g,'-') + '-plan.txt', formatActionPlan(plan)); setMessage('Your plan is ready to download.'); }}><Download size={17}/>Download plan</button>
      <button className="fe-button" aria-pressed={saved} onClick={toggleSaved}>{saved ? <Check size={16}/> : <Bookmark size={16}/>} {saved ? 'Saved' : 'Save plan'}</button></div></div>
    <p className="fe-feedback" role="status">{message}</p>
    {!option && <p className="fe-status">This industry is unavailable for {city.name}. Showing the all-industry plan.</p>}
    <div className="fe-start"><span className="fe-overline"><CalendarDays size={15}/> Start here</span><h2>{plan.phases[0].title}</h2><p>{plan.phases[0].action}</p><a className="fe-small-link" href={'#/markets/' + city.id}><SlidersHorizontal size={15}/>Change industry</a></div>
    {isNY && <div className="fe-crosslinks"><a href="#/nyc/muslim-markets"><MapPinned/>Muslim markets in New York</a><a href={'#/nyc/industries' + (chosen !== 'all' ? '/' + chosen : '')}><Building2/>{chosen === 'all' ? 'Research all 20 industries' : 'Open the industry evidence'}</a></div>}
    <h2>What the evidence says</h2>
    <div className="fe-findings">{plan.findings.map(item => <section key={item.title}><h3>{item.title}</h3><p>{item.reading}</p><small>{item.period}</small><details><summary>Open question and next action</summary><p>{item.gap}</p><p><strong>Next action</strong> · {item.action}</p></details><a href={item.url} target="_blank" rel="noreferrer">{item.source}</a></section>)}</div>
    <h2>Your 90-day plan</h2><div className="fe-phases">{plan.phases.map(phase => <section key={phase.day}><span className="fe-overline">By day {phase.day}</span><h3>{phase.title}</h3><p>{phase.action}</p><p><strong>Deliverable</strong> · {phase.deliverable}</p></section>)}</div>
    {plan.sectorDetail && <details className="fe-disclosure"><summary>Industry evidence included in this download</summary><p className="fe-preserve">{plan.sectorDetail}</p></details>}
    {plan.contextCredits.length > 0 && <details className="fe-disclosure"><summary>Sources and reuse notes</summary>{plan.contextCredits.map(line => <p key={line}>{line}</p>)}</details>}
    <div className="fe-crosslinks"><a href={'#/city/' + city.id + '/launch-path'}>Read the {city.name} launch guide</a><a href="#/markets">Choose another market</a>{chosen !== 'all' && <a href={entryHref(city.id)}>All-industry plan</a>}</div>
  </article>;
}
