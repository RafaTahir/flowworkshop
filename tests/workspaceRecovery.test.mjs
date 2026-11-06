import test from 'node:test';
import assert from 'node:assert/strict';
import {buildWorkspaceRecovery,serializeWorkspaceRecovery,RECOVERY_KEYS} from '../src/lib/workspaceRecovery.ts';
import {createDecisionSession} from '../src/lib/decisionSession.ts';
import {createShortlistSession,createChecklistSession} from '../src/lib/citySessions.ts';
import {emptyDecisionPlan} from '../src/lib/decisionPlan.ts';
const date='2026-11-06T16:00:00.000Z';

test('recovery reads only the three named global records, never auth or unrelated storage',()=>{
 const read=[];const storage={getItem:key=>{read.push(key);return '{unreadable';},setItem:()=>assert.fail('Recovery must not write')};
 const result=buildWorkspaceRecovery(storage,date,new Map());
 assert.deepEqual(read,[...RECOVERY_KEYS]);assert.equal(result.saved[RECOVERY_KEYS[0]],'{unreadable');
 assert.match(result.notice,/not accepted by the normal workspace restore/);assert.equal(result.createdAt,date);
});
test('saved and conflicting session copies both survive without choosing an authority',()=>{
 const plan=emptyDecisionPlan();plan.business='Retained draft';const map=new Map([[RECOVERY_KEYS[0],()=>plan],[RECOVERY_KEYS[1],()=>['london']],[RECOVERY_KEYS[2],()=>({'london:0':true})]]);
 const result=buildWorkspaceRecovery({getItem:()=>'{"business":"Other tab"}'},date,map);
 assert.equal(result.session[RECOVERY_KEYS[0]].business,'Retained draft');assert.match(result.saved[RECOVERY_KEYS[0]],/Other tab/);
 plan.business='Changed later';assert.equal(result.session[RECOVERY_KEYS[0]].business,'Retained draft');assert.deepEqual(result.issues,[]);
 assert.equal(JSON.parse(serializeWorkspaceRecovery(result)).kind,'flow-emergency-recovery');
});
test('unavailable or throwing storage does not prevent retained draft recovery',()=>{
 for(const storage of [undefined,{getItem:()=>{throw Error('Denied');}}]){
  const result=buildWorkspaceRecovery(storage,date,new Map([[RECOVERY_KEYS[0],()=>({business:'Keep me'})]]));
  assert.equal(result.session[RECOVERY_KEYS[0]].business,'Keep me');assert.equal(result.issues.length,3);assert.deepEqual(result.saved,{});
 }
});
test('one failing session reader does not discard the other records or hide gaps',()=>{
 const result=buildWorkspaceRecovery({getItem:()=>null},date,new Map([[RECOVERY_KEYS[0],()=>{throw Error('broken');}],[RECOVERY_KEYS[1],()=>['singapore']]]));
 assert.deepEqual(result.session[RECOVERY_KEYS[1]],['singapore']);assert.equal(result.issues.length,1);assert.ok(!('auth' in result.saved));
});
test('session snapshots retain the actual failed-write draft without falsely saving it',()=>{
 const decision=createDecisionSession(),shortlist=createShortlistSession(['london']),checklist=createChecklistSession();
 const p=decision.read(undefined,['london']);p.business='Unsaved';decision.save(p,undefined);
 shortlist.read(undefined);shortlist.save(['london'],undefined);checklist.read(undefined);checklist.save({'london:0':true},undefined);
 assert.equal(decision.snapshot().business,'Unsaved');assert.deepEqual(shortlist.snapshot(),['london']);assert.deepEqual(checklist.snapshot(),{'london:0':true});
 assert.equal(decision.preflight(undefined),'unavailable');assert.equal(shortlist.status(),'unavailable');assert.equal(checklist.status(),'unavailable');
});
test('oversized rescue fails explicitly instead of silently truncating evidence',()=>{
 const result=buildWorkspaceRecovery({getItem:key=>key===RECOVERY_KEYS[0]?'x'.repeat(16*1024*1024):null},date,new Map());
 assert.throws(()=>serializeWorkspaceRecovery(result),/unusually large/);
});
