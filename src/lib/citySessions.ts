import type { DecisionSaveResult } from './decisionSession.ts';
export type LocalStorageAccess = Pick<Storage, 'getItem' | 'setItem'>;
export const CITY_SHORTLIST_KEY = 'flow-global-city-shortlist-v1';
export const CITY_STEPS_KEY = 'flow-city-step-progress-v1';
const recordLimit = 1024 * 1024;

export function createLocalSession<T>(key:string, empty:()=>T, parse:(value:unknown)=>T) {
 return createRecord(key, empty, raw => parse(JSON.parse(raw)), value => JSON.stringify(value));
}

/** A storage warning alone does not mean the user has unsaved changes. */
function createRecord<T>(key:string, empty:()=>T, decode:(raw:string)=>T, encode:(value:T, previous:string|null)=>string) {
 let current:T|undefined, baseline:string|null=null, initialized=false, unreadable=false;
 let dirty=false;
 let result:DecisionSaveResult='saved';
 const preflight=(storage:LocalStorageAccess|undefined):DecisionSaveResult=>{
  if(!storage)return result='unavailable';
  try{if(storage.getItem(key)!==baseline)return result='conflict';if(unreadable)return result='unreadable';return 'saved';}catch{return result='unavailable';}
 };
 const reload=(storage:LocalStorageAccess|undefined):T=>{
  if(!storage){result='unavailable';throw new Error('Browser storage is unavailable. Your current edits are still in this tab.');}
  let raw:string|null;try{raw=storage.getItem(key);}catch{result='unavailable';throw new Error('Browser storage is unavailable.');}
  baseline=raw;initialized=true;
  try{if(raw!==null&&raw.length>recordLimit)throw new Error();const value=raw===null?empty():decode(raw);current=value;unreadable=false;dirty=false;result='saved';return value;}
  catch{unreadable=true;result='unreadable';throw new Error('Saved data is unreadable or unsupported. Download the original before explicitly replacing it.');}
 };
 const write=(value:T,storage:LocalStorageAccess|undefined,replace=false):DecisionSaveResult=>{
  current=value;
  dirty=true;
  initialized=true;
  const check=preflight(storage);
  if(check!=='saved'&&!(replace&&check==='unreadable'))return check;
  try {
   const next=encode(value,check==='unreadable'?null:baseline);
   storage!.setItem(key,next);
   baseline=next;
   unreadable=false;
   dirty=false;
   return result='saved';
  } catch {return result='unavailable';}
 };
 return {read(storage:LocalStorageAccess|undefined):T{if(!initialized||result==='saved'){try{return reload(storage);}catch{initialized=true;}}return current??=empty();},reload,preflight,
  save:(value:T,storage:LocalStorageAccess|undefined)=>write(value,storage),
  replaceUnreadable:(value:T,storage:LocalStorageAccess|undefined)=>write(value,storage,true),
  retain(value:T){current=value;dirty=true;result='unavailable';initialized=true;},status:()=>result,
  hasDraft:()=>dirty,
  original:()=>unreadable?baseline:null,
  snapshot:()=>current,
 };
}

function checkedShortlist(raw: string) {
 if (raw.length > recordLimit || new TextEncoder().encode(raw).length > recordLimit) throw new RangeError('Shortlist too large.');
 return raw;
}

function checkEntries(value: unknown): asserts value is string[] {
 if (!Array.isArray(value) || value.length > 10000 || value.some(id => typeof id !== 'string')) throw new Error('Unsupported shortlist.');
}

export function readShortlistEntries(raw: string | null): string[] {
 const value: unknown = raw === null ? [] : JSON.parse(checkedShortlist(raw));
 checkEntries(value);
 return value;
}

export function encodeShortlistEntries(value: string[]) {
 checkEntries(value);
 return checkedShortlist(JSON.stringify(value));
}

export function createShortlistSession(validCities: readonly string[]) {
 const known = new Set(validCities);
 return createRecord<string[]>(CITY_SHORTLIST_KEY, () => [],
  raw => [...new Set(readShortlistEntries(raw).filter(id => known.has(id)))],
  (next, previous) => {
   // Preserve unsupported entries in place. Only surviving visible slots take the requested order.
   const retained = new Set(next);
   const entries: string[] = [];
   let index = 0;
   for (const id of readShortlistEntries(previous)) {
    if (!known.has(id)) entries.push(id);
    else if (retained.delete(id)) entries.push(next[index++]);
   }
   return encodeShortlistEntries(entries.concat(next.slice(index)));
  });
}
export function createChecklistSession(){return createLocalSession<Record<string,boolean>>(CITY_STEPS_KEY,()=>({}),value=>{
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>10000)throw new Error();
 const entries=Object.entries(value);
 if(entries.some(([key,value])=>key.length>200||typeof value!=='boolean'))throw new Error();
 return Object.fromEntries(entries);
});}
