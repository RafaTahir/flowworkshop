import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CityAtlas } from '../src/features/cities/CityAtlas.ts';
import { atlasGuideText, atlasTable } from '../src/features/cities/cityAtlasModel.ts';
import { atlasClimate } from '../src/features/cities/atlasClimate.ts';
import { releasedCities } from '../src/data/cityReleases.ts';

test('printed/exported data distinguish urban-centre residents, land density, projections and grid-point climate', () => {
  assert.deepEqual(atlasTable('new-york', 'population').rows[4], ['2025', '13,920,148', 'Estimate']);
  assert.deepEqual(atlasTable('new-york', 'population').rows[5], ['2030', '13,833,498', 'Projection']);
  assert.deepEqual(atlasTable('new-york', 'density').rows[4], ['2025', '5,172.85', 'Estimate']);
  assert.deepEqual(atlasTable('mumbai', 'climate').rows[6], ['Jul', '25.57', '26.6']);
});

test('all public cities deliver a native radio group, three accessible data tables and their sources in the guide', () => {
  for (const { id, name } of releasedCities) {
    const html = renderToStaticMarkup(createElement(CityAtlas, { cityId: id, cityName: name, demand: 'Local demand finding' }));
    const exported = atlasGuideText(id).join('\n');
    assert.equal((html.match(/type="radio"/g) || []).length, 3, id);
    assert.equal((html.match(/<caption>/g) || []).length, 3, id);
    assert.equal((html.match(/role="img"/g) || []).length, 4, id);
    assert.match(html, /id="city-data"/);
    assert.match(html, /href="#city-market-demand"/);
    for (const key of ['population', 'density', 'climate']) {
      const table = atlasTable(id, key);
      assert.ok(exported.includes(table.caption));
      assert.ok(exported.includes(table.rows.map(row => row.join(' | ')).join('\n')));
    }
    assert.ok(exported.includes(atlasClimate[id].sourceUrl));
  }
});
