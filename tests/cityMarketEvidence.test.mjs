import assert from 'node:assert/strict';
import test from 'node:test';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityMarketEvidence, marketTopics } from '../src/features/cities/evidence/index.ts';
import { cityHubDownload, cityHubMarkup } from '../scripts/city-hub-html.ts';

test('every globe destination has a sourced, printable brief for all four market questions', () => {
  assert.deepEqual(Object.keys(cityMarketEvidence).sort(), releasedCities.map(city => city.id).sort());
  assert.deepEqual(marketTopics.map(topic => topic.key), ['demand', 'competitors', 'regulations', 'demographics']);
  for (const { id } of releasedCities) {
    const market = cityMarketEvidence[id];
    const html = cityHubMarkup(id);
    const brief = cityHubDownload(id);
    for (const { key, label } of marketTopics) {
      const prefix = id + ' / ' + label;
      assert.ok(html.includes('data-topic="' + key + '"'), prefix);
      assert.ok(brief.includes('\n' + label.toUpperCase() + '\n'), prefix);
      assert.ok(market[key].length >= 2, prefix);
      assert.equal(new Set(market[key].map(item => item.title)).size, market[key].length, prefix);
      for (const item of market[key]) {
        for (const text of [item.title, item.detail, item.scope, item.period]) {
          assert.ok(text.trim() && brief.includes(text), prefix + ' includes ' + text);
        }
        assert.ok(item.sources.length, prefix);
        for (const { title, url } of item.sources) {
          assert.equal(new URL(url).protocol, 'https:', prefix);
          assert.ok(title.trim() && brief.includes(url) && html.includes(url.replaceAll('&', '&amp;')), url);
        }
      }
    }
  }
});
