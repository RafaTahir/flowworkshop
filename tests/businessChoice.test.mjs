import assert from 'node:assert/strict';
import test from 'node:test';
import { businessDestination, businessGroups, resolveBusinessChoice, suggestBusinessChoice } from '../src/features/commerce/relatedMarkets.ts';
import { spokenDestination } from '../src/features/commerce/spokenDestination.ts';
import { readGlobeLanding } from '../src/lib/globeLandingState.ts';
import { releasedCities } from '../src/data/cityReleases.ts';

test('business choices cover every pilot once and review only cities within the selected group', () => {
  const ids = releasedCities.map(city => city.id);
  assert.deepEqual(businessGroups.flatMap(group => group.options.map(city => city.id)).sort(), ids.slice().sort());
  assert.deepEqual(businessGroups.map(group => group.options.length), [7, 5, 4, 4, 4]);
  assert.deepEqual(readGlobeLanding({ directory: true, opener: { source: 'business' } }, ids).opener, { source: 'business' });
  for (const group of businessGroups) {
    assert.equal(suggestBusinessChoice(group.label.toLowerCase()), group.label);
    assert.deepEqual(resolveBusinessChoice(group.label), { type: 'group', label: group.label });
    const route = businessDestination(group.label);
    assert.equal(route.href, '/pricing#by-business-' + group.slug);
    assert.deepEqual(businessDestination(route.label), route);
    assert.equal(spokenDestination(route.label), null);
    for (const city of releasedCities) {
      const linked = group.options.some(option => option.id === city.id);
      assert.deepEqual(resolveBusinessChoice(city.name, group.label), linked ? { type: 'city', id: city.id } : null);
      assert.equal(suggestBusinessChoice(city.name, group.label), linked ? city.name : null);
    }
  }
});

test('business shortcuts accept common names without overriding a city or mixing categories', () => {
  assert.equal(businessDestination('find cities by business').href, '/pricing#by-business');
  assert.equal(businessDestination('Could you compare cities for grocery pick up?').href, '/pricing#by-business-food-pickup');
  assert.equal(suggestBusinessChoice('KL', 'Visitor attractions'), 'Kuala Lumpur');
  for (const words of ['New York', 'Food tours or hotels', 'Compare Tokyo and Seoul', 'Not hotels',
    'Grocery pickup in London', 'Food', 'Halal investing in Queens', 'Hotel guide for Dubai', '']) {
    assert.equal(businessDestination(words), null);
  }
});
