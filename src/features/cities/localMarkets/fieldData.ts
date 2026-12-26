import { isReleasedCity, type ReleasedCityId } from '../../../data/cityReleases.ts';
import { cityTimeZones } from '../CityLocalTime.ts';
import { pairPath, pairToken, parsePair, type Pair } from './pairSelection.ts';

const currencyByCity: Record<ReleasedCityId, string> = {
  'new-york': 'USD', 'san-francisco': 'USD', toronto: 'CAD', 'mexico-city': 'MXN', 'sao-paulo': 'BRL',
  london: 'GBP', berlin: 'EUR', paris: 'EUR', lagos: 'NGN', nairobi: 'KES', 'cape-town': 'ZAR',
  dubai: 'AED', mumbai: 'INR', shanghai: 'CNY', tokyo: 'JPY', seoul: 'KRW', singapore: 'SGD',
  'kuala-lumpur': 'MYR', bangkok: 'THB', manila: 'PHP', jakarta: 'IDR', 'ho-chi-minh-city': 'VND',
  sydney: 'AUD', auckland: 'NZD',
};

export const zoneFor = (city: ReleasedCityId) => cityTimeZones[city];

export function moneyFor(city: ReleasedCityId) {
  const currency = currencyByCity[city];
  return { currency, digits: new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2 };
}

export function amountMinor(value: string, digits: number): number | null {
  if (!/^\d{1,11}(\.\d{0,2})?$/.test(value)) return null;
  const [main, sub = ''] = value.split('.');
  if (sub.length > digits || (!digits && value.includes('.'))) return null;
  return Number(main + sub.padEnd(digits, '0'));
}

export function formatSales(city: ReleasedCityId, value: number) {
  const { currency, digits } = moneyFor(city);
  return currency + ' ' + (value / (10 ** digits)).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export type FieldTest = Pair & {
  id: string; startedAt: number; endedAt: number | null;
  visitors: number; buyers: number; revenueMinor: number | null;
  status: 'count' | 'review' | 'saved';
  pause?: { totalMs: number; since: number | null };
};

export type Finished = FieldTest & { endedAt: number; status: 'saved' };
export function finished(row: FieldTest): row is Finished {
  return row.status === 'saved' && row.endedAt !== null;
}

export const fieldLink = (pair: Pair) => pairPath(pair).replace('#market-map', '&field=1#market-map');
export const fieldPrefix = 'flow:field:1:';

export function conversion(visitors: number, buyers: number) {
  return visitors ? (100 * buyers / visitors).toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%' : '—';
}

type ObservationClock = Pick<FieldTest, 'startedAt' | 'endedAt' | 'pause'>;

export function observationDuration(row: ObservationClock, now = Date.now()) {
  const until = row.pause?.since ?? row.endedAt ?? now;
  return Math.max(0, until - row.startedAt - (row.pause?.totalMs ?? 0));
}

export function summarize(rows: ReadonlyArray<Pick<Finished, 'visitors' | 'buyers' | 'startedAt' | 'endedAt' | 'revenueMinor' | 'pause'>>) {
  const totals = rows.reduce((total, row) => ({
    visitors: total.visitors + row.visitors,
    buyers: total.buyers + row.buyers,
    duration: total.duration + observationDuration(row),
    revenue: total.revenue + (row.revenueMinor ?? 0),
    missing: total.missing + Number(row.revenueMinor === null),
  }), { visitors: 0, buyers: 0, duration: 0, revenue: 0, missing: 0 });
  return {
    ...totals, sessions: rows.length, rate: conversion(totals.visitors, totals.buyers),
    revenue: rows.length && !totals.missing ? totals.revenue : null,
  };
}

export function perRecordedHour(value: number | null, durationMs: number) {
  return value === null || durationMs <= 0 ? null : value * 3600000 / durationMs;
}

export function relevant(rows: FieldTest[], pair: Pair, period: 'all' | 'today' | 'week', now: number) {
  const format = new Intl.DateTimeFormat('en-CA', { timeZone: zoneFor(pair.city), year: 'numeric', month: '2-digit', day: '2-digit' });
  // Day boundaries follow the market, including offset changes at daylight saving.
  function day(time: number) {
    const parts = format.formatToParts(time);
    const read = (type: string) => Number(parts.find(p => p.type === type)?.value);
    return Date.UTC(read('year'), read('month') - 1, read('day')) / 86400000;
  }
  const today = day(now);
  return rows.filter(finished).filter(row => row.city === pair.city && (row.first === pair.first || row.first === pair.second)
    && (period === 'all' || (day(row.startedAt) <= today && day(row.startedAt) >= today - (period === 'today' ? 0 : 6))));
}

// The first location is the observed site. The second only remembers the comparison to reopen.
export function startTest(pair: Pair, now = Date.now()): FieldTest {
  return { ...pair, id: crypto.randomUUID(), startedAt: now, endedAt: null, status: 'count',
    visitors: 0, buyers: 0, revenueMinor: null };
}

export type FieldAction = { type: 'visitors' | 'buyers'; change: 1 | -1 } |
  { type: 'pause' | 'continue' | 'stop' | 'resume'; now: number } | { type: 'save'; amount: number | null };

const time = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n > 0 && n < 8640000000000000;

function closePause(row: FieldTest, totalMs: number): FieldTest {
  const next = { ...row };
  if (totalMs) next.pause = { totalMs, since: null };
  else delete next.pause;
  return next;
}

export function transition(row: FieldTest, action: FieldAction): FieldTest {
  if ('now' in action && !time(action.now)) return row;
  const pausedMs = row.pause?.totalMs ?? 0;
  if (row.status === 'count') {
    const since = row.pause?.since ?? null;
    if (action.type === 'pause' && since === null) {
      return { ...row, pause: { totalMs: pausedMs, since: Math.max(action.now, row.startedAt + pausedMs) } };
    }
    if (action.type === 'continue' && since !== null) {
      return closePause(row, pausedMs + Math.max(0, action.now - since));
    }
    if (action.type === 'stop') {
      const endedAt = Math.max(action.now, since ?? row.startedAt + pausedMs);
      return closePause({ ...row, status: 'review', endedAt }, pausedMs + (since === null ? 0 : endedAt - since));
    }
    if (since === null && (action.type === 'visitors' || action.type === 'buyers')) {
      const next = { ...row, [action.type]: row[action.type] + action.change };
      if (next.buyers >= 0 && next.visitors >= next.buyers && next.visitors <= 99999999) return next;
    }
  }
  if (row.status === 'review' && action.type === 'resume' && row.endedAt !== null) {
    return closePause({ ...row, status: 'count', endedAt: null }, pausedMs + Math.max(0, action.now - row.endedAt));
  }
  if (row.status !== 'count' && action.type === 'save' && (action.amount === null ||
    (Number.isSafeInteger(action.amount) && action.amount >= 0 && action.amount < 1e13))) {
    return { ...row, status: 'saved', revenueMinor: row.buyers ? action.amount : 0 };
  }
  return row;
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

function serialize(row: FieldTest) {
  const { id, city, status, startedAt, endedAt, visitors, buyers, revenueMinor, pause } = row;
  return JSON.stringify({ id, city, areas: pairToken(row), status, startedAt, endedAt, visitors, buyers, revenueMinor,
    pause: pause && { totalMs: pause.totalMs, since: pause.since } });
}

export function parseTest(key: string, raw: string): FieldTest | null {
  try {
    const { id, city, areas, status, startedAt, endedAt, visitors, buyers, revenueMinor, pause } = JSON.parse(raw);
    if (typeof id !== 'string' || !id.trim() || key !== fieldPrefix + id || !isReleasedCity(city) || typeof areas !== 'string') return null;
    const pair = parsePair(city, areas);
    if (!pair || !['count', 'review', 'saved'].includes(status) || !time(startedAt) ||
      (status === 'count' ? endedAt !== null : !time(endedAt) || endedAt < startedAt) ||
      !Number.isSafeInteger(visitors) || !Number.isSafeInteger(buyers) || visitors > 99999999 || buyers < 0 || buyers > visitors ||
      (status !== 'saved' ? revenueMinor !== null : !buyers && revenueMinor !== 0) ||
      (revenueMinor !== null && (!Number.isSafeInteger(revenueMinor) || revenueMinor < 0 || revenueMinor >= 1e13))) return null;
    const row = { ...pair, id, status, startedAt, endedAt, visitors, buyers, revenueMinor };
    if (pause === undefined) return row;
    if (!pause || typeof pause !== 'object') return null;
    const { totalMs, since } = pause;
    if (!Number.isSafeInteger(totalMs) || totalMs < 0 || !time(startedAt + totalMs) ||
      (since !== null && (status !== 'count' || !time(since)))) return null;
    const boundary = since ?? endedAt;
    if (boundary !== null && boundary < startedAt + totalMs) return null;
    return { ...row, pause: { totalMs, since } };
  } catch { return null; }
}

export function readTests(storage: Store) {
  const tests: FieldTest[] = [];
  let malformed = false;
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(fieldPrefix)) continue;
    const row = parseTest(key, storage.getItem(key) ?? '');
    if (row) tests.push(row);
    else malformed = true;
  }
  return { tests: tests.sort((a, b) => b.startedAt - a.startedAt), malformed };
}

// One small record per session. Each tap touches only that record, regardless of log size.
export function writeTest(storage: Store, before: FieldTest | null, after: FieldTest | null) {
  const key = fieldPrefix + (before ?? after)!.id;
  const stored = storage.getItem(key);
  const current = stored === null ? null : parseTest(key, stored);
  if ((before ? !current || serialize(current) !== serialize(before) : stored !== null)) return false;
  if (after) storage.setItem(key, serialize(after));
  else storage.removeItem(key);
  return true;
}
