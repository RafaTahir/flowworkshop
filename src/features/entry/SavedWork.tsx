import { ArrowUpRight, Bookmark, NotebookPen } from 'lucide-react';
import { GLOBE_CITIES } from '../../data/globeCities';
import { buildActionPlan, checklistStatus } from './actionPlan';
import { usePlanTracking } from './actionProgress';
import { ProgressNotice } from './ProgressNotice';
import { entryHref, industryChoices } from './selection';
import './actionProgress.css';

export default function SavedWork() {
  const workspace = usePlanTracking();
  const plans = workspace.plans.flatMap(record => {
    const city = GLOBE_CITIES.find(item => item.id === record.cityId);
    if (!city) return [];
    const choice = industryChoices(city).find(item => item.id === record.industry);
    const plan = buildActionPlan(city, choice?.id ?? 'all', choice?.label ?? 'All industries');
    const status = checklistStatus(plan.phases, record.completed);
    return [{ ...record, city: city.name, label: choice?.label ?? record.industry, status }];
  });
  return <div className="fe-wrap fe-page"><a className="fe-back" href="#/">‹ Home</a>
    <h1>Saved work</h1><p className="fe-lede">Pick up a checklist where you left off or reopen a plan you bookmarked.</p>
    <h2>Market-entry plans</h2>
    <ProgressNotice readable={workspace.readable} pending={workspace.pending}/>
    {plans.length ? <div className="fe-choice-grid">{plans.map(plan => <a className="fe-choice fe-saved-plan"
      key={entryHref(plan.cityId, plan.industry)} href={entryHref(plan.cityId, plan.industry)}>
      <div><strong>{plan.city}</strong> <span>{plan.label}</span>
        <small>{plan.status.done} of {plan.status.total} tasks complete</small>
        <progress aria-label="Checklist progress" value={plan.status.done} max={plan.status.total}/>
        <small>{plan.status.next ? 'Next · ' + plan.status.next.title : 'All tasks complete'}</small>
      </div>
      {plan.bookmarked ? <Bookmark size={18} aria-label="Bookmarked"/> : <ArrowUpRight size={18} aria-hidden="true"/>}
    </a>)}</div> : <p>Save a plan or check off its first task to find it here. <a href="#/entry/new-york">Open the New York plan</a></p>}
    <h2>Existing workspaces</h2><div className="fe-choice-grid">{[
      ['Shortlisted cities & decisions', '#/plans'], ['Market plans & notes', '#/plan'], ['Evidence notebook', '#/plan/notebook'], ['Private client workspace', '#/client']
    ].map(([label, href]) => <a className="fe-choice" href={href} key={href}><NotebookPen aria-hidden="true"/><strong>{label}</strong></a>)}</div>
  </div>;
}
