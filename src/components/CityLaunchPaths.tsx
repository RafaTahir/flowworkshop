import { TileSelect } from '../features/voice/AnswerTiles';
import { useState } from 'react';
import { ArrowDownToLine, ArrowUpRight, Route } from 'lucide-react';
import { CITY_LAUNCH_RESEARCH, launchRouteText } from '../data/cityLaunchRoutes';
import './SingaporeLaunchPaths.css';

export default function CityLaunchPaths({ cityId }: { cityId: string }) {
  const research = CITY_LAUNCH_RESEARCH[cityId];
  const [routeId, setRouteId] = useState('');
  const [notice, setNotice] = useState('');
  if (!research) return null;
  const route = research.routes.find(item => item.id === routeId) || research.routes[0];
  const download = () => {
    try {
      const url = URL.createObjectURL(new Blob([launchRouteText(research, route)], { type: 'text/plain;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `flow-${cityId}-${route.id}-research.txt`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice('Download requested. Check your browser’s downloads for the research checklist, source links and caveats.');
    } catch {
      setNotice('The browser could not start the download. The full route and sources remain readable below.');
    }
  };
  return <section className="launch-paths" aria-label={`${research.cityName} sector launch routes`}>
    <div className="launch-paths-heading"><Route size={17} aria-hidden="true" /><div><h2>A route for your actual business</h2><p>{research.cityName} · scoped research · official sources read {route.reviewedAt}</p></div></div>
    {research.routes.length > 1 ? <div className="launch-paths-select">What are you planning?<TileSelect value={route.id} label="What are you planning?" onChoose={answer => { setRouteId(answer); setNotice(''); }}>{research.routes.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</TileSelect></div> : <p className="launch-paths-single"><span>RESEARCH COVERAGE</span><strong>{route.title}</strong></p>}
    <p className="launch-paths-summary">{route.summary}</p>
    <div className="launch-paths-scope"><strong>Applies to</strong><p>{route.appliesTo}</p><details><summary>What this route does not cover</summary><p>{route.outsideScope}</p></details></div>
    <div className="launch-paths-question"><span>THE QUESTION TO RESOLVE</span><p>{route.decisionGate}</p></div>
    {research.policyNotes && <section className="launch-policy-brief" aria-label="Work-route comparison notes"><p className="launch-policy-kicker">BEFORE YOU COMPARE WORK ROUTES</p><h3>Check the date for each rule.</h3><p>Singapore EP research: keep salary definitions and the date for each check separate. Sources read {route.reviewedAt}; no individual eligibility assessment.</p>{research.policyNotes.map(note=><details key={note.id}><summary><span>{note.title}</span><small>{note.summary}</small></summary><ul>{note.points.map(point=><li key={point}>{point}</li>)}</ul><p className="launch-path-caution">{note.caution}</p><div className="launch-policy-links">{note.sourceIds.map(id=>{const source=research.sources[id];return <a key={id} href={source.url} target="_blank" rel="noopener noreferrer">{source.agency} · {source.title}<ArrowUpRight size={12} aria-hidden="true"/></a>;})}</div></details>)}</section>}
    <ol>{route.steps.map((step, index) => <li key={step.id}><details><summary><span>{String(index + 1).padStart(2, '0')}</span><h3>{step.title}</h3></summary><div className="launch-path-step">
      {step.scope && <p className="launch-path-step-scope">Scope: {step.scope}</p>}
      <p className="launch-path-action">{step.action}</p><strong>What the official guidance says</strong><p>{step.finding}</p><strong>When this matters</strong><p>{step.appliesWhen}</p>
      <div className="launch-path-evidence"><strong>Evidence to collect</strong><p>{step.evidenceToCollect}</p></div><p className="launch-path-caution">{step.caveat}</p>
      <div className="launch-path-sources">{step.sourceIds.map(id => { const source = research.sources[id]; return <div key={id}><a href={source.url} target="_blank" rel="noopener noreferrer"><span>{source.title}<small>{source.agency} · read {source.readAt}</small></span><ArrowUpRight size={13} aria-hidden="true" /></a>{source.scope && <p>{source.scope}</p>}{source.policyDates && <details className="launch-policy-dates"><summary>Dates in this source</summary><ul>{source.policyDates.map(item => <li key={`${item.date}:${item.meaning}`}><strong>{item.date}</strong> · {item.meaning}</li>)}</ul></details>}</div>; })}</div>
    </div></details></li>)}</ol>
    <button className="atlas-secondary" onClick={download}><ArrowDownToLine size={15} aria-hidden="true" />Download this research route</button>
    <details className="launch-path-limits"><summary>Research limits and source conflicts</summary><ul>{research.limits.map(line => <li key={line}>{line}</li>)}</ul></details>
    <p role="status" className="launch-path-notice">{notice}</p>
  </section>;
}
