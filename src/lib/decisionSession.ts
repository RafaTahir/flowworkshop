import { registerWorkspaceRecovery } from './workspaceRecovery.ts';
import { DECISION_STORAGE_KEY, emptyDecisionPlan, parseDecisionPlan, type DecisionPlan } from './decisionPlan.ts';
type DecisionStorage=Pick<Storage,'getItem'|'setItem'>;
export type DecisionSaveResult='saved'|'unavailable'|'conflict'|'unreadable';
/** Keep failed writes for this visit, and never silently replace a newer tab's saved work. */
export function createDecisionSession(){
 let current:DecisionPlan|undefined,lastKnownRaw:string|null=null,lastSaveSucceeded=true,unreadable=false;
 // The workspace autosaves on mount, even after a failed read. Compare with the
 // normalized plan the user opened, independently of storage or conflict status.
 let baseline = JSON.stringify(emptyDecisionPlan());
 let draft = false;
 function rememberSaved(plan: DecisionPlan, serialized: string) {
  current = plan;
  baseline = serialized;
  draft = false;
  unreadable = false;
  lastSaveSucceeded = true;
 }
 function stage(plan: DecisionPlan) {
  current = plan;
  lastSaveSucceeded = false;
  try {
   const next = JSON.stringify(plan);
   draft = next !== baseline;
   return next;
  } catch {
   draft = true;
   return undefined;
  }
 }
 function write(plan: DecisionPlan, storage: DecisionStorage | undefined, replace: boolean): DecisionSaveResult {
  const next = stage(plan);
  if (!storage || next === undefined) return 'unavailable';
  try {
   const actual = storage.getItem(DECISION_STORAGE_KEY);
   if (replace) {
    if (!unreadable || actual !== lastKnownRaw) return 'conflict';
   } else {
    if (actual !== lastKnownRaw && actual !== next) return 'conflict';
    if (unreadable) return 'unreadable';
   }
   storage.setItem(DECISION_STORAGE_KEY, next);
   lastKnownRaw = next;
   rememberSaved(plan, next);
   return 'saved';
  } catch { return 'unavailable'; }
 }
 const reload=(storage:DecisionStorage|undefined,validCities:readonly string[]):DecisionPlan=>{
  if(!storage)throw new Error('Browser storage is unavailable. Your current work is still in this tab.');
  const raw=storage.getItem(DECISION_STORAGE_KEY);lastKnownRaw=raw;
  let value:unknown;try{value=JSON.parse(raw||'null');}catch{unreadable=true;lastSaveSucceeded=false;throw new Error('The saved workspace cannot be read. Keep its original copy before explicitly replacing it.');}
  if(value!==null&&(!value||typeof value!=='object'||Array.isArray(value)||!('version' in value)||value.version!==1)){unreadable=true;lastSaveSucceeded=false;throw new Error('This saved workspace format is unsupported. Keep the original before explicitly replacing it.');}
  let parsed:DecisionPlan;
  try{parsed=parseDecisionPlan(value,validCities);}catch(error){unreadable=true;lastSaveSucceeded=false;throw error;}
  rememberSaved(parsed, JSON.stringify(parsed));
  return parsed;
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
  save: (plan: DecisionPlan, storage: DecisionStorage | undefined) => write(plan, storage, false),
  replaceUnreadable: (plan: DecisionPlan, storage: DecisionStorage | undefined) => write(plan, storage, true),
  retain(plan: DecisionPlan): void { stage(plan); },
  hasDraft: () => draft,
  unreadableCopy():string|null{return unreadable?lastKnownRaw:null;},
  snapshot:()=>current,
  reload,
 };
}
export const decisionSession=createDecisionSession();
registerWorkspaceRecovery(DECISION_STORAGE_KEY, decisionSession.snapshot, decisionSession.hasDraft);
export function availableDecisionStorage():DecisionStorage|undefined{try{return typeof window==='undefined'?undefined:window.localStorage;}catch{return undefined;}}
