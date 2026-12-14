import assert from 'node:assert/strict';
import test from 'node:test';
import { cityHubMarkup } from '../scripts/city-hub-html.ts';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityGuideTabs, guideJumps, researchJumps, spokenGuideSection } from '../src/features/cities/cityGuideSections.ts';

test('every guide offers the same destinations, with a static text link for each main section', () => {
  const destinations = [...researchJumps, ...guideJumps];
  assert.equal(new Set(destinations.map(item => item.id)).size, 14);
  for (const { id } of releasedCities) {
    const html = cityHubMarkup(id);
    for (const topic of destinations) assert.equal(html.split('id="' + topic.id + '"').length, 2, id + ' ' + topic.id);
    for (const tab of cityGuideTabs) assert.ok(html.includes('href="#' + tab.id + '"'), id + ' ' + tab.nav);
    assert.ok(!html.includes('Say a section'));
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
