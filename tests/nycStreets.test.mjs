import assert from 'node:assert/strict';
import test from 'node:test';
import { compile, value } from '../scripts/build-nyc-streets.mjs';
import { markerPositions, streetLabel } from '../src/features/cities/localMarkets/streetLocations.ts';
import {
  areas, blocks, groups, links, mapped, months, periodLabel, periods, reading, sites, surveyPair, version,
} from '../src/features/cities/localMarkets/nycTraffic.ts';

test('NYC Open Data edition and coverage across boroughs and bridge paths', () => {
  assert.equal(version, '2026-11-17');
  assert.ok(links.counts.includes('cqsj-cfgu'));
  assert.ok(links.method.endsWith('bi-annual-ped-count-readme.pdf'));
  assert.ok(links.locations.endsWith('inkn-q76z'));
  assert.ok(links.boroughs.endsWith('gthc-hcne'));
  assert.deepEqual(groups.map(g => [g.name, g.sites.length]), [
    ['Bronx', 8], ['Brooklyn', 26], ['Manhattan', 36], ['Queens', 25], ['Staten Island', 5],
    ['East River Bridges', 5], ['Harlem River Bridges', 9],
  ]);
  assert.equal(sites.length, 114);
  assert.equal(new Set(groups.flatMap(g => g.sites)).size, 114);
  assert.equal(new Set(sites.map(streetLabel)).size, 114);
  assert.deepEqual(sites.map(s => s.id), Array.from({ length: 114 }, (_, i) => i + 1));
  assert.equal(sites.flatMap(s => s.counts).filter(n => n !== null).length, 678);
  // Column checksums for transcription errors only. Counts are not additive across screenlines.
  assert.deepEqual(Array.from({ length: 6 }, (_, i) => sites.reduce((s, a) => s + a.counts[i], 0)),
    [195383, 538285, 307300, 178517, 514354, 335880]);
  assert.equal(blocks.get(114).name, 'Wards Island Bridge');
  assert.equal(blocks.get(33).name, 'Van Brunt Street');
  assert.equal(blocks.get(76).name, 'Fresh Pond Road');
});

test('New York charts preserve the original totals and divide by two or three hours', () => {
  assert.deepEqual(months, ['May 2026', 'Sep 2026']);
  assert.deepEqual(periods.map((_, i) => periodLabel(i)),
    ['Weekday 07:00–09:00', 'Weekday 16:00–19:00', 'Saturday 12:00–14:00']);
  const chart = surveyPair([53, 47], 1, 1);
  assert.equal(chart.selection, 'Weekday 16:00–19:00 · Sep 2026');
  assert.deepEqual(chart.names, ['Wall Street · New Street to Nassau Street', 'Fulton Street · Broadway to Nassau Street']);
  assert.deepEqual(chart.totals, [7668, 7469]);
  assert.deepEqual(chart.bars, [[1887, 1721], [2556, 7469 / 3], [2522, 2094]]);
  assert.equal(chart.maximum, 2556);
  assert.deepEqual(surveyPair([53, 47], 0, 2).totals, [4818, 3910]);
  assert.deepEqual(surveyPair([44, 57], 1, 1).totals, [20969, 21057]);
  assert.deepEqual(surveyPair([101, 1], 0, 0).totals, [709, 881]);
  for (const site of sites) {
    assert.equal(site.counts.length, 6);
    for (let m = 0; m < 2; ++m) for (let s = 0; s < 3; ++s) {
      const { count, rate } = reading(site, m, s);
      if (site.id === 26) assert.deepEqual([count, rate], [null, null]);
      else {
        assert.ok(Number.isSafeInteger(count) && count > 0);
        assert.equal(count / (s === 1 ? 3 : 2), rate);
      }
    }
  }
});

test('Jay Street has no counts, Richmond Hill Road has no verified pin', () => {
  const data = surveyPair([26, 99], 1, 2);
  assert.deepEqual(data.totals, [null, 46]);
  assert.deepEqual(data.bars, [[null, 27.5], [null, 36], [null, 23]]);
  assert.equal(data.maximum, 36);
  assert.deepEqual(markerPositions(data.pair).map(m => m.tag), ['A']);
  assert.deepEqual(markerPositions([...data.pair].reverse()).map(m => m.tag), ['B']);
  assert.equal(blocks.get(99).point, undefined);
  assert.equal(blocks.get(99).xy, undefined);
  assert.equal(mapped.length, 113);
});

test('all site pairs fit the map and still point to surveyed positions', () => {
  assert.equal(areas.length, 5);
  for (const area of areas) assert.match(area.path, /^M[\d., MZ-]+Z$/);
  assert.deepEqual(blocks.get(53).point, [40.7073354, -74.0109865]);
  for (let i = 0; i < sites.length; i++) for (let j = i + 1; j < sites.length; j++) {
    const pair = [sites[i], sites[j]];
    const markers = markerPositions(pair);
    assert.equal(markers.length, pair.filter(site => site.point).length);
    for (const { site, x, y, cx, cy } of markers) {
      assert.deepEqual([x, y], site.xy);
      assert.ok(cx >= 12 && cx <= 238 && cy >= 12 && cy <= 248);
      const [lat, lon] = site.point;
      assert.ok(Math.abs(y - (130 - (lat - 40.707) * 510)) < .006);
      assert.ok(Math.abs(x - (125 + (lon + 73.977) * 510 * Math.cos(40.707 * Math.PI / 180))) < .006);
    }
    if (markers.length === 2) assert.ok(Math.abs(markers[0].cx - markers[1].cx) >= 43.99);
  }
});

test('missing-data rules and refresh guard reject changed editions or duplicate sites', () => {
  assert.equal(value('1192'), 1192);
  for (const v of [null, undefined, 0, '0']) assert.equal(value(v), null);
  for (const v of ['2k', '-1', '12.5', '12,345', '', {}, true]) assert.throws(() => value(v), /Invalid count/);
  const metadata = { id: 'cqsj-cfgu', attribution: 'Department of Transportation (DOT)', rowsUpdatedAt: 0 };
  const survey = sites.map(s => ({ loc: s.id }));
  assert.throws(() => compile({ metadata, survey }), /Review the new DOT edition/);
  assert.throws(() => compile({ metadata, survey: survey.slice(1) }), assert.AssertionError);
  assert.throws(() => compile({ metadata, survey: survey.map(() => survey[0]) }), assert.AssertionError);
});
