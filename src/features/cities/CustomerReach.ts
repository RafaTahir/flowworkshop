import { createElement as el, useState } from 'react';
import { ArrowUpRight, Building2, ChevronDown, RadioTower, Smartphone } from 'lucide-react';
import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { CitySectionExport } from './CitySectionExport.ts';
import { reachSection } from './cityReportSections.ts';
import { customerReach, reachAmount, reachCredit, reachPercent, reachSources } from './marketSignals/customerReach.ts';

type Reach = ReturnType<typeof customerReach>;
const icon = { size: 17, strokeWidth: 1.65, 'aria-hidden': true } as const;
const amount = reachAmount.format;

function reference(index: number) {
  const { title, url } = reachSources[index];
  return el('a', { key: url, href: url }, title, el(ArrowUpRight, icon));
}

function Footprint({ data, interactive }: { data: Reach; interactive: boolean }) {
  const { history, centre, nearby } = data;
  const start = history[0], end = history[history.length - 1];
  const [index, select] = useState(history.length - 1);
  const selected = history[index];
  const change = selected.total / start.total - 1;
  const share = selected.nonResidential / selected.total;
  // Leave real time intervals between observations. Only the final segment is projected.
  const values = history.map(point => point.total);
  const min = Math.min(...values), max = Math.max(...values);
  const pad = Math.max((max - min) * .2, max * .01);
  const floor = Math.max(0, min - pad);
  const span = max + pad - floor;
  const points = history.map(({ year, total }) => ({
    year, value: amount(total), x: 100 * (year - start.year) / (end.year - start.year),
    y: 100 * (max + pad - total) / span,
  }));
  function path(first: number, last?: number) {
    return points.slice(first, last).map(({ x, y }) => x.toFixed(2) + ',' + y.toFixed(2)).join(' ');
  }
  return el('div', { className: 'cr-footprint' },
    el('div', { className: 'cr-kicker' }, el(Building2, icon), 'Building footprint'),
    el('h4', null, centre + ' urban centre'),
    el('p', { className: 'cr-caption' }, 'Fixed 2025 boundary', nearby.length ? ' · Includes parts of ' + nearby.join(' and ') : ''),
    el('div', { 'aria-live': 'polite', 'aria-atomic': true },
      el('div', { className: 'cr-total' },
        el('strong', null, amount(selected.total), el('small', null, ' km²')),
        el('span', null, index === 0 ? 'Baseline' : (change > 0 ? '+' : '') + reachPercent(change) + ' since ' + start.year)),
      el('p', { className: 'cr-caption' }, 'Ground covered by buildings · ' + selected.year +
        (selected === end ? ' projection' : ' estimate'))),
    el('div', { className: 'cr-series', role: interactive ? 'group' : 'img',
      'aria-label': interactive ? 'Choose a year to see building coverage and its main uses' :
        'Building footprint in square kilometres. ' + points.map(p =>
          p.year + (p.year === end.year ? ' projection' : '') + ', ' + p.value).join('. ') },
      el('div', { className: 'cr-plot' },
        el('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', focusable: 'false', 'aria-hidden': true },
          el('polyline', { points: path(0, -1) }),
          el('polyline', { points: path(-2), strokeDasharray: '4 5' })),
        points.map(({ year, x, y, value }, i) =>
          el('span', { key: year, 'aria-hidden': true, className: 'cr-point' + (year === end.year ? ' cr-projected' : '') + (i === index ? ' cr-current' : ''),
            style: { left: x + '%', top: y + '%' } },
          i === 0 || year === end.year ? el('b', null, value) : null)),
        points.map(({ year, x }, i) => {
          const tick = { key: 'year' + year, className: 'cr-year', style: { left: x + '%' } };
          return interactive ? el('button', { ...tick, type: 'button', 'aria-pressed': i === index,
            'aria-label': year + (year === end.year ? ' projection' : ' estimate'), onClick: () => select(i) },
            el('span', null, year)) : el('span', tick, year);
        }),
      )),
    el('div', { className: 'cr-split', 'aria-hidden': true },
      el('span', { style: { width: reachPercent(1 - share) } })),
    el('div', { className: 'cr-legend' },
      el('span', null, 'Residential & mixed ', el('strong', null, reachPercent(1 - share))),
      el('span', null, 'Mainly non-residential ', el('strong', null, reachPercent(share)))),
    reference(0),
  );
}

function DigitalAccess({ data }: { data: Reach }) {
  return el('div', { className: 'cr-digital' },
    el('div', { className: 'cr-kicker' }, el(Smartphone, icon), 'Digital access'),
    el('h4', null, data.country),
    el('p', { className: 'cr-caption', id: 'cr-scope' },
      '2024 survey · Ages 15+ · Urban respondents across the country and the full national sample.'),
    el('table', { 'aria-label': 'Digital access in ' + data.country, 'aria-describedby': 'cr-scope' },
      el('thead', null, el('tr', null,
        el('th', { scope: 'col' }, 'Indicator'),
        el('th', { scope: 'col' }, 'Urban'),
        el('th', { scope: 'col' }, 'Nationwide'))),
      el('tbody', null, data.digital.map(({ code, label, urban, national }) =>
        el('tr', { key: code },
          el('th', { scope: 'row' }, label,
            el('span', { className: 'cr-scale', 'aria-hidden': true },
              urban !== null && el('i', { style: { width: reachPercent(urban) } }),
              el('b', { style: { left: reachPercent(national) } }))),
          el('td', null, urban === null ? el('span', { 'aria-label': 'Unavailable' }, '—') : reachPercent(urban)),
          el('td', null, reachPercent(national)))))),
    el('p', { className: 'cr-caption' }, 'Bars run from 0 to 100%. Each diamond marks the national estimate.',
      data.digital.some(row => row.urban === null) && ' A dash means no urban estimate was published.',
      data.digital.length === 3 && ' This survey has no shopping or merchant payment estimate for this country.'),
    reference(1));
}

function ReachNotes({ data }: { data: Reach }) {
  return el('details', { className: 'cr-notes' },
    el('summary', null, 'View figures and definitions', el(ChevronDown, icon)),
    el('div', { className: 'cr-method' },
      el('div', null,
        el('h4', null, 'Ground coverage'),
        el('p', null, 'JRC centre ' + data.centreId + ' covers ' + data.areaKm2.toLocaleString('en-US') +
          ' km². Its boundaries may differ from the city atlas and local government limits.'),
        el('dl', { className: 'cr-history' },
          data.history.map(row => el('div', { key: row.year },
            el('dt', null, row.year, row.year === 2025 && ' (projected)'),
            el('dd', null, amount(row.total) + ' km² total · ' + amount(row.nonResidential) + ' km² mainly non-residential')))),
        el('p', null, 'The model classifies footprints by dominant use. Upper floors are excluded. Shops, offices and industrial sites can all count as non-residential. Footprint alone cannot establish foot traffic.'),
        reference(3)),
      el('div', null,
        el('h4', null, 'Who the survey covers'),
        el('p', null, 'The national sample includes urban respondents. These estimates cannot tell you how many customers in ' + data.cityName + ' will buy. Visitors may have different habits.'),
        el('dl', { className: 'cr-definitions' }, data.digital.map(row =>
          el('div', { key: row.code }, el('dt', null, row.label), ' ', el('dd', null, row.definition)))),
        reference(2))),
    el('p', { className: 'cr-credit' }, reachCredit, ' ', el('a', { href: 'https://creativecommons.org/licenses/by/4.0/' }, 'License')));
}

export function CustomerReach({ city, interactive }: { city: ReleasedCityId; interactive: boolean }) {
  const data = customerReach(city);
  return el('article', { className: 'customer-reach', 'aria-labelledby': reachSection.id },
    el('header', null, el('h3', { id: reachSection.id, tabIndex: -1 }, reachSection.label),
      el(CitySectionExport, { section: 'reach', label: 'Export customer reach' })),
    el('div', { className: 'cr-pair' }, el(Footprint, { key: city, data, interactive }), el(DigitalAccess, { data })),
    el('div', { className: 'cr-test' },
      el('div', null, el('h4', { className: 'cr-kicker' }, el(RadioTower, icon), 'Channel test in ' + data.cityName), el('p', null, data.test)),
      el('div', null, el('h4', { className: 'cr-kicker' }, 'What to measure'), el('p', null, data.measure))),
    el(ReachNotes, { data }));
}
