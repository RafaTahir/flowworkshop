import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  studies, movement, admissions, draft, receipts, displayReading, startingPair, attractions, cinemas, museums,
} from '../src/features/cities/localMarkets/venueHistory.ts';

const sample = city => JSON.parse(readFileSync(new URL(
  '../src/features/cities/localMarkets/venueSamples/' + city + '.json', import.meta.url), 'utf8')).series;
const total = values => values.reduce((sum, n) => sum + n, 0);

test('11 Nairobi years keep KNBS units, provisional 2025, and only three blank gallery cells', () => {
  const { years, measures, sources } = studies.nairobi;
  assert.equal(years[0], 2015);
  assert.equal(years[10], 2025);
  assert.equal(years.length, 11);
  assert.match(measures[0].note, /2025 counts are provisional/);
  assert.equal(measures[0].unit, 'Visits in thousands');
  assert.ok(sources[0][1].endsWith('/Chapter-12-Tourism-Sector.xlsx'));
  const readings = measures[0].history;
  assert.equal(readings.flat().filter(n => n !== null).length, 63);
  assert.deepEqual(readings[4].slice(0, 4), [null, null, null, 5.7]);
  // Independent totals in hundreds of visits, KNBS Tables 12.11 and 12.13.
  assert.deepEqual(readings.map(row => total(row.map(n => Math.round(n * 10)))),
    [28293, 18617, 39148, 27816, 407, 4476]);
  const current = sample('nairobi').find(s => s.title === 'Park and museum visits');
  assert.ok(current.period.includes('2025'));
  for (const [i, site] of attractions.entries()) {
    assert.equal(readings[i].length, 11);
    const row = current.rows.find(r => r.name === site.area + ' · ' + site.name);
    assert.equal(row.value, Math.round(readings[i].at(-1) * 1000));
  }
  assert.equal(displayReading('nairobi', 110), '110.0');
  assert.equal(displayReading('nairobi', null), '—');
  assert.equal(displayReading('nairobi', 0), '0.0');
  assert.equal(movement(readings[1]), 'Down <0.1%');
});

test('Lagos aligns venue names across four rankings, including the 2024 sales column', () => {
  const [tickets, gross, yieldPerTicket] = studies.lagos.measures;
  const original = sample('lagos');
  const counts = original.find(s => s.title === 'Cinema admissions');
  const ticketSales = original.find(s => s.title === 'Box office per admission');
  assert.equal(new Set(cinemas.map(r => r.area)).size, 8);
  // FilmOne / Comscore p. 26, matched by theatre name, in the guide's order.
  assert.deepEqual(gross.history.map(r => r[0]),
    [829536225, 838745700, 821388800, 397224500, 387318500, 353119000, 301244500, 288720100]);
  assert.deepEqual([tickets, gross].flatMap(s => [0, 1].map(i => total(s.history.map(row => row[i])))),
    [781340, 824378, 4217297325, 5662266400]);
  for (const [i, entry] of cinemas.entries()) {
    const attendance = counts.rows.find(r => r.area === entry.area);
    const sales = ticketSales.rows.find(r => r.area === entry.area);
    assert.equal(attendance.value, tickets.history[i][1]);
    assert.ok(attendance.detail.endsWith('from ' + displayReading('lagos', tickets.history[i][0]) + ' in 2024'));
    assert.ok(sales.detail.startsWith('₦' + displayReading('lagos', gross.history[i][1])));
    for (const y of [0, 1]) assert.equal(yieldPerTicket.history[i][y], gross.history[i][y] / tickets.history[i][y]);
    assert.equal(Math.round(yieldPerTicket.history[i][1]), sales.value);
  }
  assert.deepEqual(studies.lagos.sources.map(([, u]) => new URL(u).hash), ['#p=26', '#p=27', '#p=24', '#p=25']);
  assert.deepEqual(startingPair('lagos', ['Ikota', 'Festac']), [6, 4]);
  assert.deepEqual(startingPair('lagos', ['Lekki', 'Lekki']), [0, 1]);
  assert.deepEqual(startingPair('lagos', ['Ikeja', 'Unknown']), [0, 1]);
});

test('HCMC uses published full- and half-price counts and reconciled ticket receipts, excluding projections', () => {
  const study = studies['ho-chi-minh-city'];
  const [paid, fees] = study.measures;
  assert.equal(museums.length, 4);
  assert.deepEqual(study.years, [2024, 2025]);
  assert.deepEqual(paid.history, [[147067, 148333], [156300, 175500], [157000, 152000], [1251175, 1317000]]);
  assert.deepEqual(fees.history, [[3362, 3400], [3848, 4187], [5607, 5560], [46956, 48600]]);
  // The last three sites in the city report lie outside the four-museum sample.
  assert.equal(total(fees.history.map(r => r[0])) + 6340 + 3260 + 11480, 80853);
  assert.equal(total(fees.history.map(r => r[1])) + 9050 + 4010 + 10690, 85497);
  assert.equal(85497 - 48600 + 48006, 84903);
  const published = sample('ho-chi-minh-city');
  for (const [title, data, href] of [['Museum visits', paid, admissions], ['Museum admission receipts', fees, receipts]]) {
    const report = published.find(r => r.title === title);
    assert.equal(report.url, href);
    if (data === fees) assert.equal(report.mirrorUrl, draft);
    for (const row of report.rows) {
      assert.equal(row.value, total(data.history.map((r, i) => museums[i].area === row.area ? r[1] : 0)));
    }
  }
});

test('changes compare adjacent readings only, never replacing an absent or zero baseline', () => {
  assert.equal(movement([130, null, 90]), undefined);
  assert.equal(movement([60, 0, 90]), undefined);
  assert.equal(movement([20, null]), undefined);
  assert.equal(movement([20, 0]), '-100.0%');
  assert.equal(movement([20, 20]), '0.0%');
  assert.equal(movement([20, 25]), '+25.0%');
  for (const { measures, years, sites, initial, sources } of Object.values(studies)) {
    assert.notEqual(initial[0], initial[1]);
    assert.ok(sources.every(([, href]) => new URL(href).protocol === 'https:'));
    for (const { history } of measures) {
      assert.equal(history.length, sites.length);
      for (const row of history) {
        assert.equal(row.length, years.length);
        assert.ok(row.every(n => n === null || Number.isFinite(n) && n >= 0));
      }
    }
  }
});
