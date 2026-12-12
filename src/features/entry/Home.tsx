import { ArrowRight, BookOpen, Building2, LibraryBig, MapPinned, MapPin } from 'lucide-react';

import { GLOBE_CITIES } from '../../data/globeCities';
import { actionStepIds, usePlanTracking } from './actionProgress';
import { boroughPlanTitle, entryHref } from './planBookmarks';
import { boroughInvestingPlanPath, homeInvestingPlanLink } from './boroughInvestingRoute';
import { nycStarterChecklist } from './planMetadata';
import './homeResume.css';

export default function Home() {
  const workspace = usePlanTracking();
  const inProgress = workspace.plans.flatMap(plan => {
    if (!plan.completed.length || plan.completed.length >= actionStepIds.length) return [];
    const city = GLOBE_CITIES.find(item => item.id === plan.cityId);
    return city ? [{ plan, city }] : [];
  });
  const sole = inProgress.length === 1 ? inProgress[0] : null;
  const resumeHref = sole?.plan.borough ? boroughInvestingPlanPath(sole.plan.borough)
    : sole ? entryHref(sole.city.id, sole.plan.industry) : '#/saved';
  return <div className="fe-wrap fe-home">
    {inProgress.length > 0 && <a className="fe-home-resume" href={resumeHref}>
      <span><strong>{sole ? 'Continue your plan' : 'Open Saved work'}</strong>
        <small>{sole ? (sole.plan.borough ? boroughPlanTitle(sole.plan.borough) : sole.city.name) + ' · ' + sole.plan.completed.length + ' of ' + actionStepIds.length + ' tasks complete'
          : inProgress.length + ' plans in progress'}{(!workspace.readable || workspace.pending > 0) && ' · In this tab'}</small>
      </span><span aria-hidden="true">→</span>
    </a>}
    <section className="fe-hero" aria-labelledby="fe-home-title">
      <img className="fe-hero-image" src="/cities/nyc-east-river.webp" alt="" fetchPriority="high"/>
      <div className="fe-hero-copy">
        <h1 id="fe-home-title">Enter New York<br/><em>with a plan.</em></h1>
        <p>Get a downloadable 90-day checklist with local evidence and a first offer to test.</p>
        <div className="fe-home-plan-actions">
          <a className="fe-button fe-primary" href="#/entry/new-york"><BookOpen size={18} aria-hidden="true"/>Open the New York market-entry plan</a>
          <a className="fe-button fe-home-investing-link" href={homeInvestingPlanLink.url}
            aria-labelledby="fe-home-investing-title" aria-describedby="fe-home-investing-description">
            <span><strong id="fe-home-investing-title">{homeInvestingPlanLink.title}</strong>
              <small id="fe-home-investing-description">{homeInvestingPlanLink.description}</small></span>
            <ArrowRight size={17} aria-hidden="true"/>
          </a>
        </div>
        <div className="fe-home-plan-links">
          <a className="fe-hero-secondary" href={nycStarterChecklist.path.replace(/\.txt$/, '.pdf')} download={nycStarterChecklist.filename.replace(/\.txt$/, '.pdf')}>{nycStarterChecklist.label} (PDF)</a>
          <a className="fe-hero-secondary" href="#/markets">Explore another market</a>
        </div>
      </div>
      <a className="fe-photo-credit" aria-label="Lower Manhattan photo credit and source" href="https://commons.wikimedia.org/wiki/File:Lower_Manhattan-East_River.jpg" target="_blank" rel="noreferrer"><MapPin size={13}/> Lower Manhattan</a>
    </section>
    <nav className="fe-plan-preview" aria-label="Preview the New York plan">
      <a href="#/entry/new-york?day=30"><small>By day 30</small><strong>Identify your first customers</strong><ArrowRight aria-hidden="true"/></a>
      <a href="#/entry/new-york?day=60"><small>By day 60</small><strong>Run one small pilot</strong><ArrowRight aria-hidden="true"/></a>
      <a href="#/entry/new-york?day=90"><small>By day 90</small><strong>Decide whether to expand</strong><ArrowRight aria-hidden="true"/></a>
    </nav>
    <div className="fe-section-head"><h2>Explore the research</h2></div>
    <div className="fe-paths">
      <a className="fe-path fe-path-feature" href="/nyc/muslim-markets?layer=affiliation"><MapPinned/><div><h3>Muslim markets in New York</h3><p>Compare Muslim affiliation across five boroughs and explore local evidence for halal investing.</p></div></a>
      <a className="fe-path" href="/nyc/industries"><Building2/><div><h3>NYC industries</h3><p>Compare demand, competitors, and rules across the city’s economy.</p></div></a>
      <a className="fe-path" href="#/nyc/sources"><LibraryBig/><div><h3>Research sources</h3><p>Find the original datasets and see which questions each one can answer.</p></div></a>
    </div>
    <aside className="fe-home-insight"><div><p className="fe-overline">New York City · Household finances</p><h2>Could customers fund an investing account?</h2><p>The city estimated that 7.0% of households lived without a bank account in 2023. The share varied across the five boroughs.</p></div><a className="fe-button" href="#/nyc/sources?topic=households">Compare the borough estimates</a></aside>
  </div>;
}
