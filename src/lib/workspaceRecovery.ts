/** A private rescue file, not a normal restore backup. Never reads authentication or unrelated storage. */
export const RECOVERY_KEYS = ['flow-global-decision-v1', 'flow-global-city-shortlist-v1', 'flow-city-step-progress-v1'] as const;
type RecoveryStorage = Pick<Storage, 'getItem'>;
type RecoveryReader = () => unknown;
const readers = new Map<string,RecoveryReader>();
const pendingDrafts = new Map<string, () => boolean>();
export function registerWorkspaceRecovery(key: typeof RECOVERY_KEYS[number], read: RecoveryReader, hasDraft?: () => boolean): void {
 readers.set(key, read);
 if (hasDraft) pendingDrafts.set(key, hasDraft);
 else pendingDrafts.delete(key);
}

/** Sessions can outlive their screen. Never read storage or export a snapshot while leaving. */
export function beforeUnload(event: BeforeUnloadEvent): void {
 for (const hasDraft of pendingDrafts.values()) {
  // One unavailable session must not mask edits in another.
  try { if (!hasDraft()) continue; } catch { continue; }
  event.preventDefault();
  event.returnValue = '';
  return;
 }
}
/** Export is explicit. Reading a snapshot never marks it as saved or overwrites a conflicting record. */
export function buildWorkspaceRecovery(storage:RecoveryStorage|undefined,now:string,sources:ReadonlyMap<string,RecoveryReader>=readers) {
 const issues:string[]=[];
 const saved:Record<string,string|null>={};
 const session:Record<string,unknown>={};
 for(const key of RECOVERY_KEYS) {
  if(!storage)issues.push(`${key}: browser-saved copy unavailable.`);
  else try{saved[key]=storage.getItem(key);}catch{issues.push(`${key}: browser-saved copy could not be read.`);}
  const read=sources.get(key);
  if(read)try{const value=read();if(value!==undefined)session[key]=JSON.parse(JSON.stringify(value));}catch{issues.push(`${key}: session draft could not be copied.`);}
 }
 return {kind:'flow-emergency-recovery',version:1,createdAt:now,
  notice:'Private rescue copy. Session drafts and browser-saved records may differ. This is not accepted by the normal workspace restore tool; keep it for deliberate recovery. It does not include SEA projects, authentication, cookies or server data.',
  session,saved,issues};
}
export function serializeWorkspaceRecovery(value:ReturnType<typeof buildWorkspaceRecovery>):string {
 const text=JSON.stringify(value,null,2);
 // Never silently truncate business evidence or claim an incomplete rescue is complete.
 if(text.length>16*1024*1024)throw new Error('The recovery copy is unusually large. Leave this tab open; its data has not been cleared.');
 return text;
}
