import data from './sfCommerce.json' with { type: 'json' };
import { markets } from './data.ts';
import type { Pair } from './pairSelection.ts';

export const { labels, registrationDate, taxDate } = data;
export const sources = {
  receipts: 'https://data.sf.gov/Economy-and-Community/Sales-Tax-by-Analysis-Neighborhood/w6qv-daq5/about_data',
  locations: 'https://data.sf.gov/Economy-and-Community/Registered-Business-Locations-San-Francisco/g8m3-pdis/about_data',
  boundaries: 'https://data.sf.gov/Geographic-Locations-and-Boundaries/Analysis-Neighborhoods/j2bu-swwd',
  codes: 'https://www.census.gov/naics/2022NAICS/2022_NAICS_Structure.xlsx',
  licence: 'https://opendatacommons.org/licenses/pddl/1-0/',
};
export const sectors = [
  ['722', 'Food & drink'], ['44-45', 'Retail'], ['721', 'Accommodation'],
  ['54', 'Professional, scientific & technical services'], ['62', 'Health & social care'],
  ['71', 'Arts, entertainment & recreation'], ['52', 'Finance & insurance'],
  ['51', 'Information'], ['61', 'Education'], ['53', 'Real estate & renting'],
  ['23', 'Construction'], ['31-33', 'Manufacturing'], ['42', 'Wholesale'],
  ['48-49', 'Transport & warehousing'], ['56', 'Business support & waste services'],
  ['55', 'Company management'], ['81', 'Other services'], ['11', 'Agriculture, forestry, fishing & hunting'],
  ['21', 'Mining, oil & gas'], ['22', 'Utilities'], ['92', 'Public administration'],
  ['72', 'All accommodation & food services'],
] as const;
export type Sector = typeof sectors[number][0];
export const sectorName = (code: Sector) => sectors.find(([key]) => key === code)![1];

export const areas = data.areas.map(({ groups, ...rest }, i) => ({
  ...rest, id: i + 1, codes: groups as Record<string, number | undefined>,
  classified: rest.total - rest.missing - rest.unmatched,
}));
export type Area = typeof areas[number];
const guide = data.guide as Record<string, { reporting: string; pin: string }>;
export const latest = labels.length - 1;
const number = new Intl.NumberFormat('en-US').format;
const usd = new Intl.NumberFormat('en-US', { currency: 'USD', style: 'currency' }).format;
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format;
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' }).format;
export const count = (n: number | null) => n === null ? 'No data' : number(n);
export const money = (cents: number | null) => cents === null ? 'No data' : '$' + compact(cents / 100);
export const exact = (cents: number | null) => cents === null ? 'Unpublished' : usd(cents / 100);
export const quarter = (i: number) => labels[i].slice(4) + ' ' + labels[i].slice(0, 4);

export function yearChange(area: Area, index: number) {
  const previous = area.history[index - 4];
  const amount = area.history[index];
  if (amount === null) return 'No published total';
  if (!previous) return 'No comparison in this period';
  return percent((amount - previous) / previous) + ' vs ' + quarter(index - 4);
}

export function sectorTotal(area: Area, sector: Sector) {
  // A missing group means no matching registry rows, not necessarily no businesses.
  return area.codes[sector] ?? 0;
}

export function coverage(area: Area) {
  return number(area.classified) + ' of ' + number(area.total) + ' locations classified';
}

export function guideAreas(pair: Pair) {
  const choices = [pair.first, pair.second].map(i => markets['san-francisco'].places[i][0]);
  const matched = choices.map(name => guide[name]);
  const shared = matched[0].reporting === matched[1].reporting;
  const defaults = matched.map(({ reporting }, i) =>
    areas.find(s => s.name === (shared && i === 1 ? 'Mission' : reporting))!.id);
  const notes: string[] = [];
  if (shared) notes.push('Both guide pins share Marina. Mission is shown as a separate comparison.');
  else if (choices.includes('Cow Hollow')) notes.push('The city groups Cow Hollow with Marina.');
  if (matched.some(m => m.reporting !== m.pin)) {
    notes.push('The North Beach totals cover the wider area. The guide’s Columbus Avenue parking pin falls on the Chinatown side of the city’s boundary.');
  }
  return { defaults, notes, key: choices.join('|') };
}

export function areaView(ids: number[], index: number, sector: Sector | null) {
  const items = areas.map(area => ({
    ...area,
    description: sector ? coverage(area) : yearChange(area, index),
    value: sector ? sectorTotal(area, sector) : area.history[index],
  }));
  const pair = ids.map(id => items.find(a => a.id === id)!);
  const groups = [['A','C'], ['D','H'], ['I','M'], ['N','P'], ['Q','S'], ['T','Z']].map(([start, end]) => ({
    name: start + ' – ' + end, code: start,
    sites: items.filter(a => a.name[0] >= start && a.name[0] <= end),
  }));
  const maximum = Math.max(1, ...pair.flatMap(s => s.history.map(n => n ?? 0)));
  const sectorMax = Math.max(1, ...pair.map(s => s.value ?? 0));
  return { items, groups, pair, maximum, sectorMax };
}
