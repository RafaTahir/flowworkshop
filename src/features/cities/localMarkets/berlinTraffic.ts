import catalogue from './berlinCounterSites.json' with { type: 'json' };
import zones from './berlinAreas.json' with { type: 'json' };
import type { Snapshot } from './usePublicReadings.ts';

export const sites = catalogue;
export const areas = zones;
export const links = {
  source: 'https://daten.berlin.de/datensaetze/berlin-zaehlt-mobilitaet',
  data: 'https://berlin-zaehlt.de/csv/',
  method: 'https://berlin-zaehlt.de/csv/READ_ME',
  limits: 'https://faq.telraam.net/en/article/4/what-and-how-your-telraam-counts-and-does-not-count',
  licence: 'https://creativecommons.org/licenses/by/4.0/',
  streets: 'https://daten.berlin.de/datensaetze/detailnetz-berlin-wfs-4f2045ef',
  districts: 'https://daten.berlin.de/datensaetze/alkis-berlin-ortsteile-wfs-61bd3084',
};
export type Segment = typeof sites[number] & { counts: (number | null)[] };
type Network = { starts: string[]; channels: Segment[]; limited: boolean };
type Counts = Pick<Segment, 'id' | 'counts'>;
const byId = new Map(sites.map(site => [site.id, site]));
const reference = [9000009135, 9000008993, 9000001833];
const hour = 3_600_000;
const timeZone = 'Europe/Berlin';
const clock = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' });
const calendar = new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'short', year: 'numeric' });
const short = new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'short' });
const weekday = new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short' });
export const dateLabel = (stamp: string) => calendar.format(Date.parse(stamp));
export const dayLabel = (stamp: string) => ({
  date: short.format(Date.parse(stamp)), weekday: weekday.format(Date.parse(stamp)),
});

function atNoon(time: number) {
  return Number.isFinite(time) && time % hour === 0 && clock.format(time) === '12';
}

function validCount(value: number | null) {
  return value !== null && Number.isSafeInteger(value) && value >= 0;
}

function extended(snapshot: Snapshot, end: number, original: Segment[]): Network | null {
  const { asOf, starts, channels } = (snapshot.network ?? {}) as Partial<{
    asOf: string; starts: string[]; channels: Counts[];
  }>;
  const latest = Date.parse(asOf ?? '');
  if (!atNoon(latest - hour) || latest < end || latest > Date.now() || latest - end >= 72 * hour ||
    !Array.isArray(starts) || starts.length !== 7 ||
    !starts.every((stamp, i) => {
      if (typeof stamp !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:00:00\.000Z$/.test(stamp)) return false;
      const time = Date.parse(stamp);
      // Consecutive local noons are 23, 24 or 25 hours apart across DST.
      return atNoon(time) && (i === 6 ? time === latest - hour :
        typeof starts[i + 1] === 'string' && Math.abs(Date.parse(starts[i + 1]) - time - 24 * hour) <= hour);
    })) return null;
  if (!Array.isArray(channels) || channels.length !== sites.length ||
    !channels.every(row => row && byId.has(row.id) && Array.isArray(row.counts) &&
      row.counts.length === starts.length && row.counts.every(n => n === null || validCount(n))) ||
    new Set(channels.map(row => row.id)).size !== sites.length ||
    channels.filter(row => row.counts[6] !== null).length < 2) return null;
  const anchor = starts.indexOf(new Date(end - hour).toISOString());
  if (anchor === -1 || !original.every(site =>
    channels.find(row => row.id === site.id)?.counts[anchor] === site.counts[0])) return null;
  return {
    starts, limited: false,
    channels: channels.map(({ id, counts }) => ({ ...byId.get(id)!, counts })),
  };
}

export function comparison(snapshot: Snapshot): Network | null {
  const end = Date.parse(snapshot.asOf ?? '');
  if (!atNoon(end - hour) || end > Date.now() || Date.now() - end >= 72 * hour) return null;
  const original: Segment[] = [];
  if (snapshot.sites.length) {
    if (snapshot.sites.length !== reference.length) return null;
    for (const id of reference) {
      const site = byId.get(id)!;
      const entry = snapshot.sites.find(s => s.lat === site.point[0] && s.lon === site.point[1]);
      if (!entry || !validCount(entry.count)) return null;
      original.push({ ...site, counts: [entry.count] });
    }
  }
  return extended(snapshot, end, original) ?? (original.length ? {
    starts: [new Date(end - hour).toISOString()], channels: original, limited: true,
  } : null);
}

export function dayView(network: Network, ids: number[], stamp: string | null) {
  const { starts, channels } = network;
  const index = stamp && starts.includes(stamp) ? starts.indexOf(stamp) : starts.length - 1;
  const available = channels.filter(site => site.counts[index] !== null);
  const recent = channels.filter(site => site.counts[starts.length - 1] !== null);
  // Prefer the two clearly named reference streets, then a named segment
  // with as few gaps as possible. Keep explicit choices even on missing days.
  const rank = (s: Segment) => s.id === reference[0] ? -2 : s.id === reference[1] ? -1 :
    s.id === reference[2] ? 8 : s.counts.filter(value => value === null).length;
  const choices = recent.sort((a, b) => rank(a) - rank(b) || a.id - b.id);
  const first = channels.find(s => s.id === ids[0]) ?? choices.find(s => s.id !== ids[1])!;
  const second = channels.find(s => s.id === ids[1] && s !== first) ?? choices.find(s => s !== first)!;
  const pair = [first, second];
  const groups = [...new Set(channels.map(s => s.district))].sort((a, b) => a.localeCompare(b, 'de'))
    .map(name => ({ name, code: name, sites: channels.filter(s => s.district === name) }));
  return {
    pair, index, groups, available: available.length, latest: index === starts.length - 1,
    maximum: Math.max(1, ...pair.flatMap(s => s.counts.map(n => n ?? 0))),
  };
}
