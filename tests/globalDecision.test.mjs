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
test('saved decision plans reject malformed currencies, nested fields, scores and prototype keys',()=>{
 const ids=['singapore','london'];
 for(const bad of [null,[],{},'bad',{version:2}])assert.deepEqual(parseDecisionPlan(bad,ids),emptyDecisionPlan());
 const raw={version:1,business:'x'.repeat(200),model:'fabricated model',weights:{demand:Infinity,talent:-1,cost:0},scores:{singapore:{demand:5,talent:4.5,cost:NaN,setup:9,fit:1}},notes:{singapore:'n'.repeat(15000),unknown:'discard'},costs:{singapore:{currency:'BAD',setup:'1000',rent:'-1',payroll:'Infinity',services:'1e99',cash:'0'}}};
 const value=parseDecisionPlan(raw,ids);assert.equal(value.business.length,100);assert.equal(value.model,'');assert.equal(value.weights.demand,30);assert.equal(value.weights.cost,0);assert.deepEqual(value.scores.singapore,{demand:5,fit:1});assert.equal(value.notes.singapore.length,12000);assert.equal(value.notes.unknown,undefined);assert.deepEqual(value.costs.singapore,{...EMPTY_COST,setup:'1000',cash:'0'});
 const pollution=JSON.parse('{"version":1,"notes":{"__proto__":"x"},"costs":{"__proto__":{"currency":"EUR"}}}');assert.equal({}.currency,undefined);assert.deepEqual(parseDecisionPlan(pollution,['__proto__']).costs,{});
});
test('saved decisions preserve independent city edits and deliberate zeros',()=>{
 const first=emptyDecisionPlan();first.notes.singapore='Quote dated 6 Nov';first.costs.singapore={...EMPTY_COST,currency:'SGD',setup:'0',rent:'100'};first.scores.singapore={demand:3};first.notes.london='Separate evidence';
 const restored=parseDecisionPlan(JSON.parse(JSON.stringify(first)),['singapore','london']);assert.equal(restored.notes.london,'Separate evidence');assert.equal(restored.costs.singapore.setup,'0');assert.equal(restored.costs.singapore.currency,'SGD');restored.notes.london='Edited';assert.equal(first.notes.london,'Separate evidence');assert.equal(restored.notes.singapore,'Quote dated 6 Nov');
});
