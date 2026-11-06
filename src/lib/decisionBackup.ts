import { parseDecisionPlan, type DecisionPlan } from './decisionPlan.ts';
export const BACKUP_FORMAT='flow-location-workspace';
export const MAX_BACKUP_BYTES=8*1024*1024;
export interface DecisionBackup { format:typeof BACKUP_FORMAT;version:1;exportedAt:string;shortlist:string[];plan:DecisionPlan }
export function createDecisionBackup(plan:DecisionPlan,shortlist:string[],validCities:readonly string[],exportedAt:string):DecisionBackup{
 const backup:DecisionBackup={format:BACKUP_FORMAT,version:1,exportedAt:exportedAt.slice(0,30),shortlist:[...new Set(shortlist.filter(id=>validCities.includes(id)))],plan:parseDecisionPlan(plan,validCities)};
 if(new TextEncoder().encode(JSON.stringify(backup,null,2)).length>MAX_BACKUP_BYTES)throw new Error('This workspace exceeds the supported backup size. Shorten long notes before exporting.');
 return backup;
}
export function readDecisionBackup(text:string,validCities:readonly string[]):DecisionBackup{
 if(new TextEncoder().encode(text).length>MAX_BACKUP_BYTES)throw new Error('This file is too large. Flow workspace backups must be under 8 MB.');
 let raw;try{raw=JSON.parse(text);}catch{throw new Error('This is not valid JSON. Choose a Flow workspace backup.');}
 if(!raw||raw.format!==BACKUP_FORMAT||raw.version!==1||!raw.plan||raw.plan.version!==1||!Array.isArray(raw.shortlist))throw new Error('This file is not a supported Flow workspace backup.');
 return createDecisionBackup(raw.plan,raw.shortlist,validCities,typeof raw.exportedAt==='string'?raw.exportedAt.slice(0,30):'Unknown date');
}
