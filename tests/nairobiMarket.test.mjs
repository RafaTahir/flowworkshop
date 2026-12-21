import assert from 'node:assert/strict';
import test from 'node:test';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import https from 'node:https';
import { strToU8, zipSync } from 'fflate';
import { nairobi } from '../server/marketFeeds/nairobi.js';
import { validMetric, venueReports } from '../api/market-activity.js';
import { markets } from '../server/marketFeeds/cityFeed.js';

const now = Date.parse('2026-12-21T10:00Z');
const signal = AbortSignal.timeout(30_000);
function provider(t, reply) {
  return t.mock.method(https, 'get', (url, options, callback) => {
    const body = reply(url);
    const response = Readable.from([Buffer.from(body ?? '')]);
    callback(Object.assign(response, { statusCode: body ? 200 : 404, headers: {}, complete: true }));
    return new EventEmitter();
  });
}

function workbook(year, unit = '‘000') {
  const strings = ['Table 12.11: Number of Visitors to National Parks', 'Table 12.13: Number of Visitors to Museums',
    unit, year + '*', 'Nairobi …', 'Nairobi Safari Walk', 'Nairobi Mini Orphanage',
    'Nairobi National &amp; Nairobi Snake Park ', 'Nairobi Gallery', 'Karen Blixen'];
  const cell = (pos, n) => '<c r="' + pos + '" t="s"><v>' + n + '</v></c>';
  const sheet = index => strToU8('<row r="1">' + cell('A1', index) + '</row><row r="2">' + cell('M2', 2) +
    '</row><row r="3">' + cell('M3', 3) + '</row>' + [4, 5, 6].map(n =>
      '<row r="' + n + '">' + cell('A' + n, n + index * 3) + '<c r="L' + n + '"/><c r="M' + n + '"><v>' + n + '.1</v></c></row>').join(''));
  return zipSync({
    'xl/sharedStrings.xml': strToU8(strings.map(s => '<si><t>' + s + '</t></si>').join('')),
    'xl/worksheets/sheet11.xml': sheet(0), 'xl/worksheets/sheet14.xml': sheet(1),
  });
}

const fixture = (id, day, team = 'Gor Mahia FC') =>
  '<tr><td>1.</td><td>Thu, ' + day + 'th Nov 26</td><td><a href="score.php?s=' + id + '">' +
    team + ' <b>(3 - 0)</b> Mombasa United FC</a></td><td>1,289,400</td><td>300</td><td>4,298</td></tr>';
const headers = ['', 'Date', 'Fixture', 'Gate Collections', 'Ordinary Ticket', 'Estimated Attendance']
  .map(label => '<th>' + label + '</th>').join('');

test('Nairobi reads observed visits and cash receipts separately, checking hosts and new match venues', async t => {
  const mock = provider(t, url => {
    if (url.endsWith('.xlsx')) return workbook(2025);
    if (url.includes('gate_collections')) return headers + fixture(10404, 26) + fixture(11111, 20) +
      fixture(10300, 19) + fixture(10222, 18, '3K FC') + fixture(10404, 26) + fixture(10200, 31);
    const ground = url.endsWith('11111') ? 'Kasarani International Stadium' : 'Mombasa Stadium';
    return '<span class="glyphicon glyphicon-map-marker"></span> ' + ground + '</b>';
  });
  const reports = await nairobi({ now, signal, places: markets.get('nairobi') });
  const visits = reports.find(m => m.title === 'Park and museum visits');
  const sales = reports.find(m => m.title === 'Football ticket sales');
  assert.ok(reports.every(m => validMetric(m, [])));
  assert.equal(visits.period, '2025 · annual');
  assert.ok(visits.url.endsWith('/2026-economic-survey/'));
  assert.ok(visits.mirrorUrl.endsWith('Chapter-12-Tourism-Sector.xlsx'));
  assert.deepEqual(visits.rows.map(r => r.value), [6100, 6100, 5100, 5100, 4100, 4100]);
  assert.match(visits.rows.find(r => r.name.startsWith('Museum Hill')).detail, /0\.5 km straight line from the Parklands pin/);
  assert.match(sales.rows[0].detail, /Wilson View pin/);
  assert.match(sales.rows[1].detail, /Mirema pin/);
  assert.deepEqual(sales.rows.map(r => [r.name, r.value]), [['Nyayo · 26 Nov 2026', 1289400], ['Kasarani · 20 Nov 2026', 1289400]]);
  assert.equal(mock.mock.calls.length, 4);
  for (const { arguments: [url, options] } of mock.mock.calls) {
    assert.ok(url.startsWith('https://'));
    assert.equal(options.signal, signal);
    assert.notEqual(options.rejectUnauthorized, false);
  }
});

test('Nairobi keeps saved dates if KNBS changes units or the gate collections column shifts', async t => {
  provider(t, url => url.endsWith('.xlsx') ? workbook(2025, 'Millions') :
    headers.replace('Gate Collections', 'Estimated Attendance') + fixture(10404, 26));
  const reports = await nairobi({ now, signal });
  const visits = reports.find(m => m.title === 'Park and museum visits');
  assert.equal(visits.period, 'Saved release · 2025 · annual');
  assert.equal(visits.rows[0].value, 459900);
  assert.ok(!reports.some(m => m.title === 'Football ticket sales'));
  assert.equal(reports.find(m => m.title === 'Mashemeji Derby ticket sales').rows[0].value, 12382700);
});

test('Nairobi keeps dated receipts when only the match source fails', async t => {
  provider(t, url => url.endsWith('.xlsx') ? workbook(2025) : undefined);
  const load = day => venueReports({ city: 'nairobi', places: markets.get('nairobi'), now: Date.parse(day), signal });
  const report = await load('2026-12-25');
  assert.equal(report.archived, true);
  assert.equal(report.series[0].period, 'Saved · 1 Nov 2026 – 26 Nov 2026');
  assert.equal(report.series[0].rows[0].value, 1289400);
  assert.ok(report.series.some(m => m.period === '2025 · annual'));
  assert.ok(!(await load('2027-03-12')).archived);
});

test('Nairobi updates the annual edition only from a new KNBS workbook', async t => {
  provider(t, url => {
    if (url.includes('/reports/')) return '<a href="https://www.knbs.or.ke/wp-content/uploads/2027/07/Chapter-12-Tourism-Sector.xlsx">';
    if (url.endsWith('.xlsx')) return workbook(2026);
  });
  const reports = await nairobi({ now: Date.parse('2027-10-01'), signal });
  assert.equal(reports.find(m => m.title === 'Park and museum visits').period, '2026 · annual');
  assert.ok(!reports.some(m => m.title === 'Mashemeji Derby ticket sales'));
});

test('Nairobi limits report sizes and never treats off-host workbooks as trusted', async t => {
  const calls = provider(t, url => {
    if (url.includes('/reports/')) return '<a href="https://other.test/wp-content/uploads/2027/01/Chapter-12-Tourism-Sector.xlsx">';
    return headers + fixture(10404, 26) + ' '.repeat(150_001);
  });
  const reports = await nairobi({ now: Date.parse('2027-01-03'), signal });
  assert.equal(calls.mock.calls.length, 2);
  assert.ok(!calls.mock.calls.some(call => call.arguments[0].includes('other.test')));
  assert.ok(reports.some(m => m.period === 'Saved release · 2025 · annual'));
  assert.ok(!reports.some(m => m.title === 'Football ticket sales'));
});
