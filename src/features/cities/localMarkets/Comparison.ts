import { createElement as el, useRef, useState } from 'react';
import { ArrowLeftRight, ChevronDown } from 'lucide-react';
import type { ReleasedCityId } from '../../../data/cityReleases.ts';
import { PairActions } from './PairActions.ts';
import {
  localBars, localNumber, markets, nearbyNote, nearbyPeriod, nearbySeries, nearbySource,
  observations, topics, type LocalSeries,
} from './data.ts';

const icon = { size: 16, 'aria-hidden': true, strokeWidth: 1.8 } as const;

function ComparisonRow({ series, pair, topic, city }: {
  city: ReleasedCityId; series: LocalSeries; pair: number[]; topic?: string;
}) {
  const { bars, zero } = localBars(series);
  return el('div', { className: 'nm-measure' },
    el('dt', null, topic && el('span', null, topic), series.label,
      topic && el('small', null, series.unit, ' · ', series.period)),
    ...pair.map((index, column) => {
      const bar = bars[index];
      return el('dd', { key: column },
        el('span', { className: 'nm-sr' }, markets[city].places[index][0] + ' '),
        el('strong', null, bar ? localNumber(series.values[index]) : 'Unavailable'),
        el('span', { className: 'nm-track', 'aria-hidden': true },
          bar && el('i', { style: { left: bar.left + '%', width: bar.width + '%' } }),
          bar && el('b', { style: { left: zero + '%' } })),
        series.qualifiers?.[index] && el('small', null, series.qualifiers[index]));
    }));
}

export function Comparison({ city, first, second, change }: {
  city: ReleasedCityId; first: number; second: number; change: (first: number, second: number) => void;
}) {
  const data = markets[city];
  const pair = [first, second];
  const [editing, edit] = useState<number | null>(null);
  const controls = useRef<(HTMLButtonElement | null)[]>([]);
  function closePicker() {
    if (editing !== null) controls.current[editing]?.focus({ preventScroll: true });
    edit(null);
  }
  return el('div', { className: 'nm-comparison',
    onKeyDown: (event: React.KeyboardEvent) => { if (event.key === 'Escape') closePicker(); } },
    el('div', { className: 'nm-controls' },
      el('div', { className: 'nm-choice' },
        pair.map((index, side) => el('button', { key: side, type: 'button', 'aria-expanded': side === editing,
          ref: (node: HTMLButtonElement | null): void => { controls.current[side] = node; },
          onClick: () => {
            controls.current[side]?.focus({ preventScroll: true });
            edit(editing === side ? null : side);
          } },
          el('span', null, side ? 'Compare with' : 'Compare', el(ChevronDown, icon)), data.places[index][0])),
        el('button', { type: 'button', 'aria-label': 'Swap locations', onClick: () => {
          edit(null);
          change(second, first);
        } }, el(ArrowLeftRight, icon))),
      editing !== null && el('div', { className: 'nm-options', role: 'group', 'aria-label': 'Choose a location' },
        data.places.map(([name], i) => el('button', { key: name, type: 'button',
          'aria-pressed': pair[editing] === i, disabled: pair[1 - editing] === i,
          onClick: () => {
            if (editing === 0) change(i, second);
            else change(first, i);
            closePicker();
          } }, name)))),
    el('div', { className: 'nm-scopes', 'aria-live': 'polite', 'aria-atomic': true },
      pair.map(i => el('span', { key: i }, data.places[i][3]))),
    el(PairActions, { key: first + '-' + second, pair: { city, first, second } }),
    el('dl', { className: 'nm-measures' },
      observations(data).map((series, i) => el(ComparisonRow, {
        key: series.label, city, series, pair, topic: topics[i]?.[1] ?? 'Local context',
      }))),
    el('div', { className: 'nm-business' },
      el('h4', null, 'Businesses within 350 m'),
      el('p', null, 'Mapped listings · ', nearbyPeriod)),
    el('dl', { className: 'nm-measures nm-counts' }, nearbySeries(city).map(series =>
      el(ComparisonRow, { key: series.label, city, series, pair }))),
    el('p', { className: 'nm-method' }, nearbyNote, ' ', el('a', { href: nearbySource[1] }, 'Overture Maps')),
    el('p', { className: 'nm-method' }, 'Bars use the same scale across all locations for each measure. Check dates and coverage in the sources below.'));
}
