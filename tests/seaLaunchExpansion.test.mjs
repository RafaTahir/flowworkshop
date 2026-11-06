import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CITY_LAUNCH_RESEARCH,launchRouteText} from '../src/data/cityLaunchRoutes.ts';
import {SEA_MARKETS,seaCoverageLabel} from '../src/lib/seaFocus.ts';
import {LAUNCH_COVERAGE} from '../src/data/launchCoverage.ts';
const require=createRequire(import.meta.url);
const bundle=await build({entryPoints:['src/components/CityLaunchPaths.tsx'],bundle:true,platform:'node',format:'cjs',write:false,packages:'external',loader:{'.css':'empty'}});
const module={exports:{}};runInNewContext(bundle.outputFiles[0].text,{module,exports:module.exports,require,React,URL,Date,console,TextEncoder});
const CityLaunchPaths=module.exports.default;
const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#x27;');
const newCities=['bangkok','manila','jakarta','ho-chi-minh-city'];
const routeText=id=>launchRouteText(CITY_LAUNCH_RESEARCH[id],CITY_LAUNCH_RESEARCH[id].routes[0]);

test('every SEA focus city has real launch content while only two claim deeper quantitative pilots',()=>{
 for(const market of SEA_MARKETS){assert.ok(CITY_LAUNCH_RESEARCH[market.cityId]);assert.ok(LAUNCH_COVERAGE[market.cityId]);}
 assert.equal(SEA_MARKETS.filter(m=>m.depth==='pilot').length,2);
 for(const id of newCities){assert.equal(seaCoverageLabel(id),'Launch research');assert.equal(CITY_LAUNCH_RESEARCH[id].routes.length,1);assert.equal(CITY_LAUNCH_RESEARCH[id].routes[0].steps.length,6);assert.equal(LAUNCH_COVERAGE[id].workstreams,6);}
 assert.equal(newCities.reduce((total,id)=>total+Object.keys(CITY_LAUNCH_RESEARCH[id].sources).length,0),39);
});
test('all four new city routes render their own claims, caveats and source links without Singapore note leakage',()=>{
 for(const id of newCities){const research=CITY_LAUNCH_RESEARCH[id],route=research.routes[0];const html=renderToStaticMarkup(React.createElement(CityLaunchPaths,{cityId:id}));
  assert.ok(html.includes(`${research.cityName} sector launch routes`));assert.ok(html.includes(escape(route.decisionGate)));
  assert.ok(!html.includes('Work-route comparison notes'));assert.ok(!html.includes('<input'));assert.ok(!html.includes('type="checkbox"'));
  for(const step of route.steps){for(const key of ['title','scope','finding','evidenceToCollect','caveat'])assert.ok(html.includes(escape(step[key])),`${id}: ${key}`);for(const sourceId of step.sourceIds){const source=research.sources[sourceId];assert.ok(html.includes(escape(source.url)));}}
  for(const limit of research.limits)assert.ok(html.includes(escape(limit)));
 }
});
test('Bangkok retains activity-specific permissions, city branches and stale-source caveats',()=>{
 const text=routeText('bangkok');for(const marker of ['28 August 2026','Exact 2026 exemptions were not verified','at least two individual promoters','200 m² or less','not a universal Bangkok','September 2026','last updated in 2020','Contribution rates, ceilings'])assert.ok(text.includes(marker),marker);
 assert.equal(CITY_LAUNCH_RESEARCH.bangkok.sources['th-moc-2026-exemptions'].policyDates[0].date,'2026-08-28');
});
test('Manila keeps LGU, tax commencement, historical renewal and unverified work-policy effectivity distinct',()=>{
 const text=routeText('manila');for(const marker of ['City of Manila','not a Metro Manila-wide','first sale','Do not wait 30 days','₱500 annual registration fee','2026 extension is historical','not the 2027 deadline','newspaper publication','2014','current Negative List'])assert.ok(text.includes(marker),marker);
 assert.ok(!text.includes('US$200,000'));assert.ok(!text.includes('10-day approval'));
});
test('Jakarta keeps capital, operating verification, region and work permission gates separate',()=>{
 const text=routeText('jakarta');for(const marker of ['above IDR10 billion','IDR2.5 billion','sector and location exceptions','medium-high unverified certificate to preparation','not a universal permission to trade','Bekasi, Tangerang, Depok','numerical-only changes','E28A','not a full initial-visa checklist','Article 26(6)'])assert.ok(text.includes(marker),marker);
 const sources=CITY_LAUNCH_RESEARCH.jakarta.sources;assert.equal(sources['jk-bkpm-5-2025'].policyDates[0].date,'2025-10-02');assert.equal(sources['jk-bkpm-5-2025'].policyDates[1].date,'2025-10-05');
});
test('HCMC preserves entity-first hold points, future rules and separate reporting regimes',()=>{
 const text=routeText('ho-chi-minh-city');for(const marker of ['within 12 months','not permission to trade','before IRC issuance','generic page also lists an IRC','5 December 2026','future-dated when read','District-level administrations ceased','Article 94 deadlines are not the complete','supervision and assessment reporting','Article 99'])assert.ok(text.includes(marker),marker);
 const s=CITY_LAUNCH_RESEARCH['ho-chi-minh-city'].sources;assert.ok(s.workPermitUpcoming.policyDates[0].date>s.workPermitUpcoming.readAt);
});

test('Jakarta wage floor is a dated local rule, never a salary estimate or 2027 promise',()=>{
 const text=routeText('jakarta');
 for(const marker of ['Rp5,729,876 per month','1 January 2026','less than one year of service','existing higher wages cannot be reduced','not an average salary or total employer cost','outside DKI Jakarta','Do not assume this 2026 amount applies in 2027'])assert.ok(text.includes(marker),marker);
 assert.equal(CITY_LAUNCH_RESEARCH.jakarta.sources['jk-minimum-wage-2026'].policyDates[1].date,'2026-01-01');
});
