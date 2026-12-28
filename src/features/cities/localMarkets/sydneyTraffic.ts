import data from './sydneyStreets.json' with { type: 'json' };

export type Street = typeof data.sites[number];
export const { sites, areas, rounds } = data;
export const streets = new Map(sites.map(site => [site.id, site]));
export { series, streetLabel, markerPositions } from './streetLocations.ts';
export const day = -1;
export const windows = ['06–09', '09–12', '12–15', '15–18', '18–21', '21–24'];

export const timeLabel = (slot: number) => slot === day ? '06:00–24:00' : windows[slot].replace('–', ':00–') + ':00';
export const hourLabel = (index: number) => String(index + 6).padStart(2, '0') + ':00';
export const total = (numbers: number[]) => numbers.reduce((sum, n) => sum + n, 0);
export const passes = (values: number[], slot: number) =>
  slot === day ? total(values) : total(values.slice(slot * 3, slot * 3 + 3));

export function summary(site: Street, round: number, slot: number) {
  const values = site.counts[round];
  const first = slot === day ? 0 : slot * 3;
  const selected = slot === day ? values : values.slice(first, first + 3);
  const highest = Math.max(...selected);
  const peaks = selected.flatMap((v, i) => v === highest && v > 0 ? [hourLabel(i + first)] : []);
  return {
    site, values, amount: total(selected), peaks,
    bars: windows.map((_, index) => passes(values, index)),
  };
}

export const groups = [
  ...areas.map(({ code, name }) => ({ code, name })),
  { code: 'other', name: 'Other mapped sites' },
  { code: 'unmapped', name: 'Street description only' },
].map(group => ({
  ...group, sites: sites.filter(site => (site.area ?? (site.point ? 'other' : 'unmapped')) === group.code),
}));
