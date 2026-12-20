import type { ReleasedCityId } from '../../../data/cityReleases.ts';
import asia from './asia.json' with { type: 'json' };
import east from './east.json' with { type: 'json' };
import us from './us.json' with { type: 'json' };
import west from './west.json' with { type: 'json' };
import nearby from './nearby.json' with { type: 'json' };
import positions from './positions.json' with { type: 'json' };
import { localTests } from './localTests.ts';

export const topics = [
  ['demand', 'Demand'], ['spending', 'Spending'], ['competition', 'Competition'],
] as const;

export type LocalTopic = typeof topics[number][0];

export type LocalSeries = {
  topic?: LocalTopic;
  qualifiers?: (string | null)[];
  label: string;
  unit: string;
  period: string;
  values: (number | null)[];
  note: string;
  sources: [publisher: string, url: string][];
};

export type LocalMarket = Record<LocalTopic, LocalSeries> & {
  supplemental?: LocalSeries[];
  places: [label: string, lat: number, lng: number, scope: string][];
};

export type MapPosition = {
  pins: [x: number, y: number, badgeX: number, badgeY: number][];
  km: number;
  units: number;
};

// JSON arrays become tuples after validation in localMarkets.test.mjs.
export const markets = { ...us, ...west, ...east, ...asia } as Record<ReleasedCityId, LocalMarket>;
export const mapPositions = positions as Record<ReleasedCityId, MapPosition>;
const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
export const localNumber = (value: number | null) => value === null ? '—' : format.format(value);

export const businessTypes = ['Food & drink', 'Shops', 'Lodging', 'Financial services'] as const;
export const nearbyNote = 'Mapped listings within 350 m of each pin, measured in a straight line. Counts can include duplicates and miss unlisted businesses. A zero means no matching listing. Nearby circles may overlap.';
export const nearbySource = ['Overture Maps · Places, November 2026', 'https://docs.overturemaps.org/guides/places/'] as const;
export const nearbyPeriod = 'Nov 2026';

export function nearbySeries(city: ReleasedCityId): LocalSeries[] {
  return businessTypes.map((label, i) => ({
    label, unit: 'listings', period: nearbyPeriod, note: nearbyNote,
    values: nearby[city].map(row => row[i + 2]),
    sources: [[...nearbySource]],
  }));
}

export function observations(data: LocalMarket): LocalSeries[] {
  return [...topics.map(([key]) => data[key]), ...(data.supplemental ?? [])];
}

export function localSources(city: ReleasedCityId) {
  const sources = new Map<string, string>();
  for (const series of observations(markets[city])) {
    for (const [title, url] of series.sources) sources.set(url, title);
  }
  sources.set(nearbySource[1], nearbySource[0]);
  return Array.from(sources, ([url, title]) => ({ title, url }));
}

export function localText(city: ReleasedCityId) {
  const data = markets[city];
  const sectors = nearbySeries(city);
  return ['NEIGHBOURHOODS', localTests[city][0], ...observations(data).flatMap((series, j) => [
    (topics[j]?.[1] ?? 'Local context') + ' · ' + series.label + ' · ' + series.unit + ' · ' + series.period,
    ...data.places.map((place, i) => [
      place[3], series.values[i] === null ? 'Unavailable' : localNumber(series.values[i]), series.qualifiers?.[i],
    ].filter(Boolean).join(' | ')),
    series.note, ...series.sources.map(([title, url]) => title + ' — ' + url), '',
  ]), 'Nearby businesses · ' + nearbyPeriod, nearbyNote,
  ['Location', ...businessTypes].join(' | '),
  ...data.places.map(([name], i) => [name, ...sectors.map(s => localNumber(s.values[i]))].join(' | ')),
  nearbySource.join(' — '), '', 'Where to test', localTests[city][1], ''];
}

// Include zero for both counts and changes, preserving the same axis across rows.
export function localBars(series: LocalSeries) {
  const values = series.values.filter((v): v is number => v !== null);
  const min = Math.min(0, ...values), max = Math.max(0, ...values);
  const span = max - min || 1;
  const zero = -100 * min / span;
  return {
    zero,
    bars: series.values.map(v => v === null ? null : {
      left: 100 * (Math.min(v, 0) - min) / span,
      width: 100 * Math.abs(v) / span,
    }),
  };
}
