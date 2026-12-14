import assert from 'node:assert/strict';
import test from 'node:test';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';
import { spokenDestination } from '../src/features/commerce/spokenDestination.ts';
import { comparisonTopics } from '../src/features/commerce/comparisonTopics.ts';
import { guideFromComparison } from '../src/features/commerce/comparisonLinks.ts';
import { marketWorkbookPricingPath } from '../src/features/commerce/offer.ts';
import { boroughGeography, atlasPath } from '../src/features/nyc/boroughAtlasRoute.ts';

test('a named plan opens the same checklist as the city guide, with no automatic download', () => {
  for (const city of releasedCities) {
    for (const words of ['Ninety day plan for ' + city.name, city.name + ' launch plan', 'Open the market entry plan for ' + city.name]) {
      const action = spokenDestination(words);
      assert.equal(action?.href, '/#/entry/' + city.id, words);
      assert.deepEqual(spokenDestination(action.label), action);
    }
  }
});

test('a specific NYC request distinguishes local research, a borough launch plan and a market map', () => {
  for (const { name, id } of boroughGeography) {
    for (const [words, href] of [
      ['Halal investing in ' + name, '/nyc/investing?borough=' + id],
      ['Shariah-compliant investing research for ' + name, '/nyc/investing?borough=' + id],
      [name + ' Islamic investing launch plan', '/nyc/investing/launch-plans/' + id],
      ['Muslim markets in ' + name, atlasPath({ borough: id, layer: 'finance' })],
    ]) {
      const action = spokenDestination(words);
      assert.equal(action?.href, href, words);
      assert.deepEqual(spokenDestination(action.label), action);
    }
  }
  assert.equal(spokenDestination('Show me halal investing in the Bronx')?.href, '/nyc/investing?borough=bronx');
  assert.equal(spokenDestination('NYC halal investing')?.href, '/nyc/investing');
  assert.equal(spokenDestination('Halal investing launch plan for NYC')?.href, '/nyc/investing/launch-plans');
  assert.equal(spokenDestination('Muslim markets in NYC')?.href, '/nyc/muslim-markets');
  for (const words of ['Halal investing', 'London halal investing', 'Queens or Brooklyn halal investing',
    'Map of Staten Island', 'Muslim markets in Paris', 'Queens', 'Not a plan for Toronto', 'Plan for London and Paris',
    'Halal investing in the Bronx and Queens', 'Dubai or Queens halal investing launch plan']) {
    assert.equal(spokenDestination(words), null, words);
  }
});

test('globe shortcuts preserve the city and subject after review', () => {
  for (const [words, city] of [
    ['Could you take me to the Big Apple?', 'new-york'], ['Please show me the SF guide', 'san-francisco'],
    ['the city guide for Bombay', 'mumbai'], ['Show me Ciudad de México', 'mexico-city'],
    ['open market research for Saigon', 'ho-chi-minh-city'], ['H.C.M.C.', 'ho-chi-minh-city'],
    ['C D M X', 'mexico-city'], ['Ho Chi Minh', 'ho-chi-minh-city'],
  ]) assert.equal(spokenDestination(words)?.href, cityHubPath(city), words);
  for (const { name, id } of releasedCities) {
    for (const { label, key } of comparisonTopics) {
      const choice = spokenDestination('Show me ' + label + ' in ' + name);
      assert.equal(choice?.href, guideFromComparison(id, key));
      assert.deepEqual(spokenDestination(choice.label), choice);
    }
  }
});

test('every ordered pair opens the chosen free comparison with just the city IDs and optional topic', () => {
  for (const a of releasedCities) for (const b of releasedCities) {
    if (a.id === b.id) continue;
    const path = marketWorkbookPricingPath({ first: a.id, second: b.id });
    const choice = spokenDestination('Compare ' + a.name + ' and ' + b.name + ', please.');
    assert.deepEqual(choice, { city: a.id, label: a.name + ' vs ' + b.name, href: path });
    assert.deepEqual(spokenDestination(choice.label), choice);
    for (const { key, label } of comparisonTopics) {
      const subject = spokenDestination('Compare ' + label + ' in ' + a.name + ' with ' + b.name);
      assert.equal(subject?.href, path + '&topic=' + key);
      assert.deepEqual(spokenDestination(subject.label), subject);
    }
  }
  assert.equal(spokenDestination('SF versus Tokyo')?.label, 'San Francisco vs Tokyo');
  assert.equal(spokenDestination('Compare spending in NYC and KL')?.label, 'Spending in New York City vs Kuala Lumpur');
  assert.equal(spokenDestination('Competition between NYC & KL')?.label, 'Competitors in New York City vs Kuala Lumpur');
  assert.equal(spokenDestination('Compare population in KL to NYC')?.label, 'Demographics in Kuala Lumpur vs New York City');
});

test('ambiguous, repeated, unsupported and incomplete instructions fall back to the directory', () => {
  for (const answer of [
    'London or Paris', 'London and Paris', 'Not Paris', 'Never open London', 'Compare KL and Kuala Lumpur',
    'Compare Paris and London or Dubai', 'Compare NYC', 'Compare NYC with', 'Compare demand and spending in NYC and SF',
    'Compare Springfield and London', 'NYC versus KL versus Mumbai', 'Spending between London', 'cost in London vs Paris',
    'Compare NYC & Paris & Dubai', 'London?email=personal', 'Compare London and Paris then Tokyo', '',
  ]) assert.equal(spokenDestination(answer), null, answer);
});
