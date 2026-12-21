import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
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
  const fallback = await load('2026-12-23');
  assert.equal(fallback.archived, true);
  assert.match(fallback.series[0].period, /^Saved · Reported 2026-12-14$/);
  assert.equal(fallback.series[0].rows[0].value, 5424);
  assert.ok(fallback.series.every(m => validMetric(m, places)));
  assert.equal(fallback.series.filter(m => m.period.startsWith('Saved')).length, 1);
  for (const date of ['2026-12-15', '2027-03-30']) {
    assert.ok(!(await load(date)).archived);
  }
  fetch.mock.mockImplementation(async () => Response.json([{ ...crowd, date: '2026-12-22T19:00:00' }]));
  const fresh = await load('2026-12-23');
  assert.ok(!fresh.archived);
  assert.equal(fresh.series.filter(m => m.title === 'Port FC home crowd').length, 1);
  assert.equal(fresh.series[0].period, 'Reported 2026-12-22');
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
