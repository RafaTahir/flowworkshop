import assert from 'node:assert/strict';
import test from 'node:test';
import { cityHubMarkup } from '../scripts/city-hub-html.ts';
import { releasedCities } from '../src/data/cityReleases.ts';
import { businessJumps, cityGuideTabs, guideJumps, researchJumps, spokenGuideSection } from '../src/features/cities/cityGuideSections.ts';

test('opportunity tiles and exact spoken requests point to the same local evidence', () => {
  for (const { id } of releasedCities) {
    const items = businessJumps(id);
    assert.equal(items.length, 3);
    for (const item of items) {
      assert.equal(spokenGuideSection('Open ' + item.title, id), item.id);
      assert.equal(spokenGuideSection(item.label, id), item.id);
    }
    assert.equal(spokenGuideSection('Show me retail', id), 'business-retail');
    assert.equal(spokenGuideSection('Show me retail costs', id), 'business-retail-costs');
    assert.equal(spokenGuideSection('Rules for food service', id), 'business-food-service-rules');
    assert.equal(spokenGuideSection('Food service competition', id), 'business-food-service-competition');
    assert.equal(spokenGuideSection('Finance demand', id), id === 'new-york' ? 'business-finance-demand' : null);
    assert.equal(spokenGuideSection('Retail demand and costs', id), null);
    assert.equal(spokenGuideSection('Food service', id), 'business-food-service');
    assert.equal(spokenGuideSection('Shariah stock screening', id), id === 'new-york' ? 'business-finance' : null);
    assert.equal(spokenGuideSection('Digital services', id), id === 'new-york' ? null : 'business-digital-services');
    assert.equal(spokenGuideSection('retail and food service', id), null);
    assert.equal(spokenGuideSection('Do not open retail', id), null);
  }
});

test('every guide offers the same destinations, with a static text link for each main section', () => {
  const destinations = [...researchJumps, ...guideJumps];
  assert.equal(new Set(destinations.map(item => item.id)).size, 17);
  assert.equal(spokenGuideSection('Neighbourhood map'), 'market-map');
  assert.equal(spokenGuideSection('Show me neighborhoods'), 'market-map');
  assert.equal(spokenGuideSection('Show me customer reach'), 'market-reach');
  assert.equal(spokenGuideSection('Digital access'), 'market-reach');
  for (const { id } of releasedCities) {
    const html = cityHubMarkup(id);
    for (const business of businessJumps(id)) assert.equal(html.split('id="' + business.id + '"').length, 2, id + ' ' + business.id);
    for (const topic of destinations) assert.equal(html.split('id="' + topic.id + '"').length, 2, id + ' ' + topic.id);
    for (const tab of cityGuideTabs) assert.ok(html.includes('href="#' + tab.id + '"'), id + ' ' + tab.nav);
    assert.ok(!html.includes('Say a section'));
  }
});

test('only the New York guide offers the investing and borough shortcuts by voice', () => {
  const requests = [
    ['Show me the borough map', '/nyc/muslim-markets'],
    ['Muslim markets by borough', '/nyc/muslim-markets'],
    ['Open the Bronx', '/nyc/muslim-markets?borough=bronx'],
    ['Queens map', '/nyc/muslim-markets?borough=queens'],
    ['Map of Staten Island', '/nyc/muslim-markets?borough=staten-island'],
    ['Brooklyn', '/nyc/muslim-markets?borough=brooklyn'],
    ['Manhattan', '/nyc/muslim-markets'],
    ['Halal investing', '/nyc/investing#fi-demand'],
    ['Screening prices', 'market-screening'],
    ['Annual screening prices', 'business-finance-costs'],
    ['Show me annual plans', 'business-finance-costs'],
    ['Open the screening test', '/nyc/investing/pilot'],
    ['Show me the stock screening prices', 'market-screening'],
    ['Monthly screening prices', 'market-screening'],
    ['Take me to Shariah-compliant investing', '/nyc/investing#fi-demand'],
  ];
  for (const { id } of releasedCities) {
    for (const [phrase, href] of requests) {
      assert.equal(spokenGuideSection(phrase, id), id === 'new-york' ? href : null);
    }
  }
  for (const phrase of ['skip the borough map', 'queens and brooklyn', 'halal investing and spending', '/nyc/investing#fi-demand', 'https://example.org']) {
    assert.equal(spokenGuideSection(phrase, 'new-york'), null);
  }
});

test('one confirmed section name maps directly to its chart, disclosure or guide anchor', () => {
  for (const item of [...guideJumps, ...researchJumps]) {
    assert.equal(spokenGuideSection(item.label), item.id);
    assert.equal(spokenGuideSection('Please show me the ' + item.label + ' section.'), item.id);
  }
  for (const [phrase, target] of [
    ['Show me customer spending.', 'market-spending'],
    ['Competition please', 'market-competition'],
    ['Go to the local regulations', 'city-market-regulations'],
    ['Jump to the ninety-day plan', 'city-launch-checklist'],
    ['Opportunity', 'market-opportunity'],
    ['Opportunities', 'city-industry-priorities'],
    ['Take me to the top', 'city-guide-top'],
    ['  SHOW     industry coverage!', 'city-industry-coverage'],
  ]) assert.equal(spokenGuideSection(phrase), target);
  for (const phrase of ['', 'open', 'demand and spending', 'demand, spending', 'regulations or demographics',
    'skip demand', 'do not show the plan', 'download city data', '#city-guide-top', 'spending in Madrid']) {
    assert.equal(spokenGuideSection(phrase), null);
  }
});
