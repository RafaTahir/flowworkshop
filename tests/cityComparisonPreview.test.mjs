import test from 'node:test';
import assert from 'node:assert/strict';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityComparisonPreview, comparisonResearch, comparisonTopics } from '../src/features/commerce/comparisonResearch.ts';
import { atlasPopulationSource } from '../src/features/cities/atlasPopulation.ts';
import { featuredBusiness, relatedMarkets } from '../src/features/commerce/relatedMarkets.ts';

test('related city options follow the featured business including pilot requirements, leaving population unfiltered', () => {
  const counts = { 'Food tours': 7, 'Visitor attractions': 5, Hotels: 4, 'Food pickup': 4, 'Visitor retail': 4 };
  assert.deepEqual(Object.keys(featuredBusiness).sort(), releasedCities.map(city => city.id).sort());
  for (const { id } of releasedCities) {
    for (const { key } of comparisonTopics) {
      const related = relatedMarkets(id, key);
      if (key === 'demographics') {
        assert.equal(related, null);
        continue;
      }
      assert.equal(related.options.length, counts[related.label] - 1, id + ' ' + key);
      for (const city of related.options) {
        assert.notEqual(city.id, id);
        assert.equal(featuredBusiness[city.id], related.label);
        assert.ok(relatedMarkets(city.id, key).options.some(option => option.id === id));
      }
    }
  }
});

test('all 144 city previews match the comparison that opens, including periods and chart units', () => {
  assert.equal(releasedCities.length, 24);
  assert.equal(comparisonTopics.length, 6);
  for (const [index, { id }] of releasedCities.entries()) {
    const second = releasedCities[(index + 1) % releasedCities.length].id;
    for (const { key } of comparisonTopics) {
      const { title, context } = cityComparisonPreview(id, key);
      const [city] = comparisonResearch({ first: id, second }, key).cities;
      assert.ok(title.trim() && city.sources.length, id + ' ' + key);
      if (key === 'opportunity') {
        assert.equal(title, city.focus);
        assert.ok(city.pilot.test);
      } else if (key === 'regulations') {
        assert.equal(title, city.finding.title);
        assert.equal(context, city.focus + ' · ' + city.finding.period);
      } else if (key === 'demographics') {
        const last = city.series.points.at(-1);
        assert.equal(Number(last.label), atlasPopulationSource.estimateThrough);
        assert.ok(context.includes(last.label));
        assert.equal(title, last.value.toLocaleString('en-US') + ' residents');
      } else {
        assert.equal(title, city.series.title);
        assert.ok(context.includes(city.series.period));
        assert.ok(context.includes(city.series.unit));
      }
    }
  }
});
