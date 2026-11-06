import assert from 'node:assert/strict';
import test from 'node:test';
import { CRITERIA, EMPTY_COST, nonNegativeNumber, scenarioTotals, weightedPreference } from '../src/lib/decisionMath.ts';
import { sphereCoordinate, EARTH_TEXTURES } from '../src/lib/globeProjection.ts';
import { GLOBE_CITIES } from '../src/data/globeCities.ts';
import { CITY_BUSINESS_ASIA } from '../src/data/cityBusinessAsia.ts';
import { CITY_BUSINESS_GLOBAL } from '../src/data/cityBusinessGlobal.ts';
const data={...CITY_BUSINESS_ASIA,...CITY_BUSINESS_GLOBAL};
test('24 global guides have scoped official facts and linked practical steps',()=>{
 assert.deepEqual(Object.keys(data).sort(),GLOBE_CITIES.map(c=>c.id).sort());assert.equal(Object.values(data).reduce((s,c)=>s+c.facts.length,0),94);
 for(const [id,city] of Object.entries(data)){assert.ok(city.summary.length>50,id);assert.ok(city.facts.length>=3,id);assert.equal(city.launchSteps.length,3,id);for(const fact of city.facts){assert.ok(fact.label&&fact.value&&fact.detail&&fact.sourceLabel,id);assert.ok(['city','country','regional'].includes(fact.scope));assert.equal(new URL(fact.sourceUrl).protocol,'https:');assert.equal(fact.checkedAt,'2026-11-06');}for(const step of city.launchSteps){assert.ok(step.title&&step.detail);assert.equal(new URL(step.sourceUrl).protocol,'https:');}}
});
test('cash scenarios distinguish missing fields from explicit zero and negative/invalid inputs',()=>{
 for(const x of ['',' ','-1','Infinity','NaN'])assert.equal(nonNegativeNumber(x),null);
 assert.equal(nonNegativeNumber('0'),0);assert.equal(scenarioTotals(EMPTY_COST).monthly,null);
 assert.deepEqual(scenarioTotals({...EMPTY_COST,setup:'10000',rent:'2000',payroll:'8000',services:'500',other:'500',cash:'120000'}),{monthly:11000,yearOne:142000,runway:10,shortfall:false});
 const zero=scenarioTotals({...EMPTY_COST,setup:'0',rent:'0',payroll:'0',services:'0',other:'0',cash:'100'});assert.equal(zero.monthly,0);assert.equal(zero.yearOne,0);assert.equal(zero.runway,null);
 assert.equal(scenarioTotals({...EMPTY_COST,setup:'200',rent:'1',payroll:'0',services:'0',other:'0',cash:'100'}).shortfall,true);
});
test('preference score never fills missing criteria or implies an automatic location ranking',()=>{
 const weights=Object.fromEntries(CRITERIA.map(c=>[c.id,c.weight]));assert.equal(weightedPreference({},weights),null);
 const scores=Object.fromEntries(CRITERIA.map(c=>[c.id,4]));assert.equal(weightedPreference(scores,weights),4);
 assert.equal(weightedPreference({...scores,demand:0},weights),null);assert.equal(weightedPreference({...scores,demand:6},weights),null);assert.equal(weightedPreference(scores,Object.fromEntries(CRITERIA.map(c=>[c.id,0]))),null);
 assert.equal(weightedPreference({...scores,demand:5},weights),4.3);
});
test('software globe maps camera centre and orthographic edges to correct geographic coordinates',()=>{
 for(const [lng,lat] of [[0,0],[103.85,1.29],[-74,40.7],[139.7,35.7],[151,-33]]){const result=sphereCoordinate(0,0,lat,lng);assert.ok(Math.abs(result[0]-lng)<1e-9);assert.ok(Math.abs(result[1]-lat)<1e-9);}
 assert.equal(sphereCoordinate(2,0,0,0),null);assert.deepEqual(sphereCoordinate(1,0,0,0),[90,0]);assert.deepEqual(sphereCoordinate(0,1,0,0),[0,90]);assert.match(EARTH_TEXTURES.day,/2004/);assert.match(EARTH_TEXTURES.night,/2016/);
});

const { parseDecisionPlan, emptyDecisionPlan } = await import('../src/lib/decisionPlan.ts');
test('saved decision plans reject malformed nested fields, scores and prototype keys',()=>{
 const ids=['singapore','london'];
 for(const bad of [null,[],{},'bad',{version:2}])assert.deepEqual(parseDecisionPlan(bad,ids),emptyDecisionPlan());
 const raw={version:1,business:'x'.repeat(200),model:'fabricated model',weights:{demand:Infinity,talent:-1,cost:0},scores:{singapore:{demand:5,talent:4.5,cost:NaN,setup:9,fit:1}},notes:{singapore:'n'.repeat(15000),unknown:'discard'},costs:{singapore:{currency:'USD',setup:'1000',rent:'-1',payroll:'Infinity',services:'1e99',cash:'0'}}};
 const value=parseDecisionPlan(raw,ids);assert.equal(value.business.length,100);assert.equal(value.model,'');assert.equal(value.weights.demand,30);assert.equal(value.weights.cost,0);assert.deepEqual(value.scores.singapore,{demand:5,fit:1});assert.equal(value.notes.singapore.length,12000);assert.equal(value.notes.unknown,undefined);assert.deepEqual(value.costs.singapore,{...EMPTY_COST,setup:'1000',cash:'0'});
 const pollution=JSON.parse('{"version":1,"notes":{"__proto__":"x"},"costs":{"__proto__":{"currency":"EUR"}}}');assert.equal({}.currency,undefined);assert.deepEqual(parseDecisionPlan(pollution,['__proto__']).costs,{});
});
test('saved decisions preserve independent city edits and deliberate zeros',()=>{
 const first=emptyDecisionPlan();first.notes.singapore='Quote dated 6 Nov';first.costs.singapore={...EMPTY_COST,currency:'SGD',setup:'0',rent:'100'};first.scores.singapore={demand:3};first.notes.london='Separate evidence';
 const restored=parseDecisionPlan(JSON.parse(JSON.stringify(first)),['singapore','london']);assert.equal(restored.notes.london,'Separate evidence');assert.equal(restored.costs.singapore.setup,'0');assert.equal(restored.costs.singapore.currency,'SGD');restored.notes.london='Edited';assert.equal(first.notes.london,'Separate evidence');assert.equal(restored.notes.singapore,'Quote dated 6 Nov');
});

const { sampleEarthSphere } = await import('../src/lib/earthTexture.ts');
test('software texture renderer samples the matching longitude, keeps outside transparent and separates lighting layers',()=>{
 const texture={width:360,height:180,data:new Uint8ClampedArray(360*180*4)};
 for(let y=0;y<180;y++)for(let x=0;x<360;x++){const i=(y*360+x)*4;texture.data[i]=x%256;texture.data[i+1]=y;texture.data[i+2]=50;texture.data[i+3]=255;}
 const input={width:20,height:20,cx:10,cy:10,radius:8,lat:0,lng:0,layer:'night'},pixels=sampleEarthSphere(input,texture),center=(10*20+10)*4;
 assert.equal(pixels[3],0);assert.equal(pixels[center+3],255);assert.equal(pixels[center],Math.round(180*.96));assert.equal(pixels[center+1],Math.round(90*.96));
 const turned=sampleEarthSphere({...input,lng:90},texture);assert.equal(turned[center],Math.round(14*.96));
 assert.notDeepEqual(sampleEarthSphere({...input,layer:'day'},texture),pixels);
 assert.ok(sampleEarthSphere({...input,radius:0},texture).every(v=>v===0));
});

const { FEASIBILITY_GATES, EMPTY_FEASIBILITY, hasDatedSupport, feasibilitySummary, isPublicSourceUrl } = await import('../src/lib/feasibility.ts');
test('feasibility cannot become documented from a status alone or invalid dated evidence',()=>{
 const today='2026-11-06',base={...EMPTY_FEASIBILITY,status:'confirmed',note:'Official route checked for the proposed service company.',sourceUrl:'https://www.acra.gov.sg/register/business/',reviewedOn:today};
 assert.equal(hasDatedSupport(base,today),true);
 for(const change of [{note:'Looks good'},{sourceUrl:''},{sourceUrl:'javascript:alert(1)'},{sourceUrl:'https://user:secret@example.org/'},{reviewedOn:'2026-02-30'},{reviewedOn:'2026-11-07'},{reviewedOn:'2026-2-3'},{status:'unknown'},{status:'needs_advice'}])assert.equal(hasDatedSupport({...base,...change},today),false,JSON.stringify(change));
 assert.equal(hasDatedSupport({...base,status:'not_applicable',sourceUrl:''},today),true);
 assert.equal(isPublicSourceUrl('https://example.org/?q=legal'),true);assert.equal(isPublicSourceUrl('file:///tmp/a'),false);
 assert.deepEqual(feasibilitySummary({entity:base,work:{...EMPTY_FEASIBILITY,status:'needs_advice'}},today),{documented:1,total:5,advice:1,remaining:4});
 assert.equal(FEASIBILITY_GATES.length,5);
});
test('feasibility storage migrates old plans and discards unknown or unsafe fields',()=>{
 assert.deepEqual(parseDecisionPlan({version:1},['singapore']).feasibility,{});
 const source={version:1,feasibility:{singapore:{entity:{status:'fabricated',note:'x'.repeat(4000),sourceUrl:'https://user:pass@example.org',reviewedOn:'yesterday'},unknown:{status:'confirmed'}},fake:{entity:{status:'confirmed'}}}};
 const parsed=parseDecisionPlan(source,['singapore']);assert.deepEqual(Object.keys(parsed.feasibility),['singapore']);assert.deepEqual(Object.keys(parsed.feasibility.singapore),['entity']);assert.equal(parsed.feasibility.singapore.entity.note.length,3000);assert.equal(parsed.feasibility.singapore.entity.sourceUrl,'');assert.equal(parsed.feasibility.singapore.entity.reviewedOn,'');assert.equal(parsed.feasibility.singapore.entity.status,'unknown');
});
const { CITY_MARKET_CONTEXT_ASIA } = await import('../src/data/cityMarketContextAsia.ts');
const { CITY_MARKET_CONTEXT_GLOBAL } = await import('../src/data/cityMarketContextGlobal.ts');
test('market observations keep their boundaries, observation dates and limits distinct from source-read dates',()=>{
 const packs={...CITY_MARKET_CONTEXT_ASIA,...CITY_MARKET_CONTEXT_GLOBAL};assert.deepEqual(Object.keys(packs).sort(),['bangkok','kuala-lumpur','london','manila','new-york','singapore','sydney']);assert.equal(Object.values(packs).reduce((n,p)=>n+p.facts.length,0),23);
 for(const [city,pack] of Object.entries(packs)){assert.ok(pack.limitations.length>=2,city);for(const fact of pack.facts){assert.ok(fact.observedPeriod.length>=4);assert.equal(fact.checkedAt,'2026-11-06');assert.ok(fact.detail.length>50);assert.ok(fact.sourceLabel);assert.equal(new URL(fact.sourceUrl).protocol,'https:');assert.ok(['city','regional','country'].includes(fact.scope));}}
 const rents=packs.singapore.facts.filter(f=>f.label.toLowerCase().includes('rental'));assert.equal(rents.length,2);for(const fact of rents)assert.match(fact.detail,/index|rent/i);
});
const { createDecisionBackup, readDecisionBackup } = await import('../src/lib/decisionBackup.ts');
test('portable workspace backups preserve deliberate zeros, notes, feasibility and independent city selection',()=>{
 const p=emptyDecisionPlan();p.business='Regional studio';p.costs.singapore={...EMPTY_COST,setup:'0',currency:'SGD'};p.notes.london='Keep this evidence';p.feasibility.singapore={entity:{...EMPTY_FEASIBILITY,status:'needs_advice',note:'Ask about ownership restrictions.'}};
 const backup=createDecisionBackup(p,['singapore','singapore','london','fake'],['singapore','london'],'2026-11-06T09:50:00Z');
 assert.deepEqual(backup.shortlist,['singapore','london']);const restored=readDecisionBackup(JSON.stringify(backup),['singapore','london']);assert.deepEqual(restored,backup);assert.equal(restored.plan.costs.singapore.setup,'0');assert.equal(restored.plan.feasibility.singapore.entity.status,'needs_advice');restored.plan.notes.london='Changed';assert.equal(p.notes.london,'Keep this evidence');
});
test('backup restore rejects unrelated, unsupported and oversized files before replacing state',()=>{
 for(const value of ['', '{bad', '{}', JSON.stringify({format:'other',version:1,plan:{version:1},shortlist:[]}),JSON.stringify({format:'flow-location-workspace',version:2,plan:{version:1},shortlist:[]})])assert.throws(()=>readDecisionBackup(value,['singapore']));
 assert.throws(()=>readDecisionBackup('x'.repeat(8*1024*1024+1),[]),/too large/);
 const input={format:'flow-location-workspace',version:1,exportedAt:'today',shortlist:[false,3,null,{},'singapore'],plan:{version:1,notes:{singapore:'Safe <script> text'},costs:{singapore:{currency:'USD'}}}};
 const parsed=readDecisionBackup(JSON.stringify(input),['singapore']);assert.deepEqual(parsed.shortlist,['singapore']);assert.equal(parsed.plan.costs.singapore.currency,'USD');assert.equal(parsed.plan.notes.singapore,'Safe <script> text');
});
test('runtime and restored money accept the same bounded decimal and exponent forms',()=>{
 for(const input of ['1e3','1E+3','1.5e2','.25','0','1e-2']){const p={version:1,costs:{singapore:{currency:'USD',setup:input}}};assert.notEqual(nonNegativeNumber(input),null);assert.equal(parseDecisionPlan(p,['singapore']).costs.singapore.setup,input);}
 for(const input of ['0x10','1e99','1e-999','1e','-2',' 12 ','1'.repeat(25)]){assert.equal(nonNegativeNumber(input),null,input);assert.equal(parseDecisionPlan({version:1,costs:{singapore:{currency:'USD',setup:input}}},['singapore']).costs.singapore.setup,'');}
});
const {createDecisionSession}=await import('../src/lib/decisionSession.ts');
test('a decision survives route remounts even when browser storage is unavailable or stale',()=>{
 const session=createDecisionSession(),blocked={getItem(){throw Error('denied');},setItem(){throw Error('quota');}};
 const first=session.read(blocked,['singapore']);const edited={...first,business:'Session-only research',notes:{singapore:'Important uncommitted evidence'}};
 assert.equal(session.save(edited,blocked),'unavailable');assert.equal(session.read(blocked,['singapore']).notes.singapore,'Important uncommitted evidence');
 const stale={getItem(){return '{"version":1,"business":"Older project"}';},setItem(){throw Error('quota');}};assert.equal(session.read(stale,['singapore']).business,'Session-only research');
 const empty=createDecisionSession();assert.deepEqual(empty.read(undefined,[]),emptyDecisionPlan());assert.equal(empty.save(edited,undefined),'unavailable');assert.equal(empty.read(undefined,['singapore']).business,edited.business);
});
const { SINGAPORE_LAUNCH_ROUTES, SINGAPORE_LAUNCH_SOURCES, SINGAPORE_LAUNCH_RESEARCH_LIMITS }=await import('../src/data/singaporeLaunchRoutes.ts');
test('Singapore sector pathways have scoped research actions and traceable official evidence',()=>{
 assert.equal(SINGAPORE_LAUNCH_ROUTES.length,3);assert.equal(Object.keys(SINGAPORE_LAUNCH_SOURCES).length,24);const ids=new Set();
 for(const route of SINGAPORE_LAUNCH_ROUTES){assert.equal(route.steps.length,4);assert.ok(route.appliesTo&&route.outsideScope&&route.decisionGate);for(const step of route.steps){assert.ok(!ids.has(step.id));ids.add(step.id);for(const key of ['action','finding','appliesWhen','evidenceToCollect','caveat'])assert.ok(step[key].length>30,step.id+key);assert.ok(step.sourceIds.length);for(const id of step.sourceIds){const source=SINGAPORE_LAUNCH_SOURCES[id];assert.ok(source);assert.equal(source.readAt,'2026-11-06');assert.ok(new URL(source.url).hostname.endsWith('.gov.sg'));}}}
 assert.equal(ids.size,12);assert.ok(SINGAPORE_LAUNCH_RESEARCH_LIMITS.some(x=>x.includes('could not be retrieved')));assert.ok(SINGAPORE_LAUNCH_RESEARCH_LIMITS.some(x=>x.includes('differed')));
});

test('the largest supported escaped and multibyte workspace can restore its own pretty-printed backup',()=>{
 const ids=GLOBE_CITIES.map(c=>c.id),p=emptyDecisionPlan();p.business='\u0000'.repeat(100);p.goal='漢'.repeat(400);
 for(const id of ids){p.notes[id]='\u0000'.repeat(12000);p.feasibility[id]={};for(const gate of FEASIBILITY_GATES)p.feasibility[id][gate.id]={status:'confirmed',note:'\u0000'.repeat(3000),sourceUrl:'https://example.org/'+ '漢'.repeat(1980),reviewedOn:'2026-11-06'};}
 const backup=createDecisionBackup(p,ids,ids,'2026-11-06T14:00:00Z'),text=JSON.stringify(backup,null,2);assert.ok(new TextEncoder().encode(text).length>1024*1024);assert.deepEqual(readDecisionBackup(text,ids),backup);
});

test('two browser sessions cannot silently overwrite each other and route remounts read fresh saved work',()=>{
 let raw=null;const disk={getItem(){return raw;},setItem(_key,value){raw=value;}},a=createDecisionSession(),b=createDecisionSession(),ids=['singapore'];
 const pa=a.read(disk,ids),pb=b.read(disk,ids);assert.equal(a.save({...pa,business:'Tab A project'},disk),'saved');assert.equal(b.save({...pb,sector:'Tab B sector'},disk),'conflict');assert.equal(JSON.parse(raw).business,'Tab A project');assert.equal(JSON.parse(raw).sector,'');assert.equal(b.read(disk,ids).sector,'Tab B sector');
 assert.equal(b.reload(disk,ids).business,'Tab A project');assert.equal(b.save({...b.read(disk,ids),sector:'Merged deliberately'},disk),'saved');assert.equal(a.read(disk,ids).sector,'Merged deliberately');
});
const {decisionScopeKey,scopedPreference,ratingsNeedReview}=await import('../src/lib/decisionScope.ts');
const {hasCurrentSupport}=await import('../src/lib/feasibility.ts');
test('a changed business brief preserves evidence but invalidates feasibility and preference results',()=>{
 const p=emptyDecisionPlan();p.model='Digital / remote';p.sector='Software';const scope=decisionScopeKey(p),today='2026-11-06';
 p.scores.singapore=Object.fromEntries(CRITERIA.map(c=>[c.id,4]));p.scoreScopes.singapore=Object.fromEntries(CRITERIA.map(c=>[c.id,scope]));p.feasibility.singapore=Object.fromEntries(FEASIBILITY_GATES.map(g=>[g.id,{status:'confirmed',note:'Documented assessment for this software company.',sourceUrl:'https://example.org/source',reviewedOn:today,scopeKey:scope}]));
 assert.equal(scopedPreference(p,'singapore'),4);assert.equal(feasibilitySummary(p.feasibility.singapore,today,scope).documented,5);
 const changed={...p,model:'Retail / hospitality',sector:'Restaurant'};assert.equal(scopedPreference(changed,'singapore'),null);assert.equal(ratingsNeedReview(changed,'singapore'),true);assert.equal(feasibilitySummary(changed.feasibility.singapore,today,decisionScopeKey(changed)).documented,0);assert.equal(changed.feasibility.singapore.entity.note,p.feasibility.singapore.entity.note);
 assert.equal(decisionScopeKey({...p,business:'Renamed project'}),scope);assert.equal(decisionScopeKey({...p,sector:' SOFTWARE  '}),scope);
 for(const field of ['model','sector','goal','timeframe'])assert.notEqual(decisionScopeKey({...p,[field]:'Changed'}),scope);
 const old={...p.feasibility.singapore.entity};delete old.scopeKey;assert.equal(hasCurrentSupport(old,today,scope),false);
 const restored=parseDecisionPlan(JSON.parse(JSON.stringify(p)),['singapore']);assert.equal(scopedPreference(restored,'singapore'),4);assert.equal(hasCurrentSupport(restored.feasibility.singapore.entity,today,scope),true);
});

test('maximum escaped business briefs preserve scope review across backup and reload',()=>{
 const p=emptyDecisionPlan();p.model='Manufacturing / logistics';p.sector='\u0000'.repeat(100);p.timeframe='\u0000'.repeat(100);p.goal='\u0000'.repeat(400);const scope=decisionScopeKey(p);assert.ok(scope.length>800&&scope.length<4096);p.scores.singapore=Object.fromEntries(CRITERIA.map(c=>[c.id,4]));p.scoreScopes.singapore=Object.fromEntries(CRITERIA.map(c=>[c.id,scope]));p.feasibility.singapore={entity:{status:'confirmed',note:'A sufficiently detailed research finding.',sourceUrl:'https://example.org/source',reviewedOn:'2026-11-06',scopeKey:scope}};const restored=readDecisionBackup(JSON.stringify(createDecisionBackup(p,['singapore'],['singapore'],'2026-11-06')),['singapore']).plan;assert.equal(scopedPreference(restored,'singapore'),4);assert.equal(hasCurrentSupport(restored.feasibility.singapore.entity,'2026-11-06',scope),true);
});

test('corrupt saved text is preserved until explicit recovery, including a concurrent-change guard',()=>{
 let raw='{bad';const disk={getItem(){return raw;},setItem(_key,value){raw=value;}},session=createDecisionSession(),ids=['singapore'];const p=session.read(disk,ids);p.business='Recovered project';assert.equal(session.save(p,disk),'unreadable');assert.equal(raw,'{bad');assert.equal(session.unreadableCopy(),'{bad');assert.throws(()=>session.reload(disk,ids),/cannot be read/);assert.equal(session.read(disk,ids).business,'Recovered project');assert.equal(session.replaceUnreadable(p,disk),'saved');assert.equal(JSON.parse(raw).business,'Recovered project');assert.equal(session.unreadableCopy(),null);
 raw='{other invalid';const other=createDecisionSession();other.read(disk,ids);raw=JSON.stringify({...emptyDecisionPlan(),business:'Other tab'});assert.equal(other.replaceUnreadable(p,disk),'conflict');assert.equal(JSON.parse(raw).business,'Other tab');
});

test('derived runway never reports infinity for finite subnormal monetary inputs',()=>{
 const value=scenarioTotals({...EMPTY_COST,rent:'5e-324',payroll:'0',services:'0',other:'0',setup:'0',cash:'100'});assert.equal(value.runway,null);assert.ok(Number.isFinite(value.monthly));assert.ok(Number.isFinite(value.yearOne));
});

test('future or unrelated saved formats are not silently replaced with an empty current workspace',()=>{
 for(const original of [JSON.stringify({version:2,business:'Future format'}),'[]','{}','false','42']){let raw=original;const disk={getItem(){return raw;},setItem(_key,value){raw=value;}},session=createDecisionSession();const p=session.read(disk,[]);assert.equal(session.save(p,disk),'unreadable');assert.equal(raw,original);assert.equal(session.unreadableCopy(),original);}
});

test('cancelled conflicting backup restore retains the original in-memory work',()=>{
 let raw=null;const disk={getItem(){return raw;},setItem(_key,value){raw=value;}},session=createDecisionSession();const original={...session.read(disk,[]),business:'Current tab'};session.save(original,disk);raw=JSON.stringify({...emptyDecisionPlan(),business:'Newer other tab'});assert.equal(session.save({...original,business:'Backup project'},disk),'conflict');session.retain(original);assert.equal(session.read(disk,[]).business,'Current tab');assert.equal(JSON.parse(raw).business,'Newer other tab');
});

test('editing a feasibility finding, source or status requires a new explicit review', async()=>{
 const {applyFeasibilityEdit,hasCurrentSupport}=await import('../src/lib/feasibility.ts');
 const record={status:'confirmed',note:'Official guidance checked for this case.',sourceUrl:'https://example.org/source',reviewedOn:'2026-11-06',scopeKey:'current'};
 for(const changes of [{note:'A different finding to investigate.'},{sourceUrl:'https://example.org/other'},{status:'not_applicable'}]){
  const next=applyFeasibilityEdit(record,changes,'current');
  assert.equal(hasCurrentSupport(next,'2026-11-06','current'),false);
  const reviewed=applyFeasibilityEdit(next,{reviewedOn:'2026-11-06'},'current');
  assert.equal(hasCurrentSupport(reviewed,'2026-11-06','current'),true);
 }
 assert.equal(record.scopeKey,'current');
});
