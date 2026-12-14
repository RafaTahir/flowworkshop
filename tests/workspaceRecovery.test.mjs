import test from 'node:test';
import assert from 'node:assert/strict';
import {beforeUnload,buildWorkspaceRecovery,registerWorkspaceRecovery,serializeWorkspaceRecovery,RECOVERY_KEYS} from '../src/lib/workspaceRecovery.ts';
import {createDecisionSession,decisionSession} from '../src/lib/decisionSession.ts';
import {createShortlistSession,createChecklistSession} from '../src/lib/citySessions.ts';
import {emptyDecisionPlan} from '../src/lib/decisionPlan.ts';
const date='2026-11-06T16:00:00.000Z';

function expectWarning(expected) {
 let calls = 0;
 const event = { preventDefault() { calls++; } };
 beforeUnload(event);
 assert.equal(calls, expected ? 1 : 0);
 assert.equal(event.returnValue, expected ? '' : undefined);
}

test('first reads and untouched autosaves do not turn storage failures into pending edits', () => {
 const blocked = () => { throw Error('blocked'); };
 for (const storage of [
  undefined,
  { getItem: blocked, setItem: blocked },
  ...[null, '{broken', '{"version":2}', '{"version":1,"business":"Already saved"}']
   .map(raw => ({ getItem: () => raw, setItem: blocked })),
 ]) {
  const session = createDecisionSession();
  const initial = session.read(storage, []);
  assert.equal(session.hasDraft(), false);
  assert.notEqual(session.save(initial, storage), 'saved');
  assert.equal(session.hasDraft(), false);
  session.retain(initial);
  assert.equal(session.hasDraft(), false);
  const changed = { ...initial, business: 'Edited' };
  session.save(changed, storage);
  assert.equal(session.hasDraft(), true);
  assert.equal(session.read(storage, []), changed);
  session.save(initial, storage);
  assert.equal(session.hasDraft(), false);
 }
});

test('the app guard keeps real edits through remount and recovery, then clears on save', () => {
 const plan = decisionSession.read(undefined, ['london']);
 decisionSession.save(plan, undefined);
 expectWarning(false);
 plan.notes.london = 'This tab only';
 assert.equal(decisionSession.save(plan, undefined), 'unavailable');
 assert.equal(decisionSession.read(undefined, ['london']), plan);
 expectWarning(true);
 const copy = buildWorkspaceRecovery(undefined, date);
 assert.equal(copy.session[RECOVERY_KEYS[0]].notes.london, 'This tab only');
 expectWarning(true);
 let raw = null;
 const disk = { getItem: () => raw, setItem: (_, value) => { raw = value; } };
 assert.equal(decisionSession.save(plan, disk), 'saved');
 expectWarning(false);
 decisionSession.retain({ ...plan, goal: 'Only in this tab' });
 expectWarning(true);
 decisionSession.reload(disk, ['london']);
 expectWarning(false);
});

test('conflict and failed reload preserve pending edits until explicit replacement', () => {
 let raw = JSON.stringify({ ...emptyDecisionPlan(), goal: 'Existing plan' });
 const disk = { getItem: () => raw, setItem: (_, value) => { raw = value; } };
 const session = createDecisionSession();
 const current = session.read(disk, []);
 raw = '{corrupt';
 assert.equal(session.save(current, disk), 'conflict');
 assert.equal(session.hasDraft(), false);
 const changed = { ...current, goal: 'Important edit' };
 assert.equal(session.save(changed, disk), 'conflict');
 assert.equal(session.hasDraft(), true);
 assert.throws(() => session.reload(disk, []));
 assert.equal(session.hasDraft(), true);
 assert.equal(session.save(changed, disk), 'unreadable');
 assert.equal(session.unreadableCopy(), raw);
 assert.equal(session.replaceUnreadable(changed, undefined), 'unavailable');
 assert.equal(session.hasDraft(), true);
 assert.equal(session.replaceUnreadable(changed, disk), 'saved');
 assert.equal(session.hasDraft(), false);
 assert.equal(JSON.parse(raw).goal, changed.goal);
});

test('the guard checks each live predicate without copying snapshots or leaving stale registrations', () => {
 const [, first, second] = RECOVERY_KEYS;
 const read = () => assert.fail('Leaving a page must not copy session data');
 let dirty = false;
 registerWorkspaceRecovery(first, read, () => dirty);
 registerWorkspaceRecovery(second, read, () => true);
 try {
  expectWarning(true);
  registerWorkspaceRecovery(first, read, () => { throw Error('unavailable'); });
  expectWarning(true);
  registerWorkspaceRecovery(second, read);
  expectWarning(false);
  registerWorkspaceRecovery(first, read, () => dirty);
  dirty = true;
  expectWarning(true);
  registerWorkspaceRecovery(first, read, () => false);
  expectWarning(false);
 } finally {
  registerWorkspaceRecovery(first, () => undefined);
  registerWorkspaceRecovery(second, () => undefined);
 }
});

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
