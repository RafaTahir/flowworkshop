import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SEA_REGION, SEA_MARKETS, seaFeature, seaCoverageLabel, globeRegionView } from '../src/lib/seaFocus.ts';
import { GLOBE_CITIES } from '../src/data/globeCities.ts';
import { findCityGuides } from '../src/lib/cityDiscovery.ts';
import { LAUNCH_COVERAGE } from '../src/data/launchCoverage.ts';

test('SEA directory contains the exact six existing guides, retaining global search',()=>{
 const ids=SEA_MARKETS.map(m=>m.cityId).sort();
 assert.deepEqual(findCityGuides(GLOBE_CITIES,'',SEA_REGION).map(c=>c.id).sort(),ids);
 assert.equal(new Set(ids).size,6);
 assert.equal(findCityGuides(GLOBE_CITIES,'').length,24);
 assert.equal(findCityGuides(GLOBE_CITIES,'Tokyo',SEA_REGION).length,0);
 assert.equal(findCityGuides(GLOBE_CITIES,'Tokyo').length,1);
 for(const m of SEA_MARKETS){assert.ok(GLOBE_CITIES.some(c=>c.id===m.cityId&&c.country===m.country));assert.ok(Object.hasOwn(LAUNCH_COVERAGE,m.cityId));assert.equal(m.depth==='pilot',['singapore','kuala-lumpur'].includes(m.cityId));assert.equal(seaCoverageLabel(m.cityId),m.depth==='pilot'?'Deeper city pilot':'Launch research');}
 assert.equal(seaCoverageLabel('london'),null);
});
test('country highlights use existing generalized geometry without inventing Singapore land',()=>{
 const geography=JSON.parse(readFileSync(new URL('../public/globe/countries.json',import.meta.url)));
 const highlighted=geography.features.filter(seaFeature);
 assert.equal(highlighted.length,5);
 assert.deepEqual(highlighted.map(f=>f.properties.name).sort(),['Indonesia','Malaysia','Philippines','Thailand','Vietnam']);
 assert.ok(!highlighted.some(f=>f.properties.name==='China'));
 assert.ok(!geography.features.some(f=>f.id==='702'));
 assert.equal(seaFeature({id:458})?.country,'Malaysia');
 assert.equal(seaFeature({}),undefined);
});
test('both renderers share a closer SEA camera and retain a worldwide reset target',()=>{
 const sea=globeRegionView(SEA_REGION),world=globeRegionView('All');
 assert.equal(sea.lng,111);assert.equal(sea.lat,6);
 assert.ok(sea.zoom>world.zoom);assert.ok(sea.altitude<world.altitude);
 assert.deepEqual(globeRegionView('unknown'),world);
 assert.ok(SEA_MARKETS.every(m=>{const city=GLOBE_CITIES.find(c=>c.id===m.cityId);return Math.abs(city.lng-sea.lng)<15&&Math.abs(city.lat-sea.lat)<15;}));
 for(const file of ['GlobeScene.tsx','CanvasGlobe.tsx']){
  const source=readFileSync(new URL(`../src/components/${file}`,import.meta.url),'utf8');
  assert.match(source,/globeRegionView/);assert.match(source,/seaFeature/);assert.match(source,/seaMarket/);
 }
});
