import assert from 'node:assert/strict';
import test from 'node:test';
import { markets } from '../server/marketFeeds/cityFeed.js';
import { stationEntries } from '../server/marketFeeds/londonStations.js';

const now = Date.parse('2026-12-26T10:00:00Z');
const previousKey = 'Network Demand/StationFootfall_2024_2025 .csv';
const activeKey = 'Network Demand/StationFootfall_2025_2026 .csv';
const header = 'TravelDate,DayOfWeek,Station,EntryTapCount,ExitTapCount';
const expected = [
  ['White City', 'Wood Lane', 7325, 8191],
  ['Stratford', 'Stratford', 84110, 86708],
  ['Walthamstow', 'Walthamstow Central', 18390, 17953],
  ['Brent Cross', 'Brent Cross', 2287, 2187],
];
const weekday = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long' });
const run = (time = now) => stationEntries({ now: time, signal: new AbortController().signal, places: markets.get('london') });

function day(date, rows = expected) {
  const localDay = weekday.format(Date.parse(date.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3') + 'T12:00:00Z'));
  return rows.map(([, name, entries, exits]) => [date, localDay, name, entries, exits].join(','));
}

// A full in-memory mock makes both Content-Range boundaries and byte counts
// realistic. Padding rows have distinct unmapped stations well before the
// fixtures; the first line in the tail intentionally starts partway through.
const padding = day('20251001', Array.from({ length: 2600 },
  (_, i) => ['', 'Other station ' + String(i).padStart(4, '0'), 1, 2]));

function mockArchive(t, {
  lines = day('20261219'), mediaHeader = header, status = 206, sizeDelta = 0, tailTag = '"tfl-example"',
  active = activeKey, publish = '2026-12-23T07:00:15.000Z', keys, rangeOffset = 0,
} = {}) {
  const body = Buffer.from([mediaHeader, ...padding, ...lines, ''].join('\r\n'));
  const archive = (key, modified, size) =>
    '<Contents><Key>' + key + '</Key><LastModified>' + modified + '</LastModified><Size>' + size + '</Size></Contents>';
  const index = '<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">' +
    '<Prefix>Network Demand/StationFootfall_</Prefix><MaxKeys>30</MaxKeys><IsTruncated>false</IsTruncated>' +
    (keys ?? [
      archive(previousKey, '2025-12-31T07:03:32.000Z', body.length),
      archive(active, publish, body.length + sizeDelta),
      archive('Network Demand/StationFootfall_2026.csv', publish, body.length),
    ]).join('') +
    '</ListBucketResult>';
  return t.mock.method(globalThis, 'fetch', async (target, options) => {
    const url = new URL(target);
    assert.ok(options.signal instanceof AbortSignal);
    assert.equal(options.redirect, 'error');
    const range = new Headers(options.headers).get('range');
    if (url.hostname === 's3-eu-west-1.amazonaws.com') {
      assert.equal(url.pathname, '/crowding.data.tfl.gov.uk/');
      assert.equal(url.searchParams.get('list-type'), '2');
      assert.equal(url.searchParams.get('prefix'), 'Network Demand/StationFootfall_');
      const limit = Number(url.searchParams.get('max-keys'));
      assert.ok(Number.isInteger(limit) && limit > 0 && limit <= 30);
      assert.equal(range, null);
      return new Response(index, { headers: { 'Content-Type': 'application/xml' } });
    }
    assert.equal(url.origin, 'https://crowding.data.tfl.gov.uk');
    assert.equal(decodeURIComponent(url.pathname), '/' + active);
    assert.ok(range === 'bytes=0-255' || range === 'bytes=-65536', 'Expected only bounded range reads');
    const start = range === 'bytes=0-255' ? 0 : body.length - 65536;
    const end = range === 'bytes=0-255' ? 255 : body.length - 1;
    return new Response(body.subarray(start, end + 1), {
      status,
      headers: {
        'Content-Range': 'bytes ' + (start + rangeOffset) + '-' + end + '/' + body.length,
        'Content-Type': 'application/octet-stream',
        'Content-Length': String(end - start + 1),
        'Last-Modified': new Date(publish).toUTCString(),
        ETag: start ? tailTag : '"tfl-example"',
      },
    });
  });
}

test('TfL uses bounded reads and reports only entries at the four mapped stations', async t => {
  const requests = mockArchive(t, { lines: day('20261219', [
    ...expected,
    ['Wandsworth', 'Wandsworth Road', 809, 649],
    ['White City', 'White City', 8333, 8386],
  ]) });
  const [metric] = await run();
  assert.equal(metric.kind, 'transit');
  assert.equal(metric.title, 'Rail station entry taps');
  assert.equal(metric.period, '2026-12-19');
  assert.equal(metric.unit, 'entry taps');
  assert.deepEqual(metric.rows.map(({ area, name, value }) => [area, name, value]),
    expected.map(([area, name, entries]) => [area, name, entries]));
  assert.deepEqual(metric.rows.map(row => [row.name, row.point, row.detail]), [
    ['Wood Lane', [51.509669, -0.22453], 'About 340 m from the guide pin'],
    ['Stratford', [51.541508, -0.00241], 'About 330 m from the guide pin'],
    ['Walthamstow Central', [51.582948, -0.019842], 'About 270 m from the guide pin'],
    ['Brent Cross', [51.57665, -0.213622], 'About 700 m from the guide pin'],
  ]);
  assert.match(metric.note, /station or interchange/);
  assert.match(metric.note, /OS data © Crown copyright and database rights 2016/);
  assert.match(metric.note, /Geomni UK Map data © and database rights \[2019\]/);
  assert.match(JSON.stringify(metric), /Powered by TfL Open Data/);
  assert.match(metric.url, /^https:\/\/crowding\.data\.tfl\.gov\.uk\//);
  assert.equal(metric.licenseUrl, 'https://tfl.gov.uk/corporate/terms-and-conditions/transport-data-service');
  assert.equal(requests.mock.callCount(), 3);
  const ranges = requests.mock.calls.slice(1).map(({ arguments: [, opts] }) => new Headers(opts.headers).get('range'));
  assert.deepEqual(ranges.sort(), ['bytes=-65536', 'bytes=0-255']);
});

test('TfL falls back to a shared date when a newer day is partial, duplicated, or invalid', async t => {
  const earlier = expected.map(row => [...row]);
  earlier[0][2] = 0;
  const invalid = expected.map(row => [...row]);
  invalid[1][2] = '9007199254740992';
  mockArchive(t, { lines: [
    ...day('20261219', earlier),
    ...day('20261220', invalid),
    ...day('20261221', [...expected, expected[0]]),
    ...day('20261222', expected.slice(0, 3)),
  ] });
  const [metric] = await run();
  assert.equal(metric.period, '2026-12-19');
  assert.equal(metric.rows.find(row => row.area === 'White City').value, 0);
});

test('TfL omits stale data and excludes the current local travel day during British Summer Time', async t => {
  await t.test('the only complete date is over 14 days old', async sub => {
    mockArchive(sub, { lines: [...day('20261210'), ...day('20261224', expected.slice(0, 3)), ...day('20261226')] });
    assert.deepEqual(await run(), []);
  });
  await t.test('newest raw row falls on the current London local date', async sub => {
    mockArchive(sub, { lines: [...day('20260710'), ...day('20260711')], publish: '2026-07-10T23:25:00.000Z' });
    const [metric] = await run(Date.parse('2026-07-10T23:30:00Z'));
    assert.equal(metric.period, '2026-07-10');
  });
});

test('TfL selects a new rolling archive at the start of the year', async t => {
  const requests = mockArchive(t, { active: 'Network Demand/StationFootfall_2026_2027 .csv',
    publish: '2027-01-06T07:00:00.000Z', lines: [...day('20261231'), ...day('20270102')] });
  const [metric] = await run(Date.parse('2027-01-06T12:00:00Z'));
  assert.equal(metric.period, '2027-01-02');
  assert.equal(requests.mock.callCount(), 3);
});

test('TfL rejects unrecognized archives and incorrect range responses', async t => {
  for (const [name, options] of [
    ['no permitted rolling CSV in the index', {
      keys: ['<Contents><Key>Network Demand/StationFootfall_2026.csv</Key>' +
        '<LastModified>2026-12-23T07:00:15.000Z</LastModified><Size>12822484</Size></Contents>'],
    }],
    ['unexpected CSV columns', { mediaHeader: header.replace('EntryTapCount', 'Entries') }],
    ['upstream ignores Range', { status: 200 }],
    ['file size differs from the index', { sizeDelta: 64 }],
    ['unexpected range coordinates', { rangeOffset: 1 }],
    ['file versions differ across the two reads', { tailTag: '"changed"' }],
  ]) {
    await t.test(name, async sub => {
      mockArchive(sub, options);
      await assert.rejects(run());
    });
  }
});
