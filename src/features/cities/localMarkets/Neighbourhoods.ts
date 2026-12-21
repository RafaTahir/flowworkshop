import { createElement as el, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Columns2, Map as MapIcon, ChevronDown, MapPin, Navigation2 } from 'lucide-react';
import type { ReleasedCityId } from '../../../data/cityReleases.ts';
import { mapSection } from '../cityReportSections.ts';
import { Comparison } from './Comparison.ts';
import { FieldLauncher } from './FieldLauncher.ts';
import { UpdatesLauncher } from './UpdatesLauncher.ts';
import { pairFromSearch, pairPath } from './pairSelection.ts';
import { localTests } from './localTests.ts';
import {
  localBars, localNumber, mapPositions, markets, nearbyNote, nearbyPeriod, nearbySeries, nearbySource, observations, topics,
  type LocalMarket, type LocalSeries, type LocalTopic,
} from './data.ts';

const icon = { size: 15, 'aria-hidden': true, strokeWidth: 1.7 } as const;
type Select = (place: number) => void;

function PlaceMap({ city, series, selected, select }: { city: ReleasedCityId; series: LocalSeries; selected: number; select?: Select }) {
  const { pins, units, km } = mapPositions[city];
  const { places } = markets[city];
  const [failed, setFailed] = useState(false);
  return el('figure', { className: 'nm-map' },
    el('div', { className: 'nm-basemap' },
      !failed && el('img', { src: '/market-maps/' + city + '.webp', alt: '', width: 960, height: 720,
        decoding: 'async', loading: 'lazy', draggable: false, onError: () => setFailed(true) }),
      el('svg', { viewBox: '0 0 300 225', 'aria-hidden': true, focusable: false },
        pins.map(([x, y, x2, y2], i) => x === x2 && y === y2 ? null :
          el('g', { key: i }, el('line', { x1: x, y1: y, x2, y2 }), el('circle', { cx: x, cy: y, r: 2.4 })))),
      pins.map(([, , x, y], i) => {
        const pos = { key: i, className: 'nm-pin', style: { left: x / 3 + '%', top: y / 2.25 + '%' } };
        const number = el('span', null, i + 1);
        return select ? el('button', { ...pos, type: 'button', 'aria-pressed': selected === i,
          'aria-label': (i + 1) + '. ' + places[i][3], title: places[i][3], onClick: () => select(i) }, number) :
          el('span', { ...pos, 'aria-hidden': true }, number);
      }),
      el('span', { className: 'nm-north', 'aria-hidden': true }, el(Navigation2, icon), 'N'),
      el('span', { className: 'nm-scale', style: { width: units / 3 + '%' } }, km + ' km'),
      failed && el('span', { className: 'nm-unavailable' }, 'Map offline · locations only')),
    el('figcaption', null,
      select && el('div', { className: 'nm-current', 'aria-hidden': true },
        el('strong', null, places[selected][0]), el('span', null, series.values[selected] === null ? 'Unavailable' : localNumber(series.values[selected]) + ' ' + series.unit)),
      el('a', { href: 'https://docs.overturemaps.org/attribution/' }, 'Overture Maps'), ' · ',
      el('a', { href: 'https://www.openstreetmap.org/copyright' }, '© OpenStreetMap contributors')));
}

function Ranking({ data, series, choices, selected, select, choose }: {
  data: LocalMarket; series: LocalSeries; choices: LocalSeries[]; selected: number; select?: Select; choose: Select;
}) {
  const { bars, zero } = localBars(series);
  return el('div', { className: 'nm-ranking' },
    select && choices.length > 1 && el('div', { className: 'nm-series', role: 'group', 'aria-label': 'Chart measure' },
      choices.map((item, index) => el('button', { type: 'button', key: item.label,
        'aria-pressed': item === series, onClick: () => choose(index) }, item.label))),
    el('div', { 'aria-live': 'polite', 'aria-atomic': true },
      el('h4', null, series.label, series.unit === 'listings' && ' within 350 m'),
      el('p', { className: 'nm-unit' }, series.unit + ' · ' + series.period)),
    el('ol', { 'aria-label': series.label + ' · ' + series.unit }, data.places.map(([label], i) => {
      const bar = bars[i];
      const value = series.values[i];
      const row = [
        el('span', { className: 'nm-id', key: 'id', 'aria-hidden': true }, i + 1),
        el('span', { className: 'nm-name', key: 'label' }, label,
          series.qualifiers?.[i] && el('small', null, series.qualifiers[i])),
        el('strong', { key: 'value', 'aria-label': value === null ? 'Unavailable' : undefined }, localNumber(value)),
        el('span', { className: 'nm-track', key: 'bar', 'aria-hidden': true },
          bar && el('i', { style: { left: bar.left + '%', width: bar.width + '%' } }),
          el('b', { style: { left: zero + '%' } })),
      ];
      return el('li', { key: label }, select ?
        el('button', { className: 'nm-row', type: 'button', 'aria-pressed': selected === i, onClick: () => select(i) }, row) :
        el('div', { className: 'nm-row' }, row));
    })),
    series.values.includes(null) && el('p', { className: 'nm-unit' }, '—  No published figure for this location.'),
    el('p', { className: 'nm-note' }, series.note));
}

function PlaceDetails({ city, selected }: { city: ReleasedCityId; selected: number }) {
  const data = markets[city];
  const [, lat, lon, scope] = data.places[selected];
  return el('div', { className: 'nm-detail', 'aria-live': 'polite', 'aria-atomic': true },
    el('div', { className: 'nm-place' }, el('span', null, el(MapPin, icon), 'Location ' + (selected + 1)),
      el('a', { href: 'https://www.openstreetmap.org/#map=16/' + lat + '/' + lon }, scope, ' ', el(ArrowUpRight, icon))),
    el('dl', null, observations(data).map(({ label, unit, period, values, qualifiers }) => {
      return el('div', { key: label },
        el('dt', null, label),
        el('dd', null, el('strong', null, values[selected] === null ? 'Unavailable' : localNumber(values[selected])),
          ' ', values[selected] === null ? null : unit, el('small', null, period),
          qualifiers?.[selected] && el('small', null, qualifiers[selected])));
    })),
    el('div', { className: 'nm-local' }, el('h4', null, 'Businesses within 350 m'),
      el('span', null, 'Mapped listings · ', nearbyPeriod)),
    el('ul', { className: 'nm-nearby' }, nearbySeries(city).map(series => el('li', { key: series.label },
      el('strong', null, localNumber(series.values[selected])), series.label))));
}

function Evidence({ city }: { city: ReleasedCityId }) {
  const data = markets[city];
  return el('details', { className: 'nm-evidence' },
    el('summary', null, 'All figures and sources', el(ChevronDown, icon)),
    el('div', { className: 'nm-data' }, [...observations(data), ...nearbySeries(city)].map((series, j) => {
      const { label, values, unit, note, period, sources, qualifiers } = series;
      const mapped = j >= 3 + (data.supplemental?.length ?? 0);
      const group = topics[j]?.[1] ?? (mapped ? 'Within 350 m' : 'Local context');
      return el('div', { key: label }, el('h4', null, group + ' · ' + label),
        el('p', null, unit, ' · ', period),
        el('dl', null, data.places.map(([, , , scope], i) => el('div', { key: i },
          el('dt', null, (i + 1) + '. ' + (mapped ? data.places[i][0] : scope),
            qualifiers?.[i] && el('small', null, qualifiers[i])),
          el('dd', null, values[i] === null ? 'Unavailable' : localNumber(values[i]))))),
        el('p', null, note),
        sources.map(([title, url]) => el('a', { key: url, href: url }, title + ' ', el(ArrowUpRight, icon))));
    })));
}

export function Neighbourhoods({ city, interactive }: { city: ReleasedCityId; interactive: boolean }) {
  const data = markets[city];
  const [scope, test] = localTests[city];
  const [topic, switchTopic] = useState<LocalTopic>('demand');
  const [initial] = useState(() => interactive ? pairFromSearch(city, window.location.search) : null);
  const [selected, select] = useState(initial?.first ?? 0);
  const [measure, choose] = useState(0);
  const choices = [data[topic], ...(data.supplemental ?? []).filter(s => s.topic === topic)];
  if (topic === 'competition') choices.push(...nearbySeries(city));
  const series = choices[measure] ?? choices[0];
  const [second, setSecond] = useState(initial?.second ?? 1);
  const [comparing, compare] = useState(!!initial);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    function restore() {
      const pair = pairFromSearch(city, window.location.search);
      if (pair) {
        select(pair.first);
        setSecond(pair.second);
      }
      compare(!!pair);
    }
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [city]);

  function showPair(first: number, other: number) {
    select(first);
    setSecond(other);
    compare(true);
    // Replace in place so a series of swaps never traps the Back button.
    window.history.replaceState(window.history.state, '', pairPath({ city, first, second: other }));
  }
  function toggleView() {
    if (comparing) {
      compare(false);
      window.history.replaceState(window.history.state, '', window.location.pathname + '#' + mapSection.id);
    } else {
      showPair(selected, second === selected ? (selected + 1) % data.places.length : second);
    }
  }
  const picker = interactive ? select : undefined;
  const pair = { city, first: selected, second: selected === second ? (selected + 1) % data.places.length : second };
  return el('article', { className: 'nm-panel', 'data-metric': topic, 'aria-labelledby': mapSection.id },
    el('header', null, el('div', null, el('h3', { tabIndex: -1, id: mapSection.id }, 'Neighbourhoods'),
      el('p', { className: 'nm-context' }, scope, ' · Approximate locations')),
      interactive && el('div', { className: 'nm-modes' },
        el('button', { type: 'button', className: 'nm-toggle', ref: toggle,
          'aria-pressed': comparing, onClick: toggleView }, el(comparing ? MapIcon : Columns2, icon), comparing ? 'Back to map' : 'Compare locations'),
        el(FieldLauncher, { choosePair: showPair, pair })),
      interactive && !comparing && el('div', { className: 'nm-topics', role: 'group', 'aria-label': 'Compare locations by' },
        topics.map(([key, label]) => el('button', { key, type: 'button', 'aria-pressed': topic === key, onClick: () => { switchTopic(key); choose(0); } }, label)))),
    interactive && el(UpdatesLauncher, { pair }),
    el('div', { className: 'nm-frame' },
      comparing && el(Comparison, { city, first: selected, second, change: showPair }),
      el('div', { className: 'nm-pair', hidden: comparing },
        el(PlaceMap, { city, series, selected, select: picker }),
        el(Ranking, { data, series, choices, choose, selected, select: picker })),
      interactive && !comparing && el(PlaceDetails, { city, selected }),
      interactive && !comparing && el('div', { className: 'nm-action' },
        el('p', null, nearbyNote, ' ', el('a', { href: nearbySource[1] }, 'Overture Maps')),
        el('button', { type: 'button', className: 'nm-toggle', onClick: () => {
          toggleView();
          toggle.current?.focus({ preventScroll: true });
          toggle.current?.scrollIntoView({ block: 'start' });
        } }, el(Columns2, icon), 'Compare ', data.places[selected][0])),
      el('p', { className: 'nm-test' }, el('strong', null, 'Where to test'), ' ', test)),
    el(Evidence, { city }));
}
