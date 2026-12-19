import test from 'node:test';
import assert from 'node:assert/strict';
import { cityHubDownload, cityHubMarkup } from '../scripts/city-hub-html.ts';
import { releasedCities } from '../src/data/cityReleases.ts';
import { atlasPopulationByCity } from '../src/features/cities/atlasPopulation.ts';
import { householdBudgets } from '../src/features/cities/marketSignals/householdBudgets.ts';
import { customerReach, reachPercent, reachSources, reachText } from '../src/features/cities/marketSignals/customerReach.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { cityHubSources } from '../src/features/cities/cityHubPresentation.ts';
import { spokenGuideSection } from '../src/features/cities/cityGuideSections.ts';
import { spokenReportSections } from '../src/features/cities/spokenReportSections.ts';
import { spokenDestination } from '../src/features/commerce/spokenDestination.ts';

test('all released cities have distinct boundaries and channel experiments, sharing economic data only by country', () => {
  const ids = new Set(), ideas = new Set(), economies = new Map();
  for (const { id, country } of releasedCities) {
    const reach = customerReach(id);
    ids.add(reach.centreId);
    ideas.add(reach.test);
    assert.equal(reach.economy, atlasPopulationByCity[id].sourceIso3);
    assert.equal(reach.country, country);
    if (economies.has(reach.economy)) assert.deepEqual(economies.get(reach.economy), reach.digital);
    economies.set(reach.economy, reach.digital);
    assert.deepEqual(reach.history.map(row => row.year), [2000, 2010, 2015, 2020, 2025]);
    for (const row of reach.history) {
      assert.ok(row.total <= reach.areaKm2 && row.total > row.nonResidential && row.nonResidential > 0, id);
    }
    assert.ok(reach.measure.includes('100'));
    assert.deepEqual(reach.digital.slice(0, 3).map(row => row.code), ['internet', 'con9a', 'account_t_d']);
    for (const row of reach.digital) {
      assert.ok(row.national > 0 && row.national <= 1);
      if (row.urban === null) assert.equal(id + '/' + row.code, 'lagos/fin26b');
      else assert.ok(row.urban > 0 && row.urban <= 1);
    }
  }
  assert.equal(ids.size, 24);
  assert.equal(ideas.size, 24);
  assert.equal(economies.size, 23);
});

test('verified source examples use m² to km² conversion, fractional survey rates and missing observations', () => {
  const ny = customerReach('new-york');
  assert.equal(ny.centreId, 8099);
  assert.deepEqual(ny.nearby, ['Newark','Jersey City']);
  assert.deepEqual(ny.history.at(-1), { year: 2025, total: 688.338229, nonResidential: 107.898637 });
  assert.equal(reachPercent(ny.digital[0].urban), '98.7%');
  assert.equal(reachPercent(ny.digital[0].national), '97.8%');
  assert.equal(ny.digital.length, 3);
  const shop = customerReach('lagos').digital.find(row => row.code === 'fin26b');
  assert.equal(shop.urban, null);
  assert.equal(reachPercent(shop.national), '5.8%');
  const phone = customerReach('mumbai').digital.find(row => row.code === 'con9a');
  assert.equal(reachPercent(phone.urban), '53.0%');
  assert.equal(reachPercent(phone.national), '42.0%');
});

test('the same city facts and source trail ship in static pages and text guides', () => {
  for (const { id } of releasedCities) {
    const html = cityHubMarkup(id);
    const data = customerReach(id);
    assert.match(html, /id="market-reach"/);
    assert.match(html, /href="#market-reach"/);
    assert.match(html, /stroke-dasharray="4 5"/);
    assert.ok(html.includes(data.measure));
    const urls = cityHubSources(cityHubContent[id]).map(row => row.url);
    assert.equal(new Set(urls).size, urls.length);
    for (const source of [...reachSources, householdBudgets[id].source]) assert.ok(urls.includes(source.url));
    const body = cityHubDownload(id).replaceAll('\r\n', '\n');
    assert.ok(body.includes(reachText(id).join('\n')));
    assert.equal(body.includes('Unavailable | 5.8%'), id === 'lagos');
  }
});

test('spoken navigation, exports and section shortcuts distinguish city, report and comparisons', () => {
  assert.equal(spokenGuideSection('Open digital access', 'sydney'), 'market-reach');
  assert.equal(spokenDestination('Open customer reach in Toronto')?.href, '/cities/toronto#market-reach');
  assert.equal(spokenDestination('Paris digital access')?.href, '/cities/paris#market-reach');
  assert.equal(spokenDestination('Customer reach in London and Paris'), null);
  assert.equal(spokenDestination('Excel customer reach in Mumbai')?.href, '/cities/mumbai#city-report-excel-reach');
  assert.deepEqual(spokenReportSections('Building footprint and demand'), ['demand','reach']);
  assert.equal(spokenReportSections('all eight sections')?.length, 8);
});
