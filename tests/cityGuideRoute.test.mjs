import test from 'node:test';
import assert from 'node:assert/strict';
import { CITY_GUIDE_SECTIONS, cityGuideSection, cityGuideHref } from '../src/lib/cityGuideRoute.ts';
test('every city guide section has a portable round-trip link', () => {
  for (const section of CITY_GUIDE_SECTIONS) {
    const href = cityGuideHref('london',section);
    assert.equal(cityGuideSection(href.split('/')[3]),section);
    assert.ok(href.startsWith('#/city/london'));
  }
});
test('unknown or absent sections safely show Overview', () => {
  for (const path of [undefined,'','unknown','__proto__','Launch path']) assert.equal(cityGuideSection(path),'Overview');
  assert.equal(cityGuideHref('new york','Sources'),'#/city/new%20york/sources');
});
