import assert from 'node:assert/strict';
import test from 'node:test';
import { cityHubDownload, cityHubMarkup } from '../scripts/city-hub-html.ts';
import { releasedCities } from '../src/data/cityReleases.ts';
import { marketNumber, marketSignals } from '../src/features/cities/marketSignals/index.ts';
import { screeningBenchmark } from '../src/features/cities/marketSignals/newYorkInvesting.ts';

test('each city publishes distinct demand and spending charts with the same observations in its downloadable guide', () => {
  assert.deepEqual(Object.keys(marketSignals).sort(), releasedCities.map(c => c.id).sort());
  for (const { id } of releasedCities) {
    const signals = marketSignals[id];
    const html = cityHubMarkup(id);
    const brief = cityHubDownload(id);
    assert.ok(html.indexOf('class="market-briefing"') < html.indexOf('class="city-atlas"'));
    assert.notEqual(signals.demand.title, signals.spending.title);
    assert.ok(signals.focus && brief.includes(signals.focus) && html.includes(signals.focus), id);
    const series = [signals.demand, signals.spending];
    if (signals.competition) series.push(signals.competition);
    if (id === 'new-york') series.push(screeningBenchmark);
    for (const metric of series) {
      assert.ok(metric.points.length >= 2 && metric.sources.length > 0, id);
      assert.equal(new Set(metric.points.map(p => p.label)).size, metric.points.length);
      for (const field of ['title', 'period', 'unit', 'scope', 'note']) assert.ok(metric[field].trim() && brief.includes(metric[field]), id+' '+field);
      for (const source of metric.sources) {
        assert.equal(new URL(source.url).protocol, 'https:');
        assert.ok(brief.includes(source.title) && brief.includes(source.url), id);
      }
      for (const point of metric.points) {
        assert.ok(point.label.trim() && Number.isFinite(point.value), id);
        assert.ok(brief.includes(point.label + ' | ' + marketNumber.format(point.value)), id);
      }
    }
    assert.equal(new Set(signals.rivals.map(r => r.name)).size, signals.rivals.length);
    assert.ok(signals.rivals.length >= 2, id);
    for (const rival of signals.rivals) {
      assert.equal(new URL(rival.source.url).protocol, 'https:');
      for (const entry of [rival.name, rival.offer, rival.channel, rival.scope, rival.source.url]) assert.ok(entry.trim() && brief.includes(entry), id);
    }
    assert.ok(brief.includes(signals.opportunity.hypothesis) && brief.includes(signals.opportunity.test), id);
    for (const section of ['market-demand','market-spending','market-competition','market-opportunity']) {
      assert.equal(html.split('id="' + section + '"').length, 2, id + ' unique ' + section);
    }
  }
});
