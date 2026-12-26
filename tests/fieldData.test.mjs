import assert from 'node:assert/strict';
import test from 'node:test';
import { markets } from '../src/features/cities/localMarkets/data.ts';
import {
  amountMinor, conversion, fieldLink, fieldPrefix, finished, formatSales, moneyFor, observationDuration, parseTest,
  perRecordedHour, readTests, relevant, startTest, summarize, transition, writeTest, zoneFor,
} from '../src/features/cities/localMarkets/fieldData.ts';
import { pairFromSearch, pairToken } from '../src/features/cities/localMarkets/pairSelection.ts';

const ny = { city: 'new-york', first: 4, second: 0 };
const start = Date.parse('2026-11-01T05:30:00Z');
const stop = { type: 'stop', now: start + 60000 };
const resume = { type: 'resume', now: stop.now };
const person = { type: 'visitors', change: 1 };
const buyer = { type: 'buyers', change: 1 };
const charge = amount => ({ type: 'save', amount });

function store() {
  const data = new Map();
  return {
    get length() { return data.size; },
    key: i => [...data.keys()][i],
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
}

function session(pair = ny, startedAt = start) {
  return {
    ...startTest(pair, startedAt), status: 'saved', endedAt: startedAt + 60000,
    visitors: 10, buyers: 2, revenueMinor: 1234,
  };
}

test('each released market preserves local currency, ordered sites and private counts across reloads', () => {
  const codes = {
    'new-york': 'USD', 'san-francisco': 'USD', toronto: 'CAD', 'mexico-city': 'MXN', 'sao-paulo': 'BRL',
    london: 'GBP', paris: 'EUR', berlin: 'EUR', lagos: 'NGN', nairobi: 'KES', 'cape-town': 'ZAR',
    dubai: 'AED', mumbai: 'INR', bangkok: 'THB', 'kuala-lumpur': 'MYR', singapore: 'SGD',
    jakarta: 'IDR', manila: 'PHP', 'ho-chi-minh-city': 'VND', shanghai: 'CNY',
    seoul: 'KRW', tokyo: 'JPY', sydney: 'AUD', auckland: 'NZD',
  };
  assert.deepEqual(Object.keys(codes).sort(), Object.keys(markets).sort());
  for (const [city, currency] of Object.entries(codes)) {
    const pair = { city, first: markets[city].places.length - 1, second: 0 };
    const local = store();
    const saved = session(pair);
    assert.equal(writeTest(local, null, saved), true);
    assert.equal(Object.hasOwn(JSON.parse(local.getItem(fieldPrefix + saved.id)), 'pause'), false);
    assert.equal(observationDuration(saved), 60000);
    assert.deepEqual(readTests(local), { tests: [saved], malformed: false });
    const link = new URL(fieldLink(saved), 'https://example.test');
    assert.equal(link.pathname, '/cities/' + city);
    assert.equal(link.hash, '#market-map');
    assert.deepEqual([...link.searchParams], [['areas', pairToken(pair)], ['field', '1']]);
    assert.deepEqual(pairFromSearch(city, link.search), pair);
    assert.ok(zoneFor(city));
    assert.deepEqual(relevant([saved], pair, 'today', start), [saved]);

    const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
    assert.deepEqual(moneyFor(city), { currency, digits });
    assert.equal(formatSales(city, 123456), currency + (digits ? ' 1,234.56' : ' 123,456'));
  }
});

test('number pad keeps exact minor units and distinguishes unknown revenue from zero', () => {
  for (const [value, expected] of [['0', 0], ['0.', 0], ['1.2', 120], ['0.29', 29],
    ['001.03', 103], ['99999999999.99', 9999999999999]]) {
    assert.equal(amountMinor(value, 2), expected);
  }
  for (const invalid of ['', ' ', '.', '.9', '1.111', '-1', '1e5', 'NaN', '$12', '1,000', '100000000000']) {
    assert.equal(amountMinor(invalid, 2), null);
  }
  assert.equal(amountMinor('500', 0), 500);
  assert.equal(amountMinor('500.', 0), null);
  assert.equal(amountMinor('500.00', 0), null);
  assert.equal(formatSales('tokyo', 500), 'JPY 500');
  assert.equal(formatSales('new-york', 1), 'USD 0.01');
});

test('visitor and buyer taps can be undone without ever allowing impossible counts', () => {
  const empty = Object.freeze(startTest(ny, start));
  assert.equal(finished(empty), false);
  assert.equal(empty.endedAt, null);
  assert.equal(empty.revenueMinor, null);
  assert.notEqual(startTest(ny, start).id, empty.id);
  const undoPerson = { ...person, change: -1 };
  const undoBuyer = { ...buyer, change: -1 };
  for (const action of [buyer, undoPerson, undoBuyer, charge(100), resume]) {
    assert.deepEqual(transition(empty, action), empty);
  }
  const visitor = transition(empty, person);
  const sale = transition(visitor, buyer);
  assert.deepEqual(sale, { ...empty, visitors: 1, buyers: 1 });
  assert.deepEqual(transition(sale, buyer), sale);
  assert.deepEqual(transition(sale, undoPerson), sale);
  assert.deepEqual(transition(sale, undoBuyer), visitor);
  assert.deepEqual(transition(visitor, undoPerson), empty);
  const limit = { ...sale, visitors: 99999999 };
  assert.deepEqual(transition(limit, person), limit);
});

test('stop, resume, save and correcting the total preserve observation times and counts', () => {
  const row = transition(transition(startTest(ny, start), person), buyer);
  assert.equal(transition(row, { ...stop, now: start - 5000 }).endedAt, start);
  const review = transition(row, stop);
  assert.deepEqual(review, { ...row, status: 'review', endedAt: stop.now });
  assert.equal(finished(review), false);
  assert.deepEqual(transition(review, resume), row);
  assert.deepEqual(transition(review, person), review);
  for (const invalid of [-1, 10.5, 1e13, NaN, Infinity]) {
    assert.deepEqual(transition(review, charge(invalid)), review);
  }
  const saved = transition(review, charge(null));
  assert.equal(finished(saved), true);
  assert.equal(saved.revenueMinor, null);
  for (const action of [person, buyer, stop, resume]) assert.deepEqual(transition(saved, action), saved);
  assert.deepEqual(transition(saved, charge(790)), { ...saved, revenueMinor: 790 });
  assert.equal(transition(saved, charge(0)).revenueMinor, 0);
  const noBuyers = transition(startTest(ny, start), stop);
  assert.equal(transition(noBuyers, charge(null)).revenueMinor, 0);
  assert.equal(transition(noBuyers, charge(500)).revenueMinor, 0);
});

test('pause freezes counted time and blocks all taps until counting continues', () => {
  const row = transition(transition(startTest(ny, start), person), buyer);
  const pause = { type: 'pause', now: start + 30000 };
  const paused = transition(row, pause);
  assert.deepEqual(paused.pause, { totalMs: 0, since: pause.now });
  assert.equal(observationDuration(paused, start + 90000), 30000);
  for (const action of [person, buyer, { ...person, change: -1 }, { ...buyer, change: -1 }, pause]) {
    assert.equal(transition(paused, action), paused);
  }
  assert.equal(transition(paused, { type: 'continue', now: NaN }), paused);
  assert.deepEqual(transition(paused, { type: 'continue', now: pause.now }), row);
  const running = transition(paused, { type: 'continue', now: start + 90000 });
  assert.deepEqual(running.pause, { totalMs: 60000, since: null });
  assert.equal(observationDuration(running, start + 110000), 50000);
  assert.equal(transition(running, person).visitors, 2);
});

test('finishing during a break and returning from review excludes both intervals', () => {
  let row = transition(transition(startTest(ny, start), person), buyer);
  row = transition(row, { type: 'pause', now: start + 30000 });
  row = transition(row, { type: 'continue', now: start + 90000 });
  row = transition(row, { type: 'pause', now: start + 120000 });
  const review = transition(row, { type: 'stop', now: start + 180000 });
  assert.equal(review.endedAt, start + 180000);
  assert.deepEqual(review.pause, { totalMs: 120000, since: null });
  assert.equal(observationDuration(review), 60000);
  const running = transition(review, { type: 'resume', now: start + 240000 });
  assert.equal(running.endedAt, null);
  assert.deepEqual(running.pause, { totalMs: 180000, since: null });
  assert.equal(observationDuration(running, start + 240000), 60000);
  const saved = transition(transition(running, { type: 'stop', now: start + 300000 }), charge(200));
  assert.equal(finished(saved), true);
  assert.equal(observationDuration(saved), 120000);
  assert.equal(summarize([saved, session()]).duration, 180000);
});

test('a paused draft survives reload and stale edits cannot bypass its timer', () => {
  const row = startTest(ny, start);
  const key = fieldPrefix + row.id;
  const local = store();
  assert.equal(writeTest(local, null, row), true);
  const paused = transition(row, { type: 'pause', now: start + 30000 });
  assert.equal(writeTest(local, row, paused), true);
  assert.equal(writeTest(local, row, transition(row, person)), false);
  assert.deepEqual(readTests(local), { tests: [paused], malformed: false });
  const raw = JSON.parse(local.getItem(key));
  for (const bad of [
    null, [], {}, { totalMs: 0 }, { totalMs: -1, since: null },
    { totalMs: .5, since: null }, { totalMs: Number.MAX_SAFE_INTEGER, since: null },
    { totalMs: 0, since: start - 1 }, { totalMs: 31000, since: start + 30000 },
    { totalMs: 0, since: 'tomorrow' },
  ]) {
    assert.equal(parseTest(key, JSON.stringify({ ...raw, pause: bad })), null, JSON.stringify(bad));
  }
  const saved = { ...raw, status: 'saved', endedAt: start + 30000, revenueMinor: 0 };
  assert.equal(parseTest(key, JSON.stringify(saved)), null);
  assert.equal(parseTest(key, JSON.stringify({ ...saved, pause: { totalMs: 31000, since: null } })), null);
  const continued = transition(paused, { type: 'continue', now: start + 90000 });
  assert.equal(writeTest(local, paused, continued), true);
  assert.deepEqual(readTests(local), { tests: [continued], malformed: false });
});

test('hourly rates use recorded time and require both duration and data', () => {
  assert.equal(perRecordedHour(60, 45 * 60_000), 80);
  assert.equal(perRecordedHour(60, 90 * 60_000), 40);
  assert.equal(perRecordedHour(0, 90 * 60_000), 0);
  assert.equal(perRecordedHour(null, 90 * 60_000), null);
  assert.equal(perRecordedHour(60, 0), null);
});

test('conversion pools buyers and traffic, and partial sales never become estimated revenue', () => {
  assert.equal(conversion(0, 0), '—');
  assert.equal(conversion(10, 0), '0%');
  assert.equal(conversion(3, 2), '66.7%');
  assert.equal(conversion(1, 1), '100%');
  assert.deepEqual(summarize([]), {
    visitors: 0, buyers: 0, duration: 0, revenue: null, missing: 0, sessions: 0, rate: '—',
  });
  const a = session();
  const b = { ...session(), visitors: 90, buyers: 3, endedAt: start + 3600000, revenueMinor: null };
  assert.deepEqual(summarize([a, b]), {
    visitors: 100, buyers: 5, duration: 3660000, revenue: null, missing: 1, sessions: 2, rate: '5%',
  });
  assert.equal(summarize([a, { ...b, revenueMinor: 99 }]).revenue, 1333);
});

test('results follow observed sites even if the comparison partner changes, ignoring drafts and other cities', () => {
  const a = session();
  const b = session({ ...ny, first: ny.second, second: 2 });
  const other = session({ ...ny, first: 2 });
  const elsewhere = session({ city: 'london', first: 0, second: 1 });
  const draft = startTest(ny, start);
  const rows = [a, draft, elsewhere, transition(draft, stop), b, other];
  assert.deepEqual(relevant(rows, ny, 'all', start), [a, b]);
  assert.deepEqual(relevant(rows, { ...ny, second: 2 }, 'all', start), [a, other]);
});

test('today uses local start day across midnight, the date line and the repeated daylight-saving hour', () => {
  for (const [city, midnight] of [['auckland', '2026-12-31T11:00:00Z'], ['new-york', '2026-11-01T04:00:00Z']]) {
    const pair = { city, first: 0, second: 1 };
    const now = Date.parse(midnight);
    const before = session(pair, now - 1);
    const after = session(pair, now);
    assert.deepEqual(relevant([before, after], pair, 'today', now + 60000), [after]);
  }
  const repeated = [session(ny, start), session(ny, start + 3600000)];
  assert.deepEqual(relevant(repeated, ny, 'today', start + 7200000), repeated);
});

test('seven local calendar days include the entire first date after an offset change', () => {
  const now = Date.parse('2026-11-04T04:59:59Z'); // November 3, 23:59 EST
  const cutoff = Date.parse('2026-10-28T04:00:00Z'); // October 28, 00:00 EDT
  const oldest = session(ny, cutoff);
  const today = session(ny, now - 60000);
  const rows = [session(ny, cutoff - 1), oldest, today, session(ny, now + 1000)];
  assert.deepEqual(relevant(rows, ny, 'week', now), [oldest, today]);
});

test('storage rejects stale writes and deletes while preserving unrelated sessions and preferences', () => {
  const local = store();
  local.setItem('theme', 'dark');
  const row = startTest(ny, start);
  const later = session(ny, start + 1000);
  const next = transition(row, person);
  assert.equal(writeTest(local, null, row), true);
  assert.equal(writeTest(local, null, later), true);
  assert.equal(writeTest(local, null, row), false);
  assert.equal(writeTest(local, row, next), true);
  assert.equal(writeTest(local, row, transition(row, stop)), false);
  assert.equal(writeTest(local, row, null), false);
  assert.deepEqual(readTests(local), { tests: [later, next], malformed: false });
  assert.equal(writeTest(local, next, null), true);
  assert.equal(writeTest(local, next, transition(next, stop)), false);
  assert.deepEqual(readTests(local), { tests: [later], malformed: false });
  assert.equal(local.getItem('theme'), 'dark');
});

test('corrupt and inconsistent records are flagged without mutating them or hiding valid history', () => {
  const local = store();
  const row = session();
  writeTest(local, null, row);
  const key = fieldPrefix + row.id;
  const valid = JSON.parse(local.getItem(key));
  for (const invalid of [
    { city: 'unknown' }, { areas: 'dumbo--dumbo' }, { id: 'different' }, { startedAt: 0 },
    { endedAt: null }, { endedAt: start - 1 }, { status: 'count' }, { status: 'other' },
    { buyers: -1 }, { buyers: 11 }, { buyers: 0 }, { visitors: 1e8 }, { visitors: 9.5 },
    { revenueMinor: -1 }, { revenueMinor: 1.5 }, { revenueMinor: 1e13 }, { status: 'review' },
  ]) {
    const raw = JSON.stringify({ ...valid, ...invalid });
    assert.equal(parseTest(key, raw), null, JSON.stringify(invalid));
  }
  assert.equal(parseTest(fieldPrefix, JSON.stringify({ ...valid, id: '' })), null);
  local.setItem(fieldPrefix + 'broken', '{bad');
  assert.deepEqual(readTests(local), { tests: [row], malformed: true });
  assert.equal(local.getItem(fieldPrefix + 'broken'), '{bad');
});
