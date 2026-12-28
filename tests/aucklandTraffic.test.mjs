import assert from 'node:assert/strict';
import test from 'node:test';
import { comparison, hourView, span } from '../src/features/cities/localMarkets/aucklandTraffic.ts';
import { counters } from '../server/marketFeeds/aucklandCounters.js';

function sample() {
  const channels = counters.map(({ code, name, lat, lon }, i) => ({
    code, name, ...(lat ? { point: [lat, lon] } : {}), counts: [i, i === 4 ? null : 20 + i],
  }));
  return {
    asOf: '2026-12-21T12:00:00.000Z',
    sites: counters.slice(0, 3).map(({ name, lat, lon }, i) => ({ name, count: i + 20, lat, lon })),
    network: { starts: ['2026-12-21T10:00:00.000Z', '2026-12-21T11:00:00.000Z'], channels },
  };
}

test('official Auckland counters retain distinct direction channels and match local hours', () => {
  const result = comparison(sample());
  assert.equal(result.channels.length, 30);
  assert.equal(result.channels.filter(c => c.point).length, 23);
  const preferred = ['188 Quay St Lower Albert (NS)', '188 Quay St Lower Albert (EW)'];
  const { pair, available, maximum, index } = hourView(result, preferred, null);
  assert.equal(available, 29);
  assert.equal(maximum, 23);
  assert.equal(index, 1);
  assert.equal(pair[0].counts[index], null);
  assert.deepEqual(pair[0].point, pair[1].point);
  assert.notEqual(pair[0].code, pair[1].code);
  assert.deepEqual(span(result.starts[0]), { label: '23–00', date: '21 Dec 2026' });
  assert.deepEqual(span(result.starts[1]), { label: '00–01', date: '22 Dec 2026' });
  const old = hourView(result, preferred, result.starts[0]);
  assert.equal(old.index, 0);
  assert.equal(old.available, 30);
  assert.equal(old.maximum, maximum);
  assert.ok(hourView(result, preferred, '2026-12-20T10:00:00.000Z').latest);
  const fallback = hourView(result, ['lost','lost'], null);
  assert.notEqual(fallback.pair[0], fallback.pair[1]);
});

test('a partial or conflicting response keeps the original verified hour, without inventing history', () => {
  for (const alter of [
    d => { delete d.network; },
    d => { d.network.starts.reverse(); },
    d => { d.network.channels.splice(0, 1); },
    d => { d.network.channels[1].counts[1]++; },
    d => { d.network.channels[9].point = ['-38', 174]; },
    d => { d.network.channels[9].counts[1] = 2.5; },
    d => { d.network.channels[3].code = d.network.channels[1].code; },
    d => { d.network.channels[9].counts = []; },
    d => { d.network.channels[9].counts[1] = -1; },
    d => { d.network.channels[7].name = d.network.channels[6].name; },
  ]) {
    const input = sample();
    alter(input);
    const result = comparison(input);
    assert.deepEqual(result.starts, ['2026-12-21T11:00:00.000Z']);
    assert.equal(result.channels.length, 3);
    assert.deepEqual(result.channels.map(c => c.counts), [[20],[21],[22]]);
  }
  assert.equal(comparison({sites: []}), null);
});
