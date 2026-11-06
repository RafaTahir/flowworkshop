import type { DecisionSaveResult } from './decisionSession.ts';
/** Independent guarded writes, not a transaction. Never write shortlist after a failed decision write. */
export function restoreWorkspace(preflightDecision:()=>DecisionSaveResult,preflightShortlist:()=>DecisionSaveResult,saveDecision:()=>DecisionSaveResult,saveShortlist:(persist:boolean)=>DecisionSaveResult,retainDecision:()=>void){
 const decisionCheck=preflightDecision(),shortlistCheck=preflightShortlist();
 if(decisionCheck==='conflict'||decisionCheck==='unreadable'||shortlistCheck==='conflict'||shortlistCheck==='unreadable')return {applied:false,decision:decisionCheck,shortlist:shortlistCheck};
 if(decisionCheck==='unavailable'||shortlistCheck==='unavailable'){retainDecision();saveShortlist(false);return {applied:true,decision:'unavailable' as const,shortlist:'unavailable' as const};}
 const decision=saveDecision();
 if(decision==='conflict'||decision==='unreadable')return {applied:false,decision,shortlist:shortlistCheck};
 const shortlist=saveShortlist(decision==='saved');
 return {applied:true,decision,shortlist};
}
