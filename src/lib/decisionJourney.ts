import type { DecisionPlan } from './decisionPlan.ts';
import type { GlobeCity } from '../data/globeCities.ts';
import { buildDecisionBrief } from './decisionBrief.ts';
export type DecisionDestination='profile'|'shortlist'|'Brief'|'Feasibility'|'Priorities'|'Cost scenarios'|'Evidence';
export interface JourneyAction { target:DecisionDestination; title:string; detail:string; button:string }
/** Research navigation only. Never ranks cities, recommends launch or fills missing evidence. */
export function buildDecisionJourney(plan:DecisionPlan,cities:GlobeCity[],today:string){
 const brief=buildDecisionBrief(plan,cities,today),rows=brief.cities;
 const reviewedBudgets=rows.filter(row=>row.budgetReview.state==='recorded').length;
 const ratingCount=rows.reduce((n,row)=>n+row.ratings.filter(rating=>rating.current).length,0);
 const notesCount=rows.filter(row=>row.notes).length;
 const steps=[
  {target:'profile' as const,title:'Define the decision',value:`${4-brief.missingBriefFields.length} / 4`,detail:'Business-scope fields recorded'},
  {target:'Feasibility' as const,title:'Investigate feasibility',value:`${brief.documented} / ${brief.gateCount}`,detail:'Dated records for this brief'},
  {target:'Cost scenarios' as const,title:'Explain the economics',value:`${reviewedBudgets} / ${cities.length}`,detail:'Whole-budget reviews recorded'},
  {target:'Priorities' as const,title:'Weigh the trade-offs',value:`${ratingCount} / ${cities.length*5}`,detail:'Ratings for the current brief'},
 ];
 let next:JourneyAction;
 if(!cities.length)next={target:'shortlist',title:'Choose a place to investigate.',detail:'Start with a city you are seriously considering. You can compare up to four; adding one does not rate or recommend it.',button:'Choose a city'};
 else if(brief.missingBriefFields.length)next={target:'profile',title:'Give the research a clear question.',detail:`Still to describe: ${brief.missingBriefFields.map(f=>f.label.toLowerCase()).join(', ')}. These details give later evidence a scope.`,button:'Complete the business brief'};
 else if(brief.advice)next={target:'Feasibility',title:'Resolve the specialist questions.',detail:`${brief.advice} feasibility ${brief.advice===1?'record is':'records are'} marked for advice. Keep the unresolved conditions visible before weighing preferences.`,button:'Review the advice questions'};
 else if(rows.some(row=>row.review))next={target:'Feasibility',title:'Recheck the evidence that changed.',detail:'Some recorded findings no longer match the current business scope or evidence. Review the actual finding and source, then set its review date again.',button:'Review feasibility evidence'};
 else if(rows.some(row=>row.totals.shortfall||(row.fundingGap!==null&&row.fundingGap>0)))next={target:'Cost scenarios',title:'Understand the cash gap.',detail:'At least one city’s assumptions leave a setup or twelve-month cash gap. Validate funding and revenue separately; neither is modeled here.',button:'Inspect the cost scenarios'};
 else if(brief.documented<brief.gateCount)next={target:'Feasibility',title:'Investigate the practical blockers.',detail:`${brief.gateCount-brief.documented} feasibility ${brief.gateCount-brief.documented===1?'record still needs':'records still need'} support. Look at entity, people, activity and premises before treating a preference as feasible.`,button:'Open feasibility research'};
 else if(brief.completeCosts<cities.length)next={target:'Cost scenarios',title:'Put evidence behind the budget.',detail:'Some setup, monthly-cost or starting-cash inputs are missing or invalid. Use sourced quotes or explicit assumptions, with deliberate zeros where appropriate.',button:'Build the cost scenarios'};
 else if(reviewedBudgets<cities.length)next={target:'Cost scenarios',title:'Review where the budgets came from.',detail:'Amounts alone do not validate a budget. Explain the source and assumptions, check the current brief, and record a review date.',button:'Review budget provenance'};
 else if(rows.some(row=>row.preference===null))next={target:'Priorities',title:'Make your preferences explainable.',detail:'Some ratings or weights are missing, invalid or need review for this brief. A preference is your judgment, not market quality or permission to launch.',button:'Review priorities and ratings'};
 else if(notesCount<cities.length)next={target:'Evidence',title:'Keep the reasoning with the scores.',detail:'At least one city has no general evidence notes. Record what supports your judgments and what remains uncertain, without sensitive personal details.',button:'Capture the reasoning'};
 else next={target:'Brief',title:'Read the case with a critical eye.',detail:'The research record has inputs, not independent validation. Check assumptions, source age and remaining conditions with the responsible decision-maker and advisers.',button:'Read the decision brief'};
 return {steps,next,notesCount,reviewedBudgets};
}
