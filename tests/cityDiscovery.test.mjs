import test from 'node:test';
import assert from 'node:assert/strict';
import { findCityGuides } from '../src/lib/cityDiscovery.ts';
import { GLOBE_CITIES } from '../src/data/globeCities.ts';

test('global city search is independent of directory and globe region filters',()=>{
 assert.deepEqual(findCityGuides(GLOBE_CITIES,'London').map(city=>city.id),['london']);
 assert.deepEqual(findCityGuides(GLOBE_CITIES,'London','Asia'),[]);
 assert.deepEqual(findCityGuides(GLOBE_CITIES,'Australia').map(city=>city.id),['sydney']);
 assert.ok(findCityGuides(GLOBE_CITIES,'','Asia').every(city=>city.region==='Asia'));
 assert.equal(findCityGuides(GLOBE_CITIES,'').length,24);
});
test('search handles accents, casing and extra spaces without mutating city data',()=>{
 const before=JSON.stringify(GLOBE_CITIES);
 assert.deepEqual(findCityGuides(GLOBE_CITIES,' SAO   PAULO ').map(city=>city.id),['sao-paulo']);
 assert.deepEqual(findCityGuides(GLOBE_CITIES,'São Paulo').map(city=>city.id),['sao-paulo']);
 assert.deepEqual(findCityGuides(GLOBE_CITIES,'  united   KINGDOM ').map(city=>city.id),['london']);
 assert.equal(findCityGuides(GLOBE_CITIES,'not-a-real-city').length,0);
 assert.equal(findCityGuides(GLOBE_CITIES,'','not-a-region').length,0);
 assert.equal(JSON.stringify(GLOBE_CITIES),before);
});
