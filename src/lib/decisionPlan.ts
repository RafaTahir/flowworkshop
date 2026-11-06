import { MAX_BUDGET_SNAPSHOT_CHARS, type BudgetReview } from './budgetReview.ts';
import { FEASIBILITY_GATES, EMPTY_FEASIBILITY, isPublicSourceUrl, type FeasibilityRecord, type FeasibilityStatus } from './feasibility.ts';
import { CRITERIA, EMPTY_COST, nonNegativeNumber, type CostScenario } from './decisionMath.ts';
export interface DecisionPlan { version:1; business:string; model:string; sector:string; goal:string; timeframe:string; weights:Record<string,number>; scores:Record<string,Record<string,number>>; scoreScopes:Record<string,Record<string,string>>; notes:Record<string,string>; costs:Record<string,CostScenario>; feasibility:Record<string,Record<string,FeasibilityRecord>>; budgetReviews:Record<string,BudgetReview> }
export const DECISION_STORAGE_KEY='flow-global-decision-v1';
export const CURRENCIES=['USD','EUR','GBP','SGD','MYR','AUD','CAD','AED','JPY','INR','ZAR'] as const;
export const BUSINESS_MODELS=['Digital / remote','Local service','Retail / hospitality','Manufacturing / logistics','Professional services','Regional headquarters','Other'];
export function emptyDecisionPlan():DecisionPlan{return{version:1,business:'',model:'',sector:'',goal:'',timeframe:'',weights:Object.fromEntries(CRITERIA.map(c=>[c.id,c.weight])),scores:{},scoreScopes:{},notes:{},costs:{},feasibility:{},budgetReviews:{}};}
function record(value:unknown):Record<string,unknown>|null{return value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;}
function own(o:Record<string,unknown>|null,key:string){return o&&Object.prototype.hasOwnProperty.call(o,key)?o[key]:undefined;}
function bounded(value:unknown,max:number){return typeof value==='string'?value.slice(0,max):'';}
/** Accept only known fields and known cities. Stored JSON is never trusted as runtime state. */
export function parseDecisionPlan(raw:unknown,validCities:readonly string[]):DecisionPlan{
 const out=emptyDecisionPlan(),input=record(raw);if(!input||own(input,'version')!==1)return out;
 for(const key of ['business','sector','timeframe'] as const)out[key]=bounded(own(input,key),100);
 out.goal=bounded(own(input,'goal'),400);const model=own(input,'model');out.model=typeof model==='string'&&BUSINESS_MODELS.includes(model)?model:'';
 const budgetReviews=record(own(input,'budgetReviews'));
 const feasibility=record(own(input,'feasibility'));
 const scoreScopes=record(own(input,'scoreScopes'));
 const weights=record(own(input,'weights')),scores=record(own(input,'scores')),notes=record(own(input,'notes')),costs=record(own(input,'costs'));
 for(const criterion of CRITERIA){const weight=own(weights,criterion.id);if(typeof weight==='number'&&Number.isFinite(weight)&&weight>=0&&weight<=100)out.weights[criterion.id]=weight;}
 for(const id of validCities){
  if(['__proto__','prototype','constructor'].includes(id))continue;
  const budget=record(own(budgetReviews,id));if(budget){const url=bounded(own(budget,'sourceUrl'),2000);out.budgetReviews[id]={note:bounded(own(budget,'note'),3000),sourceUrl:isPublicSourceUrl(url)?url:'',reviewedOn:bounded(own(budget,'reviewedOn'),10),snapshotKey:bounded(own(budget,'snapshotKey'),MAX_BUDGET_SNAPSHOT_CHARS)};}
  const cityScopes=record(own(scoreScopes,id));if(cityScopes){const clean:Record<string,string>={};for(const c of CRITERIA){const v=own(cityScopes,c.id);if(typeof v==='string')clean[c.id]=v.slice(0,4096);}out.scoreScopes[id]=clean;}
  const cityScores=record(own(scores,id));if(cityScores){const clean:Record<string,number>={};for(const c of CRITERIA){const n=own(cityScores,c.id);if(typeof n==='number'&&Number.isInteger(n)&&n>=1&&n<=5)clean[c.id]=n;}out.scores[id]=clean;}
  const note=own(notes,id);if(typeof note==='string')out.notes[id]=note.slice(0,12000);
  const gates=record(own(feasibility,id));if(gates){const clean:Record<string,FeasibilityRecord>={};for(const gate of FEASIBILITY_GATES){const item=record(own(gates,gate.id));if(!item)continue;const value={...EMPTY_FEASIBILITY};const status=own(item,'status');if(typeof status==='string'&&['unknown','needs_advice','confirmed','not_applicable'].includes(status))value.status=status as FeasibilityStatus;value.note=bounded(own(item,'note'),3000);const scope=own(item,'scopeKey');if(typeof scope==='string')value.scopeKey=scope.slice(0,4096);const url=bounded(own(item,'sourceUrl'),2000);value.sourceUrl=isPublicSourceUrl(url)?url:'';const date=bounded(own(item,'reviewedOn'),10);if(/^\d{4}-\d{2}-\d{2}$/.test(date))value.reviewedOn=date;clean[gate.id]=value;}out.feasibility[id]=clean;}
  const cost=record(own(costs,id));if(cost){const clean={...EMPTY_COST};const currency=own(cost,'currency');
   const hasAmounts=['setup','rent','payroll','services','other','cash'].some(key=>{const value=own(cost,key);return value!==undefined&&value!=='';});
   // Never relabel an existing financial assumption as the default currency.
   // Empty legacy records can still open; unsupported records require recovery.
   if((currency!==undefined&&(typeof currency!=='string'||!(CURRENCIES as readonly string[]).includes(currency)))||(currency===undefined&&hasAmounts))throw new Error('This workspace has a cost scenario with a missing or unsupported currency. No currency conversion was performed. Keep the original record; confirm its currency before restoring.');
   if(typeof currency==='string')clean.currency=currency;
   for(const key of ['setup','rent','payroll','services','other','cash'] as const){const rawValue=own(cost,key);if(typeof rawValue==='string'&&(rawValue===''||nonNegativeNumber(rawValue)!==null))clean[key]=rawValue;}
   out.costs[id]=clean;
  }
 }
 return out;
}
