import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CITY_LAUNCH_RESEARCH,launchRouteText} from '../src/data/cityLaunchRoutes.ts';
const require=createRequire(import.meta.url);
const built=await build({entryPoints:[fileURLToPath(new URL('../src/components/CityLaunchPaths.tsx',import.meta.url))],bundle:true,platform:'node',format:'cjs',write:false,packages:'external',loader:{'.css':'empty'}});
const module={exports:{}};runInNewContext(built.outputFiles[0].text,{module,exports:module.exports,require,React,URL,Date,console,TextEncoder});
const CityLaunchPaths=module.exports.default;
const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#x27;');

test('Singapore date notes retain distinct criteria, salary definitions and exemption boundaries',()=>{
 const research=CITY_LAUNCH_RESEARCH.singapore;
 assert.equal(research.policyNotes.length,3);
 for(const route of research.routes){
  const text=launchRouteText(research,route);
  for(const marker of ['1 January 2027','1 January 2028','1 July 2027','existing pass’s expiry date','new and renewal applications','fixed monthly allowances','basic salary, excluding allowances','youngest-candidate floor is not universal','not establish a COMPASS exemption','fewer than 25 PMET']) {
   assert.ok(text.includes(marker),`${route.id}: ${marker}`);
  }
  for(const note of research.policyNotes){
   for(const value of [note.title,note.summary,...note.points,note.caution])assert.ok(text.includes(value));
   for(const id of note.sourceIds){const source=research.sources[id];assert.ok(source);assert.ok(text.includes(source.url));assert.equal(source.readAt,route.reviewedAt);assert.equal(source.verification,'official-page-content-read');for(const date of source.policyDates||[])assert.ok(text.includes(`Source date ${date.date}: ${date.meaning}`));}
  }
 }
});
test('actual route UI includes all notes and their sources without applying them to other cities',()=>{
 const research=CITY_LAUNCH_RESEARCH.singapore;
 const html=renderToStaticMarkup(React.createElement(CityLaunchPaths,{cityId:'singapore'}));
 assert.ok(html.includes('Work-route comparison notes'));assert.ok(html.includes('no individual eligibility assessment'));
 for(const note of research.policyNotes){for(const value of [note.title,note.summary,...note.points,note.caution])assert.ok(html.includes(escape(value)),value);for(const id of note.sourceIds)assert.ok(html.includes(escape(research.sources[id].url)));}
 for(const id of ['kuala-lumpur','london','new-york']){const html=renderToStaticMarkup(React.createElement(CityLaunchPaths,{cityId:id}));assert.ok(!html.includes('Work-route comparison notes'));assert.ok(!launchRouteText(CITY_LAUNCH_RESEARCH[id],CITY_LAUNCH_RESEARCH[id].routes[0]).includes('Singapore EP uses fixed monthly salary.'));}
});
test('date metadata does not conflate release months, announcement dates and expiry/application triggers',()=>{
 const s=CITY_LAUNCH_RESEARCH.singapore.sources;
 assert.equal(s.momEp2026Announcement.publishedAt,'2026-03-03');
 assert.equal(s.momEp2026Factsheet.publishedAt,undefined);
 assert.equal(s.momCompassC1.publishedAt,undefined);
 assert.deepEqual(s.momEmploymentPass.policyDates.map(d=>d.date),['2027-01-01','2028-01-01']);
 assert.deepEqual(s.momCompassC1.policyDates.map(d=>d.date),['2027-01-01','2027-07-01']);
 for(const id of ['momCompassC2Institutions','momCompassC2Qualifications']){assert.equal(s[id].publishedAt,undefined);assert.match(s[id].policyDates[0].meaning,/new and renewal applications/);assert.match(s[id].scope,/November 2026/);}
});
