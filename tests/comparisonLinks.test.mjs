import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';
import { cityHubGuide } from '../src/features/cities/cityHubPresentation.ts';
import { CityHubView } from '../src/features/cities/CityHubView.ts';
import { compareFromGuide, compareSavedCities, globeComparisonPath, guideFromComparison } from '../src/features/commerce/comparisonLinks.ts';
import { comparisonTopics } from '../src/features/commerce/comparisonResearch.ts';

test('saved pairs retain both choices and a single saved city opens the city picker', () => {
  assert.equal(compareSavedCities([]), null);
  assert.equal(compareSavedCities(['nairobi']), '/pricing?city=nairobi&topic=demand#choose-city');
  assert.equal(compareSavedCities(['tokyo', 'nairobi']), '/pricing?city=tokyo&compare=nairobi');
  assert.equal(compareSavedCities(['berlin', 'dubai', 'london']), null);
  assert.equal(globeComparisonPath(['berlin', 'dubai', 'london']), '/pricing?city=berlin&topic=demand&list=saved#choose-city');
  assert.equal(globeComparisonPath([]), '/pricing');
});

test('each city guide connects all six comparison topics to a real heading or disclosure', () => {
  for (const { id } of releasedCities) {
    const html = renderToStaticMarkup(createElement(CityHubView, { page: cityHubGuide(id) }));
    assert.equal((html.match(/class="mb-compare-topic"/g) || []).length, comparisonTopics.length, id);
    for (const { key } of comparisonTopics) {
      const link = compareFromGuide(id, key);
      assert.equal(link, '/pricing?city=' + id + '&topic=' + key + '#choose-city');
      assert.ok(html.includes('href="' + link.replace('&', '&amp;') + '"'), link);
      const [path, anchor] = guideFromComparison(id, key).split('#');
      assert.equal(path, cityHubPath(id));
      assert.equal(html.split('id="' + anchor + '"').length, 2, anchor);
    }
    assert.ok(html.includes('href="/pricing?city=' + id + '#plans"'));
  }
});
