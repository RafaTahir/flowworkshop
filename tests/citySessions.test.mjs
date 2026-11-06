import test from 'node:test';
import assert from 'node:assert/strict';
import {createShortlistSession,createChecklistSession,CITY_SHORTLIST_KEY,CITY_STEPS_KEY} from '../src/lib/citySessions.ts';
import {createDecisionSession} from '../src/lib/decisionSession.ts';
import {emptyDecisionPlan,DECISION_STORAGE_KEY} from '../src/lib/decisionPlan.ts';
import {restoreWorkspace} from '../src/lib/restoreWorkspace.ts';
const ids=['a','b','c'];
function storage(initial={}){const data=new Map(Object.entries(initial));return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),data};}
test('stale shortlist additions, removals and order do not overwrite other tabs',()=>{
 for(const newer of [['a','b'],[],['b','a']]){const store=storage({[CITY_SHORTLIST_KEY]:'["a"]'}),a=createShortlistSession(ids),b=createShortlistSession(ids);a.read(store);b.read(store);assert.equal(b.save(newer,store),'saved');assert.equal(a.save(['c'],store),'conflict');assert.deepEqual(JSON.parse(store.getItem(CITY_SHORTLIST_KEY)),newer);assert.deepEqual(a.read(store),['c']);assert.deepEqual(a.reload(store),newer);}
});
test('checklist conflicts preserve other tab',()=>{
 const store=storage({[CITY_STEPS_KEY]:'{"a:0":false,"a:2":true}'}),a=createChecklistSession(),b=createChecklistSession();assert.deepEqual(a.read(store),{'a:0':false,'a:2':true});b.read(store);b.save({'a:2':false},store);assert.equal(a.save({'a:2':true},store),'conflict');assert.equal(store.getItem(CITY_STEPS_KEY),'{"a:2":false}');
});
test('non-boolean checklist values are unreadable and preserve original until explicit recovery',()=>{
 for(const invalid of ['true','false',1,0,null,{},[]]){const original=JSON.stringify({'a:0':invalid,'a:1':true}),store=storage({[CITY_STEPS_KEY]:original}),session=createChecklistSession();assert.deepEqual(session.read(store),{});assert.equal(session.status(),'unreadable');assert.equal(session.original(),original);assert.equal(session.save({'a:0':true},store),'unreadable');assert.equal(store.getItem(CITY_STEPS_KEY),original);assert.deepEqual(session.read(store),{'a:0':true});assert.equal(session.replaceUnreadable({'a:0':true},store),'saved');}
});
test('safely saved shortlist and checklist refresh external writes on remount',()=>{
 const store=storage(),shortlist=createShortlistSession(ids),checklist=createChecklistSession();shortlist.read(store);checklist.read(store);shortlist.save(['a'],store);checklist.save({'a:0':true},store);
 store.setItem(CITY_SHORTLIST_KEY,'["c","b"]');store.setItem(CITY_STEPS_KEY,'{"a:0":false,"b:0":true}');
 assert.deepEqual(shortlist.read(store),['c','b']);assert.deepEqual(checklist.read(store),{'a:0':false,'b:0':true});assert.equal(shortlist.status(),'saved');assert.equal(checklist.status(),'saved');
 assert.equal(shortlist.save(['c'],store),'saved');assert.equal(checklist.save({'b:0':false},store),'saved');
});
test('saved remount detects unreadable external data without losing last visible copy',()=>{
 const store=storage(),session=createChecklistSession();session.read(store);session.save({'a:0':true},store);store.setItem(CITY_STEPS_KEY,'{"a:0":"true"}');assert.deepEqual(session.read(store),{'a:0':true});assert.equal(session.status(),'unreadable');assert.equal(session.original(),'{"a:0":"true"}');
});
test('unreadable originals survive edits; explicit replacement still rejects newer raw',()=>{
 for(const make of [()=>createShortlistSession(ids),createChecklistSession]){const session=make(),key=make===createChecklistSession?CITY_STEPS_KEY:CITY_SHORTLIST_KEY,store=storage({[key]:'{broken'});const draft=session.read(store);assert.equal(session.save(draft,store),'unreadable');assert.equal(session.original(),'{broken');store.setItem(key,'newer unreadable');assert.equal(session.replaceUnreadable(draft,store),'conflict');assert.equal(store.getItem(key),'newer unreadable');assert.throws(()=>session.reload(store));assert.equal(session.replaceUnreadable(draft,store),'saved');}
});
test('session-only shortlist and checklist survive route remount reads',()=>{
 const shortlist=createShortlistSession(ids),checklist=createChecklistSession();shortlist.read(undefined);checklist.read(undefined);shortlist.save(['b'],undefined);checklist.save({'b:0':true},undefined);assert.deepEqual(shortlist.read(undefined),['b']);assert.deepEqual(checklist.read(undefined),{'b:0':true});
});
function setup(){const store=storage(),decision=createDecisionSession(),shortlist=createShortlistSession(ids);decision.read(store,ids);shortlist.read(store);const plan={...emptyDecisionPlan(),business:'Restored'};const run=()=>restoreWorkspace(()=>decision.preflight(store),()=>shortlist.preflight(store),()=>decision.save(plan,store),persist=>{if(!persist){shortlist.retain(['b']);return 'unavailable';}return shortlist.save(['b'],store);},()=>decision.retain(plan));return {store,decision,shortlist,plan,run};}
test('restore preflights both records before any write',()=>{for(const key of [CITY_SHORTLIST_KEY,DECISION_STORAGE_KEY]){const x=setup();x.store.setItem(key,key===CITY_SHORTLIST_KEY?'["c"]':JSON.stringify({...emptyDecisionPlan(),business:'Newer'}));const before=[...x.store.data];assert.equal(x.run().applied,false);assert.deepEqual([...x.store.data],before);}});
test('first write failure never persists shortlist and retains both drafts',()=>{const x=setup();const write=x.store.setItem;x.store.setItem=(k,v)=>{if(k===DECISION_STORAGE_KEY)throw Error('quota');write(k,v);};const result=x.run();assert.deepEqual(result,{applied:true,decision:'unavailable',shortlist:'unavailable'});assert.equal(x.store.data.size,0);assert.equal(x.decision.read(x.store,ids).business,'Restored');assert.deepEqual(x.shortlist.read(x.store),['b']);});
test('selective second-write failure reports partial save; retry is guarded against newer saved data',()=>{const x=setup(),write=x.store.setItem;let fail=true;x.store.setItem=(k,v)=>{if(fail&&k===CITY_SHORTLIST_KEY)throw Error('quota');write(k,v);};assert.deepEqual(x.run(),{applied:true,decision:'saved',shortlist:'unavailable'});assert.equal(JSON.parse(x.store.getItem(DECISION_STORAGE_KEY)).business,'Restored');assert.deepEqual(x.shortlist.read(x.store),['b']);fail=false;write(CITY_SHORTLIST_KEY,'["c"]');const before=[...x.store.data];assert.equal(x.run().applied,false);assert.deepEqual([...x.store.data],before);x.shortlist.reload(x.store);assert.deepEqual(x.run(),{applied:true,decision:'saved',shortlist:'saved'});});
test('cancelled preflight makes no writes and a later retry checks again',()=>{const x=setup();assert.equal(x.decision.preflight(x.store),'saved');assert.equal(x.shortlist.preflight(x.store),'saved');assert.equal(x.store.data.size,0);x.store.setItem(CITY_SHORTLIST_KEY,'["a"]');assert.equal(x.run().applied,false);assert.equal(x.store.getItem(DECISION_STORAGE_KEY),null);});

test('unavailable shortlist preflight prevents any persistent decision write',()=>{const x=setup(),read=x.store.getItem;x.store.getItem=k=>{if(k===CITY_SHORTLIST_KEY)throw Error('blocked');return read(k);};assert.deepEqual(x.run(),{applied:true,decision:'unavailable',shortlist:'unavailable'});assert.equal(x.store.data.size,0);assert.equal(x.decision.read(x.store,ids).business,'Restored');});
