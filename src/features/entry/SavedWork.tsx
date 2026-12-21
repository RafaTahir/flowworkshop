import { ArrowUpRight, Bookmark, NotebookPen } from 'lucide-react';
import { GLOBE_CITIES } from '../../data/globeCities';
import { buildActionPlan, checklistStatus } from './actionPlan';
import { buildBoroughInvestingPlan } from './boroughInvestingPlan';
import { boroughInvestingPlanPath } from './boroughInvestingRoute';
import { boroughPlanTitle } from './planBookmarks';
import { usePlanTracking } from './actionProgress';
import { ProgressNotice } from './ProgressNotice';
import { entryHref, industryChoices } from './selection';
import { workspaceConfig } from '../client/workspaceConfig';
import SavedCities from './SavedCities';
import SavedPairs from './SavedPairs';
import SavedTests from './SavedTests';
import './actionProgress.css';

export default function SavedWork() {
  const workspace = usePlanTracking();
  const plans = workspace.plans.flatMap(record => {
    const city = GLOBE_CITIES.find(item => item.id === record.cityId);
    if (!city) return [];
    const choice = industryChoices(city).find(item => item.id === record.industry);
    const plan = record.borough ? buildBoroughInvestingPlan(record.borough) : buildActionPlan(city, choice?.id ?? 'all', choice?.label ?? 'All industries');
    const status = checklistStatus(plan.phases, record.completed);
    const label = record.borough ? boroughPlanTitle(record.borough) : choice?.label ?? record.industry;
    const href = record.borough ? boroughInvestingPlanPath(record.borough) : entryHref(record.cityId, record.industry);
    return [{ ...record, city: city.name, label, status, href }];
  });
  return <div className="fe-wrap fe-page"><a className="fe-back" href="#/">‹ Home</a>
    <h1>Saved work</h1><p className="fe-lede">Reopen guides, neighbourhood comparisons, field tests and checklists saved in this browser.</p>
    <SavedCities/>
    <SavedPairs/>
    <SavedTests/>
    <h2>Market-entry plans</h2>
    <ProgressNotice readable={workspace.readable} pending={workspace.pending}/>
    {plans.length ? <div className="fe-choice-grid">{plans.map(plan => <a className="fe-choice fe-saved-plan"
      key={plan.href} href={plan.href}>
      <div><strong>{plan.city}</strong> <span>{plan.label}</span>
        <small>{plan.status.done} of {plan.status.total} tasks complete</small>
        <progress aria-label="Checklist progress" value={plan.status.done} max={plan.status.total}/>
        <small>{plan.status.next ? 'Next · ' + plan.status.next.title : 'All tasks complete'}</small>
      </div>
      {plan.bookmarked ? <Bookmark size={18} aria-label="Bookmarked"/> : <ArrowUpRight size={18} aria-hidden="true"/>}
    </a>)}</div> : <p>Save a plan or check off its first task to find it here. <a href="#/entry/new-york">Open the New York plan</a></p>}
    <h2>Existing workspaces</h2><div className="fe-choice-grid">{[
      ['Shortlisted cities & decisions', '#/decide'], ['Market plans & notes', '#/plan'], ['Evidence notebook', '#/plan/notebook'], ...(workspaceConfig ? [['Private client workspace', '#/client']] : [])
    ].map(([label, href]) => <a className="fe-choice" href={href} key={href}><NotebookPen aria-hidden="true"/><strong>{label}</strong></a>)}</div>
  </div>;
}
