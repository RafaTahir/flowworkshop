import { registerWorkspaceRecovery } from './workspaceRecovery.ts';
import { DECISION_STORAGE_KEY, emptyDecisionPlan, parseDecisionPlan, type DecisionPlan } from './decisionPlan.ts';
type DecisionStorage=Pick<Storage,'getItem'|'setItem'>;
export type DecisionSaveResult='saved'|'unavailable'|'conflict'|'unreadable';
/** Keep failed writes for this visit, and never silently replace a newer tab's saved work. */
export function createDecisionSession(){
 let current:DecisionPlan|undefined,lastKnownRaw:string|null=null,lastSaveSucceeded=true,unreadable=false;
 const reload=(storage:DecisionStorage|undefined,validCities:readonly string[]):DecisionPlan=>{
  if(!storage)throw new Error('Browser storage is unavailable. Your current work is still in this tab.');
  const raw=storage.getItem(DECISION_STORAGE_KEY);lastKnownRaw=raw;
  let value:unknown;try{value=JSON.parse(raw||'null');}catch{unreadable=true;lastSaveSucceeded=false;throw new Error('The saved workspace cannot be read. Keep its original copy before explicitly replacing it.');}
  if(value!==null&&(!value||typeof value!=='object'||Array.isArray(value)||!('version' in value)||value.version!==1)){unreadable=true;lastSaveSucceeded=false;throw new Error('This saved workspace format is unsupported. Keep the original before explicitly replacing it.');}
  let parsed:DecisionPlan;
  try{parsed=parseDecisionPlan(value,validCities);}catch(error){unreadable=true;lastSaveSucceeded=false;throw error;}
  current=parsed;unreadable=false;lastSaveSucceeded=true;return parsed;
 };
 return{
  read(storage:DecisionStorage|undefined,validCities:readonly string[]):DecisionPlan{
   if(current&&!lastSaveSucceeded)return current;
   try{return reload(storage,validCities);}catch{lastSaveSucceeded=false;current??=emptyDecisionPlan();return current;}
  },
  preflight(storage:DecisionStorage|undefined):DecisionSaveResult{
   if(!storage)return'unavailable';
   try{if(storage.getItem(DECISION_STORAGE_KEY)!==lastKnownRaw)return'conflict';return unreadable?'unreadable':'saved';}catch{return'unavailable';}
  },
  save(plan:DecisionPlan,storage:DecisionStorage|undefined):DecisionSaveResult{
   current=plan;
   if(!storage){lastSaveSucceeded=false;return'unavailable';}
   try{
    const actual=storage.getItem(DECISION_STORAGE_KEY),next=JSON.stringify(plan);
    if(actual!==lastKnownRaw&&actual!==next){lastSaveSucceeded=false;return'conflict';}
    if(unreadable){lastSaveSucceeded=false;return'unreadable';}
    storage.setItem(DECISION_STORAGE_KEY,next);lastKnownRaw=next;lastSaveSucceeded=true;return'saved';
   }catch{lastSaveSucceeded=false;return'unavailable';}
  },
  retain(plan:DecisionPlan):void{current=plan;lastSaveSucceeded=false;},
  unreadableCopy():string|null{return unreadable?lastKnownRaw:null;},
  replaceUnreadable(plan:DecisionPlan,storage:DecisionStorage|undefined):DecisionSaveResult{
   current=plan;if(!storage){lastSaveSucceeded=false;return'unavailable';}
   try{const actual=storage.getItem(DECISION_STORAGE_KEY);if(!unreadable||actual!==lastKnownRaw){lastSaveSucceeded=false;return'conflict';}const next=JSON.stringify(plan);storage.setItem(DECISION_STORAGE_KEY,next);lastKnownRaw=next;lastSaveSucceeded=true;unreadable=false;return'saved';}catch{lastSaveSucceeded=false;return'unavailable';}
  },
  snapshot:()=>current,
  reload,
 };
}
export const decisionSession=createDecisionSession();
registerWorkspaceRecovery(DECISION_STORAGE_KEY,()=>decisionSession.snapshot());
export function availableDecisionStorage():DecisionStorage|undefined{try{return typeof window==='undefined'?undefined:window.localStorage;}catch{return undefined;}}
