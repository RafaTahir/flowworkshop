import data from './nycStreets.json' with { type: 'json' };
import { streetLabel } from './streetLocations.ts';

export type Block = typeof data.sites[number];
export const { sites, areas, links, version } = data;
export const mapped = sites.filter(site => site.xy);
export const blocks = new Map(sites.map(site => [site.id, site]));
export const groups = data.groups.map(name => ({
  name, code: name.toLowerCase().replace(/ /g, '-'), sites: sites.filter(site => site.area === name),
}));
export const months = ['May 2026', 'Sep 2026'];
export const periods = [
  { day: 'Weekday', time: '07–09', hours: 2 },
  { day: 'Weekday', time: '16–19', hours: 3 },
  { day: 'Saturday', time: '12–14', hours: 2 },
];

export function periodLabel(index: number) {
  const { day, time } = periods[index];
  return day + ' ' + time.replace('–', ':00–') + ':00';
}

export function reading(site: Block, month: number, slot: number) {
  const count = site.counts[month * periods.length + slot];
  return { count, rate: count == null ? null : count / periods[slot].hours };
}

export function surveyPair(ids: number[], month: number, slot: number) {
  const pair = ids.map(id => blocks.get(id)!);
  const bars = periods.map((_, i) => pair.map(site => reading(site, month, i).rate));
  const maximum = Math.max(1, ...bars.flat().map(n => n ?? 0));
  const totals = pair.map(site => reading(site, month, slot).count);
  return {
    pair, bars, maximum, totals, names: pair.map(streetLabel),
    selection: periodLabel(slot) + ' · ' + months[month],
  };
}
