import test from 'node:test';
import assert from 'node:assert/strict';
import { feeds } from '../server/marketFeeds/east.js';

const now = Date.parse('2026-12-21T09:00:00Z');
const params = () => ({ now, signal: AbortSignal.timeout(3000), places: [] });
const modified = { 'Last-Modified': 'Fri, 18 Dec 2026 09:00:00 GMT' };
const mock = (t, respond) => t.mock.method(globalThis, 'fetch', (url, options) => {
  assert.ok(options.signal);
  assert.equal(options.redirect, 'error');
  return Promise.resolve(respond(new URL(url)));
});

const seoulRow = code => ({ status: 'ok', poi_code: code, data: { CITYDATA: {
  AREA_CD: code,
  LIVE_PPLTN_STTS: { LIVE_PPLTN_STTS: {
    REPLACE_YN: 'N', PPLTN_TIME: '2026-12-21 17:05', AREA_PPLTN_MIN: '17000', AREA_PPLTN_MAX: '18000',
  } },
  LIVE_CMRCL_STTS: {
    AREA_SH_PAYMENT_AMT_MIN: '800000', AREA_SH_PAYMENT_AMT_MAX: '900000',
    AREA_SH_PAYMENT_CNT: '27', CMRCL_TIME: '20261221 1720',
    CMRCL_RSB: { CMRCL_RSB: [{ RSB_MID_CTGR: '제과/커피/패스트푸드', RSB_MCT_TIME: '202611', RSB_MCT_CNT: '48' }] },
  },
} } });
const listing = () => Response.json([
  { name: 'seoul_rtd_20261221_1735.json', size: 14300000 },
  { name: 'seoul_rtd_20261221_1755.json', size: 123000 },
  { name: 'seoul_rtd_20261221_1759../bad.json', size: 14300000 },
]);

test('Seoul selects one substantial release, keeps band floors and reports only comparable readings', async t => {
  const result = [seoulRow('POI003'), seoulRow('POI014'), seoulRow('POI055')];
  result[2].data.CITYDATA.LIVE_CMRCL_STTS.CMRCL_TIME = '20261221 1730';
  result[2].data.CITYDATA.LIVE_PPLTN_STTS.LIVE_PPLTN_STTS.REPLACE_YN = 'Y';
  const fetch = mock(t, url => {
    if (url.hostname === 'api.github.com') return listing();
    assert.equal(url.pathname, '/imok-lena/seoul-rtd-collector/main/data/20261221/seoul_rtd_20261221_1735.json');
    return Response.json(result);
  });
  const [card, mobile, rivals] = await feeds.seoul(params());
  assert.equal(fetch.mock.calls.length, 2);
  assert.equal(card.rows.length, 2);
  assert.equal(card.rows[0].value, 800000);
  assert.match(card.rows[0].detail, /900,000 · 27 payments/);
  assert.equal(card.rows[1].area, 'Gangnam');
  assert.equal(card.license, 'KOGL Type 1');
  assert.match(card.period, /17:20 KST/);
  assert.equal(mobile.kind, 'presence');
  assert.equal(mobile.rows.length, 2);
  assert.equal(rivals.rows.length, 3);
  assert.equal(rivals.period, 'Nov 2026');
  assert.equal(rivals.rows[0].value, 48);
});

test('Seoul rejects stale estimates and invalid payment bands independently of monthly data', async t => {
  const result = ['POI003', 'POI014'].map(seoulRow);
  for (const { data: { CITYDATA: row } } of result) {
    row.LIVE_CMRCL_STTS.AREA_SH_PAYMENT_AMT_MAX = '800';
    row.LIVE_PPLTN_STTS.LIVE_PPLTN_STTS.PPLTN_TIME = '2026-12-20 08:00';
  }
  mock(t, url => url.hostname === 'api.github.com' ? listing() : Response.json(result));
  assert.deepEqual((await feeds.seoul(params())).map(m => m.kind), ['competition']);
});

const streets = ['Pitt Street Mall', 'Elizabeth Street', 'Market Street', 'George Street'];
function walks() {
  return streets.flatMap((Location, i) => ['Weekday', 'Weekend'].map(period => ({ attributes: {
    SiteID: [47, 48, 37, 38][i], Location, Year: 2026, DateFilter: '2026 - ' + period + ' - October',
    Period: period.toLowerCase(), TotalCount: (period === 'Weekday' ? 1650 : 2100) + i,
  } })));
}

test('Sydney keeps weekday and weekend street counts separate from monthly station exits', async t => {
  mock(t, url => {
    if (url.hostname === 'services1.arcgis.com') return Response.json({ features: walks() });
    const { Station } = JSON.parse(url.searchParams.get('filters'));
    return Response.json({ result: { records: Station.map((s, i) => ({
      Station: s, Station_Type: i === 2 ? 'Metro Shared' : 'Train', MonthYear: '2026-11-01T00:00:00',
      Entry_Exit: 'Exit', Trip: String(12300 + i),
    })) } });
  });
  const [walking, transit] = await feeds.sydney(params());
  assert.equal(walking.period, 'Oct 2026');
  assert.equal(walking.rows[0].value, 1650);
  assert.match(walking.rows[0].detail, /2,100/);
  assert.equal(transit.period, 'Nov 2026');
  assert.equal(transit.rows.length, 8);
  assert.equal(transit.rows[0].area, 'Sydney CBD');
  assert.equal(transit.rows[2].value, 12302);
});

test('Sydney rejects duplicated sites and respects source failures', async t => {
  mock(t, url => url.hostname === 'services1.arcgis.com'
    ? Response.json({ features: [...walks(), walks()[0]] }) : new Response(null, { status: 503 }));
  assert.deepEqual(await feeds.sydney(params()), []);
});

test('Singapore counts nearby government food stalls, excludes future sites and separates city sales', async t => {
  const point = (lon, status) => ({ geometry: { type: 'Point', coordinates: [lon, 1.26] },
    properties: { STATUS: status, NUMBER_OF_COOKED_FOOD_STALLS: 19 } });
  mock(t, url => {
    if (url.hostname === 'tablebuilder.singstat.gov.sg') return Response.json({ Data: { id: 'M602181', row: [{
      rowText: 'Value Of Food & Beverage Sales - Estimated', uoM: 'Million Dollars',
      columns: [{ key: '2026 Oct', value: '1679' }, { key: '2026 Nov', value: 'na' }],
    }] } });
    if (url.hostname === 'api-open.data.gov.sg') return Response.json({ data: {
      url: 'https://s3.ap-southeast-1.amazonaws.com/blobs.data.gov.sg/d_4a086da0a5553be1d89383cd90d07ecd.geojson',
    } });
    return Response.json({ features: [point(103.81, 'Existing'), point(103.82, 'Under Construction')] }, { headers: modified });
  });
  const [stalls, sales] = await feeds.singapore({ ...params(), places: [['HarbourFront', 1.26, 103.82], ['Orchard', 1.30, 103.83]] });
  assert.deepEqual(stalls.rows.map(r => r.value), [19, 0]);
  assert.equal(sales.rows[0].value, 1679);
  assert.ok(!sales.rows[0].area);
});

test('Singapore will not fetch an arbitrary download location supplied in a ticket', async t => {
  const fetch = mock(t, () => Response.json({ data: { url: 'https://invalid.example/dataset' } }));
  assert.deepEqual(await feeds.singapore(params()), []);
  assert.equal(fetch.mock.calls.length, 2);
});

test('Tokyo matches the lodging address town, including blank IDs, excluding nearby towns and operator addresses', async t => {
  mock(t, url => {
    const town = url.pathname.includes('toshima') ? '池袋' : '上野';
    const first = ',,,,,"hotel, wing A",,東京都' + (town === '池袋' ? '豊島区' : '台東区');
    const lines = [',,,,,,,所在地_連結表記,営業者_所在地_連結表記', first + town + '１丁目,',
      first + town + '二丁目,', first + '東' + town + '1丁目,', first + town + '本町1丁目,',
      ...Array(8).fill(first + '別町1丁目,' + town + '一丁目')];
    return new Response(lines.join('\n'), { headers: modified });
  });
  const [report] = await feeds.tokyo(params());
  assert.deepEqual(report.rows.map(row => [row.area, row.value]), [['Ikebukuro', 2], ['Ueno', 2]]);
  assert.ok(!JSON.stringify(report).includes('wing A'));
});

function shanghaiFixture(t, feb) {
  const title = feb ? '2' : '11';
  const date = feb ? '1-2' : '11';
  const path = '/ydsj51/20261215/' + 'a'.repeat(32) + '.html';
  mock(t, url => {
    if (url.pathname === '/ydsj51/') return new Response('<a href="' + path + '" title="2026年' + title + '月社会消费品零售总额">');
    assert.equal(url.pathname, path);
    return new Response(['社会消费品零售总额', '2026年' + date + '月', '指标 ' + date + '月 （亿元） 比去年',
      '社会消费品零售总额 1427.92 4.8 15067.34 -1.0', '限额以上单位主要商品零售情况',
      '其中：粮油、食品类 128.73 5.6 1400.63 5.0', '化妆品类 161.44 8.7 1400.77 3.4', '日用品类 133.25 -14.0 1228.56 2.7',
    ].map(s => '<tr><td>' + s + '</td></tr>').join(''));
  });
}

test('Shanghai uses monthly amounts instead of year-to-date values and converts units to CNY million', async t => {
  shanghaiFixture(t, false);
  const [report] = await feeds.shanghai(params());
  assert.equal(report.period, 'Nov 2026');
  assert.equal(report.rows[0].value, 16144);
  assert.match(report.rows[1].detail, /-14.0%/);
  assert.equal(report.rows.length, 3);
  assert.equal(report.rows[0].area, undefined);
});

test('Shanghai labels combined January–February publications and rejects old releases', async t => {
  shanghaiFixture(t, true);
  assert.deepEqual(await feeds.shanghai(params()), []);
  const [report] = await feeds.shanghai({ ...params(), now: Date.parse('2026-03-23') });
  assert.equal(report.period, 'Jan–Feb 2026');
});
