import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { bands, fairs, file, source, years } from '../src/features/cities/localMarkets/bangkokBooks.ts';
import saved from '../src/features/cities/localMarkets/venueSamples/bangkok.json' with { type: 'json' };
import { bangkok } from '../server/marketFeeds/bangkok.js';
import { markets } from '../server/marketFeeds/cityFeed.js';
import { validMetric, venueReports } from '../api/market-activity.js';

const places = markets.get('bangkok');
const read = (date = '2026-12-21') => bangkok({ places, now: Date.parse(date) });
beforeEach(t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json([]));
});

const crowd = {
  date: '2026-12-14T20:18:21', link: 'https://www.ballthai.com/round-12/',
  content: { rendered: '<p>ลีกหนึ่ง ฤดูกาล 2026/27 ผ่านพ้นสัปดาห์ที่ 12</p>29,451 คน ' +
    '<p>การท่าเรือ เอฟซี 2-0 ราชบุรี เอฟซี ณ แพท สเตเดียม จำนวนผู้เข้าชม : 5,424 คน</p>' },
};

test('PAT Stadium isolates the latest home crowd and preserves the publication date', async () => {
  fetch.mock.mockImplementation(async (url, options) => {
    assert.equal(new URL(url).origin, 'https://www.ballthai.com');
    assert.equal(options.redirect, 'error');
    return Response.json([{ ...crowd, date: '2026-11-14T17:00:00' }, crowd]);
  });
  const [match] = await read();
  assert.ok(validMetric(match, places));
  assert.equal(match.period, 'Reported 2026-12-14');
  assert.equal(match.rows[0].value, 5424);
  assert.equal(match.rows[0].area, 'Khlong Toei');
  assert.equal(match.url, crowd.link);
});

test('Bad, ambiguous, stale, future or inaccessible reports leave the published series intact', async () => {
  const text = crowd.content.rendered;
  for (const rendered of [text + text, text.replace('5,424', '6,251'), text.replace('แพท', 'อื่น')]) {
    fetch.mock.mockImplementation(async () => Response.json([{ ...crowd, content: { rendered } }]));
    assert.equal((await read()).length, 5);
  }
  fetch.mock.mockImplementation(async () => Response.json([
    { ...crowd, link: 'https://example.com/other/' }, { ...crowd, date: '2026-12-31T00:00:00' },
    { ...crowd, date: '2026-09-01T00:00:00' },
  ]));
  assert.equal((await read()).length, 5);
  fetch.mock.mockImplementation(async () => { throw Error('Offline'); });
  assert.equal((await read()).length, 5);
});

test('Bangkok keeps one dated match during an outage and replaces it on recovery', async () => {
  const load = day => venueReports({ city: 'bangkok', places, now: Date.parse(day), signal: AbortSignal.timeout(500) });
  fetch.mock.mockImplementation(async () => { throw Error('offline'); });
  const fallback = await load('2026-12-29');
  assert.equal(fallback.archived, true);
  assert.match(fallback.series[0].period, /^Saved · Reported 2026-12-28$/);
  assert.equal(fallback.series[0].rows[0].value, 4732);
  assert.ok(fallback.series.every(m => validMetric(m, places)));
  assert.equal(fallback.series.filter(m => m.period.startsWith('Saved')).length, 1);
  for (const date of ['2026-12-27', '2027-04-01']) {
    assert.ok(!(await load(date)).archived);
  }
  fetch.mock.mockImplementation(async () => Response.json([{ ...crowd, date: '2026-12-22T19:00:00' }]));
  const behind = await load('2026-12-29');
  assert.equal(behind.series.filter(m => m.title === 'Port FC home crowd').length, 1);
  assert.equal(behind.series[0].rows[0].value, 4732);
  assert.equal(behind.archived, true);
  fetch.mock.mockImplementation(async () => Response.json([{ ...crowd, date: '2026-12-30T19:00:00' }]));
  const fresh = await load('2026-12-31');
  assert.ok(!fresh.archived);
  assert.equal(fresh.series.filter(m => m.title === 'Port FC home crowd').length, 1);
  assert.equal(fresh.series[0].period, 'Reported 2026-12-30');
});

test('Bangkok reports identify the district, reporting window and both mall operators', async () => {
  const series = await read();
  assert.equal(series.length, 5);
  assert.ok(series.every(metric => validMetric(metric, places)));
  const [visits, growth] = series;
  assert.equal(visits.kind, 'footfall');
  assert.deepEqual(visits.rows.map(row => [row.area, row.value]), [['Pathum Wan', 40], ['Bang Rak', 25]]);
  assert.match(visits.unit, /lower bounds/);
  assert.equal(new URL(visits.url).hostname, 'www.onebangkok.com');
  assert.equal(new URL(visits.mirrorUrl).hostname, 'www.centralpattana.co.th');
  assert.equal(visits.mirrorLabel, 'Central Pattana');
  assert.match(growth.unit, /% year on year/);
  assert.equal(growth.rows[0].value, 50);
  assert.match(growth.note, /newly opened/);
});

test('Final PUBAT event figures supersede preliminary estimates and exclude rights trades', async () => {
  const expo = (await read()).filter(metric => metric.url === 'https://pubat.or.th/statistics2569/');
  assert.deepEqual(expo.map(metric => [metric.kind, metric.rows[0].area, metric.rows[0].value]), [
    ['footfall', 'Khlong Toei', 1_360_000],
    ['spending', 'Khlong Toei', 499_810_000],
  ]);
  assert.equal(expo[1].unit, 'THB');
  assert.match(expo[1].note, /444 million.*excluding rights/);
  assert.ok(expo.every(metric => metric.period === '23 Oct – 1 Nov 2026' && metric.rows.length === 1));
});

test('City centres use matched March readings rather than unequal half-year totals', async () => {
  const [centres] = await read('2026-09-14');
  assert.equal(centres.period, 'Mar 2026');
  assert.equal(centres.kind, 'footfall');
  assert.equal(new Set(centres.rows.map(row => row.area)).size, 5);
  assert.equal(centres.rows.find(row => row.area === 'Bang Rak').value, 6_230);
  assert.ok(centres.rows.every(row => row.detail.startsWith('February')));
});

test('Bangkok withholds incomplete periods and respects cancellation', async () => {
  assert.deepEqual(await read('2026-03-31'), []);
  assert.equal((await read('2026-12-17')).length, 3);
  assert.equal((await read('2026-12-18')).length, 5);
  await assert.rejects(bangkok({ now: Date.now(), places, signal: AbortSignal.abort() }), { name: 'AbortError' });
});

test('BMA FY 2569 rows 7, 35, 6, 30, 18 match the published checksums and the saved panel', async () => {
  const report = (await read('2026-12-28')).find(m => m.title === 'Recreation centre attendance');
  assert.ok(validMetric(report, places));
  assert.equal(report.firstMonth, '2025-10');
  assert.equal(report.period, 'Sep 2026');
  assert.equal(report.url, 'https://webportal.bangkok.go.th/public/user_files_editor/299/2%20Download/b1.pdf');
  assert.equal(report.rows.flatMap(r => r.history).filter(v => v !== null).length, 57);
  assert.deepEqual(report.rows.map(row => [row.area, row.value, row.history.reduce((s, n) => s + n, 0)]), [
    ['Pathum Wan', 43824, 376402], ['Bang Rak', 7615, 61405], ['Khlong Toei', 37763, 302229],
    ['Watthana', 3741, 41128], ['Bang Na', 2412, 30280],
  ]);
  assert.deepEqual(report.rows.map(r => r.history[5]), [33392, 6230, 21796, 3376, 2748]);
  assert.deepEqual(report.rows[1].history.slice(0, 4), [null, null, null, 6953]);
  assert.match(report.note, /revised/);
  assert.deepEqual(saved.series.find(m => m.title === report.title), report);
  assert.ok(saved.series.every(m => validMetric(m, places)));
});

test('Month windows reject conflicting time spans, missing rows and invalid numbers', async () => {
  const report = (await read('2026-12-28')).find(m => m.title === 'Recreation centre attendance');
  const badRow = history => ({ ...report, rows: [{ ...report.rows[0], history }, ...report.rows.slice(1)] });
  for (const edit of [{ firstMonth: undefined }, { firstMonth: '2025-13' }, { firstMonth: '2025-09' },
    { period: 'Dec 2026' }, { rows: [] }]) assert.equal(validMetric({ ...report, ...edit }, places), false);
  for (const history of [undefined, [], report.rows[0].history.slice(1), [...report.rows[0].history.slice(1), 1],
    ...[-1, Infinity, 5.5, '3'].map(value => [value, ...report.rows[0].history.slice(1)])]) {
    assert.equal(validMetric(badRow(history), places), false);
  }
  assert.ok(validMetric(badRow([0, ...report.rows[0].history.slice(1)]), places));
});

test('BMA library counts retain district scope without reusing old map points', async () => {
  const series = await read('2026-12-28');
  assert.equal(series.length, 6);
  const report = series.find(m => m.title === 'Public library attendance');
  assert.ok(validMetric(report, places));
  assert.ok(report.url.endsWith('/b5.pdf'));
  assert.ok(report.mirrorUrl.endsWith('/09.pdf#page=38'));
  assert.deepEqual(report.rows.map(row => [row.area, row.value, row.history.reduce((s, n) => s + n, 0)]), [
    ['Pathum Wan', 8618, 111750], ['Huai Khwang', 1507, 17884], ['Khlong San', 864, 10685],
  ]);
  assert.ok(report.rows.every(row => !row.point));
  assert.match(report.mirrorLabel, /2017/);
  assert.deepEqual(saved.series.find(m => m.title === report.title), report);
});

test('PUBAT Q4.5 is event spend, kept separate from monthly budgets and organiser totals', async () => {
  const [fair, expo] = fairs;
  assert.equal(source, 'https://pubat.or.th/statistics2569/');
  assert.deepEqual(bands, ['Under 500', '500–1,000', '1,001–1,500', '1,501–2,000', '2,001–2,500', '2,501–3,000', 'Over 3,000']);
  assert.deepEqual(years, ['2022','2023','2024','2025','2026']);
  assert.deepEqual([fair.participants, expo.participants], [4734, 3355]);
  assert.deepEqual([fair.none, expo.none], [7, 9]);
  assert.deepEqual(fair.shares, [22, 33, 14, 11, 5, 3, 11]);
  assert.deepEqual(expo.shares, [24, 30, 14, 11, 6, 4, 11]);
  assert.equal(fair.shares.reduce((a, v) => a + v, 0), 99, 'do not force rounding to 100%');
  assert.deepEqual([fair.sales.at(-1), fair.visits.at(-1)], [444, 1370000]);
  const metrics = (await read()).filter(m => m.url === source);
  assert.deepEqual([expo.visits.at(-1), expo.sales.at(-1) * 1000000], metrics.map(m => m.rows[0].value));
  for (const event of fairs) {
    assert.equal(event.visits.length, years.length);
    assert.equal(event.sales.length, years.length);
    assert.ok(event.sales.every(value => Number.isFinite(value) && value > 0));
    assert.ok(event.visits.every(value => Number.isSafeInteger(value) && value > 0));
    assert.equal(event.shares.length, bands.length);
    assert.equal(event.shares.indexOf(Math.max(...event.shares)), 1);
    assert.ok(file(event.survey).startsWith('https://drive.google.com/file/d/'));
  }
  assert.equal(new Set(fairs.flatMap(f => [f.survey, f.report])).size, 4);
});
