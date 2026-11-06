import type { DecisionSaveResult } from './decisionSession.ts';
export type LocalStorageAccess = Pick<Storage, 'getItem' | 'setItem'>;
export const CITY_SHORTLIST_KEY = 'flow-global-city-shortlist-v1';
export const CITY_STEPS_KEY = 'flow-city-step-progress-v1';
/** One bounded in-memory draft per record, retained across route remounts. No merge of removals or order. */
export function createLocalSession<T>(key:string, empty:()=>T, parse:(value:unknown)=>T) {
 let current:T|undefined, baseline:string|null=null, initialized=false, unreadable=false;
 let result:DecisionSaveResult='saved';
 const preflight=(storage:LocalStorageAccess|undefined):DecisionSaveResult=>{
  if(!storage)return result='unavailable';
  try{if(storage.getItem(key)!==baseline)return result='conflict';if(unreadable)return result='unreadable';return 'saved';}catch{return result='unavailable';}
 };
 const reload=(storage:LocalStorageAccess|undefined):T=>{
  if(!storage){result='unavailable';throw new Error('Browser storage is unavailable. Your current edits are still in this tab.');}
  let raw:string|null;try{raw=storage.getItem(key);}catch{result='unavailable';throw new Error('Browser storage is unavailable.');}
  baseline=raw;initialized=true;
  try{if(raw!==null&&raw.length>1024*1024)throw new Error();const value=raw===null?empty():parse(JSON.parse(raw));current=value;unreadable=false;result='saved';return value;}
  catch{unreadable=true;result='unreadable';throw new Error('Saved data is unreadable or unsupported. Download the original before explicitly replacing it.');}
 };
 const write=(value:T,storage:LocalStorageAccess|undefined,replace=false):DecisionSaveResult=>{
  current=value;const check=preflight(storage);if(check!=='saved'&&!(replace&&check==='unreadable'))return check;
  try{const next=JSON.stringify(value);storage!.setItem(key,next);baseline=next;unreadable=false;return result='saved';}catch{return result='unavailable';}
 };
 return {read(storage:LocalStorageAccess|undefined):T{if(!initialized||result==='saved'){try{return reload(storage);}catch{initialized=true;}}return current??=empty();},reload,preflight,
  save:(value:T,storage:LocalStorageAccess|undefined)=>write(value,storage),
  replaceUnreadable:(value:T,storage:LocalStorageAccess|undefined)=>write(value,storage,true),
  retain(value:T){current=value;result='unavailable';initialized=true;},status:()=>result,
  original:()=>unreadable?baseline:null,
  snapshot:()=>current,
 };
}
export function createShortlistSession(validCities:readonly string[]){return createLocalSession<string[]>(CITY_SHORTLIST_KEY,()=>[],value=>{
 if(!Array.isArray(value)||value.length>10000||value.some(id=>typeof id!=='string'))throw new Error();
 return [...new Set(value.filter(id=>validCities.includes(id)))];
});}
export function createChecklistSession(){return createLocalSession<Record<string,boolean>>(CITY_STEPS_KEY,()=>({}),value=>{
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>10000)throw new Error();
 const entries=Object.entries(value);
 if(entries.some(([key,value])=>key.length>200||typeof value!=='boolean'))throw new Error();
 return Object.fromEntries(entries);
});}
