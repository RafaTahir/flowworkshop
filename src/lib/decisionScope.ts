import { CRITERIA, weightedPreference } from './decisionMath.ts';
import type { DecisionPlan } from './decisionPlan.ts';
export function decisionScopeKey(brief:Pick<DecisionPlan,'model'|'sector'|'goal'|'timeframe'>){return JSON.stringify([brief.model,brief.sector,brief.goal,brief.timeframe].map(value=>value.trim().replace(/\s+/g,' ').toLowerCase()));}
export function scopedPreference(plan:DecisionPlan,cityId:string){
 const scope=decisionScopeKey(plan),scores:Record<string,number>={};
 for(const criterion of CRITERIA)if(plan.scoreScopes[cityId]?.[criterion.id]===scope)scores[criterion.id]=plan.scores[cityId]?.[criterion.id];
 return weightedPreference(scores,plan.weights);
}
export function ratingsNeedReview(plan:DecisionPlan,cityId:string){const scope=decisionScopeKey(plan);return CRITERIA.some(c=>plan.scores[cityId]?.[c.id]>=1&&plan.scoreScopes[cityId]?.[c.id]!==scope);}
