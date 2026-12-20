import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityHubMarkup, cityHubDownload } from '../scripts/city-hub-html.ts';
import { cityHubSources } from '../src/features/cities/cityHubPresentation.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { spokenDestination } from '../src/features/commerce/spokenDestination.ts';
import { nearbySeries, observations, localBars, localSources, localText, markets, mapPositions, topics } from '../src/features/cities/localMarkets/data.ts';

test('one georeferenced map and sourced local measures for each city', () => {
  const counts = JSON.parse(readFileSync(new URL('../src/features/cities/localMarkets/nearby.json', import.meta.url), 'utf8'));
  const ids = releasedCities.map(c => c.id).sort();
  assert.deepEqual(Object.keys(markets).sort(), ids);
  assert.deepEqual(Object.keys(mapPositions).sort(), ids);
  assert.deepEqual(Object.keys(counts).sort(), ids);
  let count = 0;
  for (const id of ids) {
    const { places } = markets[id];
    const { pins, units, km } = mapPositions[id];
    const file = new URL('../public/market-maps/' + id + '.webp', import.meta.url);
    assert.ok(statSync(file).size < 140000, id);
    assert.equal(readFileSync(file).toString('ascii', 8, 12), 'WEBP');
    assert.ok(places.length >= 4 && places.length === pins.length, id);
    assert.equal(new Set(places.map(([label]) => label)).size, places.length);
    assert.ok(units > 0 && units <= 75 && km > 0);
    count += places.length;
    const mid = places.reduce((s, [, lat]) => s + lat, 0) / places.length;
    const scale = 40075.016686 * Math.cos(mid * Math.PI / 180) * units / km;
    const north = lat => Math.asinh(Math.tan(lat * Math.PI / 180)) / (2 * Math.PI);
    for (const [i, [name, lat, lon, long]] of places.entries()) {
      assert.ok(name && long && Math.abs(lat) < 85 && Math.abs(lon) <= 180);
      const [a, b, ...listings] = counts[id][i];
      assert.deepEqual([a, b], [lat, lon], 'Rerun the competition script after moving ' + name);
      assert.equal(listings.length, 4);
      assert.ok(listings.every(n => n === null) || listings.every(n => Number.isSafeInteger(n) && n >= 0));
      assert.deepEqual(nearbySeries(id).map(series => series.values[i]), listings);
      assert.ok(topics.filter(([key]) => Number.isFinite(markets[id][key].values[i])).length >= 2, id + ' ' + name);
      const [x, y, u, v] = pins[i];
      assert.ok(x > 0 && x < 300 && y > 0 && y < 225 && u >= 24 && u <= 276 && v >= 24 && v <= 201);
      assert.ok(Math.abs(x - pins[0][0] - (lon - places[0][2]) / 360 * scale) < .1, id + ' longitude ' + name);
      assert.ok(Math.abs(y - pins[0][1] - (north(places[0][1]) - north(lat)) * scale) < .1, id + ' latitude ' + name);
      for (const [, , x2, y2] of pins.slice(0, i)) assert.ok(Math.max(Math.abs(x2-u), Math.abs(y2-v)) >= 49.99, id);
    }
    for (const item of [...observations(markets[id]), ...nearbySeries(id)]) {
      assert.ok(item.unit && item.label && item.period && item.note && item.sources.length, id);
      assert.equal(item.values.length, places.length);
      if (item.qualifiers) {
        assert.equal(item.qualifiers.length, places.length);
        assert.ok(item.qualifiers.every(s => s === null || typeof s === 'string'));
      }
      assert.ok(item.values.every(v => v === null || Number.isFinite(v)));
      if (item.unit !== 'listings') assert.ok(item.values.some(Number.isFinite));
      for (const [title, url] of item.sources) assert.ok(title && new URL(url).protocol === 'https:', url);
      const { bars, zero } = localBars(item);
      for (const [j, bar] of bars.entries()) {
        if (item.values[j] === null) {
          assert.equal(bar, null);
          continue;
        }
        assert.ok(bar.left >= 0 && bar.left + bar.width <= 100.00001);
        assert.ok(Math.abs(bar.left + (item.values[j] < 0 ? bar.width : 0) - zero) < .001);
      }
    }
  }
  assert.equal(count, 152);
});

test('changes have a shared zero and negative changes run left, including Singapore', () => {
  assert.deepEqual(localBars({ values: markets.singapore.spending.values.slice(0, 2) }), { zero: 50, bars: [{ left: 50, width: 50 }, { left: 0, width: 50 }] });
  assert.deepEqual(localBars({ values: [-2, 0, null] }).bars, [{ left: 0, width: 100 }, { left: 100, width: 0 }, null]);
  assert.equal(localBars({ values: [0, 0] }).bars[0].width, 0);
  assert.deepEqual(markets['new-york'].demand.values.slice(0, 2), [8259, 53773]);
  assert.equal(markets['san-francisco'].spending.values[0], 4000.83);
  assert.deepEqual(markets['new-york'].supplemental[2].values.slice(0, 2), [447148857, 664737470]);
  assert.equal(markets['new-york'].supplemental[0].values[0], 2360);
  assert.equal(markets['san-francisco'].supplemental[1].values[4], 630320.23);
});

test('local market evidence is accessible without scripting and listed in guide sources', () => {
  for (const { id } of releasedCities) {
    const html = cityHubMarkup(id);
    assert.ok(html.includes('href="#market-map"') && html.includes('id="market-map"'));
    assert.ok(html.includes('/market-maps/' + id + '.webp'));
    assert.ok(html.includes('All figures and sources'));
    assert.ok(cityHubDownload(id).replaceAll('\r\n', '\n').includes(localText(id).join('\n')));
    const urls = cityHubSources(cityHubContent[id]).map(s => s.url);
    for (const source of localSources(id)) assert.ok(urls.includes(source.url), source.url);
  }
  assert.equal(spokenDestination('Open neighborhood map in New York')?.href, '/cities/new-york#market-map');
  assert.equal(spokenDestination('Paris neighbourhoods')?.href, '/cities/paris#market-map');
});
