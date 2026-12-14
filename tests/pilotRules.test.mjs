import assert from 'node:assert/strict';
import test from 'node:test';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityMarketEvidence } from '../src/features/cities/evidence/index.ts';
import { pilotRules } from '../src/features/cities/evidence/pilotRules.ts';
import { marketSignals } from '../src/features/cities/marketSignals/index.ts';
import { comparisonResearch } from '../src/features/commerce/comparisonResearch.ts';
import { comparisonWorkbook } from '../src/features/commerce/comparisonWorkbook.ts';

test('every featured pilot has one dated check in the guide, comparison and worksheet', () => {
  assert.deepEqual(Object.keys(pilotRules).sort(), releasedCities.map(c => c.id).sort());
  for (const [i, { id }] of releasedCities.entries()) {
    const rule = pilotRules[id];
    const { regulations } = cityMarketEvidence[id];
    assert.equal(regulations[0], rule);
    assert.match(rule.period, /2026/);
    assert.ok(rule.detail.length > 80 && rule.scope && rule.sources.length, id);
    const cited = finding => finding.sources.map(s => s.url).sort().join(' ');
    assert.equal(regulations.filter(item => cited(item) === cited(rule)).length, 1, id);
    const pair = { first: id, second: releasedCities[(i + 1) % releasedCities.length].id };
    const research = comparisonResearch(pair, 'regulations');
    const [city] = research.cities;
    assert.equal(city.focus, marketSignals[id].focus);
    assert.equal(city.finding, rule);
    const [checks, sources] = comparisonWorkbook(research).sheets;
    assert.equal(checks.rows[0][2], rule.detail);
    assert.ok(checks.rows[0][3].includes(city.focus) && checks.rows[0][3].includes(rule.scope));
    for (const { url } of rule.sources) {
      assert.equal(new URL(url).protocol, 'https:');
      assert.ok(sources.rows.some(([name, link]) => name === city.name && link.hyperlink === url));
    }
  }
});

test('guide retains other industries and the correct scope of venue and authority checks', () => {
  const ny = cityMarketEvidence['new-york'].regulations;
  assert.match(ny[0].title, /sightseeing/i);
  assert.ok(ny.slice(1).some(item => item.title.includes('investing app')));
  assert.match(pilotRules.paris.scope, /Louvre/);
  assert.match(pilotRules.jakarta.scope, /Hotel/);
  assert.match(pilotRules['ho-chi-minh-city'].scope, /package terms/);
  assert.ok(pilotRules.manila.sources.some(s => s.title.includes('Tourism Act')));
  assert.ok(pilotRules.bangkok.sources.some(s => s.title.includes('Section 38')));
});
