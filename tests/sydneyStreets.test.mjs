import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { compile } from '../scripts/build-sydney-streets.mjs';
import data from '../src/features/cities/localMarkets/sydneyStreets.json' with { type: 'json' };
import {
  areas, day, groups, markerPositions, passes, rounds, sites, streetLabel, streets, summary,
  timeLabel, windows,
} from '../src/features/cities/localMarkets/sydneyTraffic.ts';

test('Sydney has one complete March and October sample for each day type and street block', () => {
  assert.deepEqual(rounds, ['March 2026 · Weekday', 'March 2026 · Weekend',
    'October 2026 · Weekday', 'October 2026 · Weekend']);
  assert.equal(sites.length, 125);
  assert.equal(streets.size, sites.length);
  assert.equal(new Set(sites.map(streetLabel)).size, sites.length);
  assert.equal(data.publisher, 'City of Sydney');
  assert.equal(data.licence, 'https://creativecommons.org/licenses/by/4.0/');
  assert.match(data.method, /^https:\/\/www\.cityofsydney\.nsw\.gov\.au\//);
  assert.equal(Object.keys(data.links).length, 3);
  assert.ok(gzipSync(JSON.stringify(data)).length < 30000);
  for (const site of sites) {
    assert.equal(site.counts.length, 4);
    for (const [round, values] of site.counts.entries()) {
      assert.equal(values.length, 18);
      assert.ok(values.every(value => Number.isSafeInteger(value) && value >= 0));
      const all = summary(site, round, day);
      assert.equal(all.amount, values.reduce((sum, n) => sum + n, 0));
      assert.equal(all.bars.reduce((sum, n) => sum + n, 0), all.amount);
      for (const index of windows.keys()) {
        const slice = values.slice(3 * index, 3 * index + 3);
        const group = summary(site, round, index);
        assert.equal(group.amount, slice.reduce((sum, n) => sum + n, 0));
        assert.equal(group.amount, all.bars[index]);
        assert.equal(group.peaks.length, slice.filter(value => value > 0 && value === Math.max(...slice)).length);
      }
    }
  }
});

test('published samples stay in local time and are never multiplied a second time', () => {
  const mall = streets.get(47), george = streets.get(38);
  assert.equal(streetLabel(mall), 'Pitt Street Mall · Between King Street and Market Street');
  assert.deepEqual(mall.counts.map(v => passes(v, day)), [48982, 59502, 51504, 53820]);
  assert.deepEqual(george.counts.map(v => passes(v, day)), [45750, 75204, 63924, 52458]);
  assert.deepEqual(summary(mall, 2, day).bars, [2322, 6336, 17166, 15522, 8550, 1608]);
  assert.deepEqual(summary(george, 2, 2).peaks, ['13:00']);
  assert.equal(summary(george, 2, 2).amount, 25968);
  assert.equal(timeLabel(5), '21:00–24:00');
  assert.equal(timeLabel(day), '06:00–24:00');
  assert.deepEqual(summary({ counts: [[0, 0, 0, 2, 2, 1]] }, 0, 1).peaks, ['09:00', '10:00']);
  assert.deepEqual(summary({ counts: [[0, 0, 0]] }, 0, 0).peaks, []);
});

test('the picker covers each site once, with no inferred points or area assignments', () => {
  assert.equal(areas.length, 10);
  const ids = groups.flatMap(group => group.sites.map(site => site.id));
  assert.deepEqual(ids.sort((a, b) => a - b), sites.map(site => site.id));
  assert.equal(sites.filter(site => site.area).length, 112);
  assert.deepEqual(sites.filter(site => !site.point).map(s => s.id),
    [123, 124, 132, 155, 215, 219, 222, 232, 235, 239]);
  assert.deepEqual(sites.filter(site => site.point && !site.area).map(s => s.id), [75, 90, 91]);
  assert.deepEqual(streets.get(47).point, [-33.870168, 151.208257]);
  assert.equal(streets.get(47).area, 'HR');
  assert.equal(streets.get(105).area, 'HM');
  for (const area of areas) assert.match(area.path, /^M[\d., ]+Z$/);
  for (const a of sites) for (const b of sites) {
    if (a === b) continue;
    const marks = markerPositions([a, b]);
    assert.equal(marks.length, Number(!!a.point) + Number(!!b.point));
    for (const { x, y, cx, cy, tag } of marks) {
      assert.deepEqual([x, y], (tag === 'A' ? a : b).xy);
      assert.ok(cx > 12 && cx < 238 && cy > 12 && cy < 248);
    }
    if (marks.length === 2) assert.ok(Math.abs(marks[0].cx - marks[1].cx) >= 24);
  }
});

test('source validation rejects partial, inconsistent and shifted records', () => {
  const survey = { SiteID: 38, Year: 2026, Location: 'George Street', Description: 'Block',
    DateFilter: '2026 - Weekday - October', Period: 'weekday', TotalCount: 63924 };
  streets.get(38).counts[2].forEach((value, i) => {
    survey['Time_' + String(i + 6).padStart(2, '0') + '00'] = value;
  });
  const spatialReference = { wkid: 4326 };
  const tables = (...rows) => ({
    hours: { features: rows.map(attributes => ({ attributes })) },
    pts: { spatialReference, features: [{ attributes: { Site_ID: 38 } }] },
    villages: { spatialReference, features: Array.from({ length: 10 }, (_, i) => ({
      attributes: { Code: String(i), Name: 'area ' + i },
      geometry: { rings: [[[151.20, -33.87], [151.21, -33.86], [151.22, -33.88], [151.20, -33.87]]] },
    })) },
  });
  assert.throws(() => compile({ ...tables(survey), hours: { exceededTransferLimit: true } }), /Incomplete source/);
  assert.throws(() => compile(tables({ ...survey, Time_0600: null })), /invalid hour/);
  assert.throws(() => compile(tables({ ...survey, Time_0600: 0 })), /totals disagree/);
  assert.throws(() => compile(tables({ ...survey, Period: 'weekend' })), /Unexpected survey date/);
  assert.throws(() => compile(tables(survey, survey)), /Duplicate survey/);
  assert.throws(() => compile(tables(survey, { ...survey, Description: 'Other block' })), /Block changed/);
});
