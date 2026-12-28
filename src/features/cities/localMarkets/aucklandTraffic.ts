import type { Snapshot } from './usePublicReadings.ts';

export type Channel = { code: string; name: string; point?: [number, number]; counts: (number | null)[] };
export type Network = { starts: string[]; channels: Channel[] };
const hour = 3_600_000;
const timeZone = 'Pacific/Auckland';
const clock = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' });
const calendar = new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'short', year: 'numeric' });

function usable(network: unknown, snapshot: Snapshot): network is Network {
  const { starts, channels } = (network ?? {}) as Partial<Network>;
  if (!Array.isArray(starts) || starts.length < 1 || starts.length > 6 || !snapshot.asOf ||
    !starts.every((stamp, i) => typeof stamp === 'string' &&
      Date.parse(stamp) === Date.parse(snapshot.asOf!) - (starts.length - i) * hour)) return false;
  if (!Array.isArray(channels) || channels.length < 3 || channels.length > 30 ||
    !channels.every(c => c && typeof c.code === 'string' && /^[A-Z0-9]{1,10}$/.test(c.code) &&
      typeof c.name === 'string' && c.name.trim() && c.name.length <= 70 &&
      (c.point === undefined || (Array.isArray(c.point) && c.point.length === 2 &&
        c.point.every(Number.isFinite) && c.point[0] > -37 && c.point[0] < -36 &&
        c.point[1] > 174 && c.point[1] < 175)) &&
      Array.isArray(c.counts) && c.counts.length === starts.length &&
      c.counts.every(n => n === null || (Number.isSafeInteger(n) && n >= 0)))) return false;
  if (new Set(channels.map(c => c.code)).size !== channels.length ||
      new Set(channels.map(c => c.name)).size !== channels.length) return false;
  return snapshot.sites.every(site => channels.some(c => c.name === site.name &&
    c.point?.[0] === site.lat && c.point?.[1] === site.lon && c.counts[starts.length - 1] === site.count));
}

export function comparison(snapshot: Snapshot): Network | null {
  if (usable(snapshot.network, snapshot)) return snapshot.network;
  if (!Number.isFinite(Date.parse(snapshot.asOf ?? '')) || snapshot.sites.length < 2) return null;
  // The original three-site response is sufficient to compare a single hour.
  return {
    starts: [new Date(Date.parse(snapshot.asOf!) - hour).toISOString()],
    channels: snapshot.sites.map(({ name, lat, lon, count }, i) => ({
      code: 'SITE' + i, name, counts: [count],
      point: Number.isFinite(lat) && Number.isFinite(lon) ? [lat, lon] : undefined,
    })),
  };
}

export function span(stamp: string) {
  const start = Date.parse(stamp);
  const label = clock.format(start) + '–' + clock.format(start + hour);
  return { label, date: calendar.format(start) };
}

export function hourView(network: Network, preferred: string[], stamp: string | null) {
  const { starts, channels } = network;
  const index = stamp && starts.includes(stamp) ? starts.indexOf(stamp) : starts.length - 1;
  const first = channels.find(c => c.name === preferred[0]) ?? channels[0];
  const second = channels.find(c => c.name === preferred[1] && c.code !== first.code)
    ?? channels.find(c => c.code !== first.code)!;
  const pair = [first, second];
  const available = channels.filter(c => c.counts[index] !== null);
  return {
    pair, index, available: available.length, latest: index === starts.length - 1,
    maximum: Math.max(1, ...pair.flatMap(c => c.counts.map(n => n ?? 0))),
  };
}
