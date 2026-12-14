import assert from 'node:assert/strict';
import test from 'node:test';
import { cityHubDownload, cityHubMarkup } from '../scripts/city-hub-html.ts';
import { releasedCities } from '../src/data/cityReleases.ts';
import { marketNumber, marketSignals } from '../src/features/cities/marketSignals/index.ts';
import { screeningBenchmark } from '../src/features/cities/marketSignals/newYorkInvesting.ts';
import { spendingInsight } from '../src/features/cities/marketSignals/spendingInsight.ts';

test('spending calculations distinguish time, category shares and ratios, independent of row order', () => {
  const categories = ['new-york', 'berlin', 'ho-chi-minh-city', 'mexico-city', 'london', 'lagos'];
  for (const { id } of releasedCities) {
    const { spending, demand, competition } = marketSignals[id];
    const { insight } = spending;
    assert.ok(insight && Number.isFinite(insight.value), id);
    assert.equal(insight.kind === 'change', !categories.includes(id), id);
    assert.equal(demand.insight, undefined);
    assert.equal(competition.insight, undefined);
    assert.deepEqual(spendingInsight(id, { ...spending, points: [...spending.points].reverse() }), insight);
    assert.ok(cityHubDownload(id).includes(insight.display + ' · ' + insight.label));
  }
  assert.equal(marketSignals.london.spending.insight.display, '30.7%');
  assert.equal(marketSignals['new-york'].spending.insight.display, '0.68×');
  assert.equal(marketSignals.lagos.spending.insight.display, '2.00×');
  assert.equal(marketSignals.bangkok.spending.insight.display, '-4.5%');
  assert.equal(marketSignals['san-francisco'].spending.insight.label, '2025 vs 2019, before inflation');
});

test('Paris and Singapore use operator receipts and Auckland reports two separate retail years', () => {
  for (const [id, amounts, source, change] of [
    ['paris', [124.5, 134.1], 'mini-site.louvre.fr', '+7.7%'],
    ['singapore', [134.5, 144], 'www.mandai.com', '+7.1%'],
    ['auckland', [45529, 48013], 'www.stats.govt.nz', '+5.5%'],
  ]) {
    const { spending } = marketSignals[id];
    assert.deepEqual(spending.points.map(point => point.value), amounts);
    assert.ok(spending.sources.every(item => new URL(item.url).hostname === source));
    assert.equal(spending.insight.display, change);
  }
});

test('Jakarta pairs the same hotel quarters and keeps hotel credits separate from rates', () => {
  const { demand, spending, competition, rivals, opportunity } = marketSignals.jakarta;
  assert.deepEqual(demand.points.map(point => point.label), ['Q3 2025', 'Q2 2026', 'Q3 2026']);
  assert.deepEqual(spending.points.map(point => point.label), demand.points.map(point => point.label));
  assert.deepEqual(demand.points.map(point => point.value), [61.6, 59.8, 62.9]);
  assert.deepEqual(spending.points.map(point => point.value), [795000, 755240, 756370]);
  assert.equal(spending.insight.display, '-4.9%');
  assert.deepEqual(competition.points.map(point => point.value), [478225, 980592, 2643688]);
  for (const metric of [demand, spending, competition]) {
    assert.equal(metric.sources[0].url, 'https://pdf.savills.asia/asia-pacific-research/indonesia-research/id-ppty-market-spotlight-q3-2026.pdf#page=12');
  }
  assert.match(demand.scope, /all days/);
  assert.match(spending.note, /room revenue only/);
  assert.match(rivals.find(r => r.name.includes('Mandarin Oriental')).offer, /350,000 in hotel credit/);
  assert.match(rivals.find(r => r.name.includes('Kempinski')).offer, /December 30, 2026/);
  assert.match(opportunity.test, /breakfast in direct costs.*contribution per inquiry/);
  assert.doesNotMatch(cityHubDownload('jakarta'), /Monthly consumption per resident|November 2025 tourism/);
});

test('Auckland keeps each Queen Street lunch count separate from purchases and regional sales', () => {
  const { demand, opportunity } = marketSignals.auckland;
  assert.deepEqual(demand.points.map(p => [p.label, p.value]), [
    ['45 Queen Street', 3967], ['210 Queen Street', 3330], ['261 Queen Street', 2583],
    ['30 Queen Street', 2370], ['205 Queen Street', 1392], ['297 Queen Street', 1274],
  ]);
  assert.equal(demand.period, 'October 2026');
  assert.match(demand.scope, /noon to 2 pm/);
  assert.match(demand.note, /22 weekdays.*one person can pass several counters/);
  assert.ok(demand.sources.some(s => s.url.includes('hotcity.co.nz') && s.url.endsWith('.xlsx')));
  assert.ok(demand.sources.some(s => s.url === 'https://creativecommons.org/licenses/by/4.0/'));
  assert.match(opportunity.test, /paid pickups per 100 offers/);
  assert.doesNotMatch(cityHubDownload('auckland'), /airport passenger|central hostel/i);
});

test('Manila separates museum visits, family spending and advertised weekend tour prices', () => {
  const { demand, spending, competition, rivals } = marketSignals.manila;
  assert.equal(demand.points.reduce((sum, p) => sum + p.value, 0), 84358 + 45565 + 5557);
  assert.deepEqual(spending.points.map(p => p.value), [368.68, 321.59, 385.05, 460.5]);
  assert.match(spending.scope, /National Capital Region/);
  assert.match(spending.period, /2025 preliminary/);
  assert.equal(spending.insight.display, '+19.6%');
  assert.equal(competition.unit, 'PHP per person');
  assert.deepEqual(competition.points.map(p => [p.label, p.value]), [
    ['Tour Guide Manila', 1100], ['Old Manila Walks', 1950],
  ]);
  assert.deepEqual(competition.sources.map(s => s.url),
    competition.points.map(p => rivals.find(r => r.name === p.label).source.url));
  const brief = cityHubDownload('manila');
  for (const item of ['PHP 75', 'PHP 50', 'USD 29', 'PHP 390,200', 'Intramuros Administration', 'Tourism Act']) {
    assert.ok(brief.includes(item), item);
  }
});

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
