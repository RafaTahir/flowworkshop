import test from 'node:test';
import assert from 'node:assert/strict';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityComparisonPreview, comparisonResearch, comparisonTopics } from '../src/features/commerce/comparisonResearch.ts';
import { atlasPopulationSource } from '../src/features/cities/atlasPopulation.ts';

test('all 144 city previews match the comparison that opens, including periods and spending units', () => {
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
        assert.equal(context, city.finding.period);
      } else if (key === 'demographics') {
        const last = city.series.points.at(-1);
        assert.equal(Number(last.label), atlasPopulationSource.estimateThrough);
        assert.ok(context.includes(last.label));
        assert.equal(title, last.value.toLocaleString('en-US') + ' residents');
      } else {
        assert.equal(title, city.series.title);
        assert.ok(context.includes(city.series.period));
        if (key === 'spending') assert.ok(context.includes(city.series.unit));
      }
    }
  }
});
