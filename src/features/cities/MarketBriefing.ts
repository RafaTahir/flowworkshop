import { createElement as el, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown, FileSpreadsheet, FileText, MapPinned, ShoppingBag, Store, TrendingUp } from 'lucide-react';
import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { marketNumber, marketSignalSections, marketSignals } from './marketSignals/index.ts';
import type { MetricSeries, Rival } from './marketSignals/types.ts';
import { screeningBenchmark } from './marketSignals/newYorkInvesting.ts';
import { monthlyScreeningFiles } from '../entry/investingFiles.ts';
import { groceryBaskets } from './marketSignals/groceryBaskets.ts';
import { budgetAmount, budgetBasis, budgetShare, budgetShareLabel, householdBudgets } from './marketSignals/householdBudgets.ts';
import { householdSection, mapSection } from './cityReportSections.ts';
import { Neighbourhoods } from './localMarkets/Neighbourhoods.ts';
import { CitySectionExport } from './CitySectionExport.ts';
import { CustomerReach } from './CustomerReach.ts';
import { cityPilotMeasures } from './cityPilotMeasures.ts';
import { compareFromGuide } from '../commerce/comparisonLinks.ts';
import type { ComparisonTopic } from '../commerce/comparisonResearch.ts';

const metricLabels = {
  demand: { label: 'Local demand', icon: TrendingUp },
  spending: { label: 'Customer spending', icon: ShoppingBag },
  benchmark: { label: 'Competitive benchmark', icon: Store },
  screening: { label: 'Shariah-compliant investing', icon: Store },
};

export function MarketChart({ series, headingId }: { series: MetricSeries; headingId: string }) {
  const min = Math.min(0, ...series.points.map(p => p.value));
  const max = Math.max(series.scaleMax ?? 0, ...series.points.map(p => p.value));
  const span = max - min || 1;
  const zero = -min * 100 / span;
  const digits = Math.max(4, ...series.points.map(point => marketNumber.format(point.value).length));

  return el('table', { className: 'mb-chart', 'aria-labelledby': headingId, style: { '--mb-number-width': digits + 'ch' } as CSSProperties },
      el('thead', null, el('tr', null, el('th', { scope: 'col' }, 'Observation'), el('th', { scope: 'col' }, series.unit))),
      el('tbody', null, series.points.map(({ label, value }) => {
        const edge = (value - min) * 100 / span;
        return el('tr', { key: label }, el('th', { scope: 'row' }, label),
          el('td', null, el('div', { className: 'mb-measure' },
            el('span', { className: 'mb-track', 'aria-hidden': true },
              el('i', { className: 'mb-ink', style: { left: Math.min(zero, edge) + '%', width: Math.abs(edge - zero) + '%' } }),
              el('i', { className: 'mb-zero', style: { left: zero + '%' } })),
            el('span', { className: 'mb-value' }, marketNumber.format(value)))));
      })));
}

export function MarketReading({ series }: { series: MetricSeries }) {
  const { insight, points } = series;
  if (!insight) return null;
  const amount = (label: string) => marketNumber.format(points.find(p => p.label === label)!.value);
  const top = amount(insight.numerator);
  const base = insight.denominator ? amount(insight.denominator) : '(' + points.map(p => marketNumber.format(p.value)).join(' + ') + ')';
  const expression = {
    change: '(' + top + ' − ' + base + ') ÷ ' + base,
    share: top + ' ÷ ' + base,
    ratio: top + ' ÷ ' + base,
    points: top + '% − ' + base + '%',
    difference: top + ' − ' + base,
  }[insight.kind];
  const measure = {
    share: 'Share of the amounts shown', change: 'Percentage change', ratio: 'Ratio',
    points: 'Difference in percentage points (pp)', difference: 'Difference in counts',
  }[insight.kind];
  return el('details', { className: 'mb-reading', key: series.title },
    el('summary', null, el('strong', null, insight.display), el('span', null, insight.label),
      el(ChevronDown, { size: 16, 'aria-hidden': true })),
    el('p', null, measure + ' based on the published figures, rounded for display.'),
    el('p', { className: 'mb-expression' }, expression + (insight.kind === 'difference' ? ' = ' : ' ≈ ') + insight.display));
}

export function CompareTopic({ city, topic }: { city: ReleasedCityId; topic: ComparisonTopic }) {
  const label = 'Compare ' + (topic === 'opportunity' ? 'pilot ideas' : topic);
  const fullLabel = topic === 'regulations' || topic === 'demographics';
  return el('a', { className: 'mb-compare-topic', href: compareFromGuide(city, topic), 'aria-label': label },
    fullLabel ? label : 'Compare', el(ArrowRight, { size: 15, 'aria-hidden': true }));
}

function MarketMetric({ series, kind, city }: { series: MetricSeries; kind: keyof typeof metricLabels; city: ReleasedCityId }) {
  const id = 'market-' + kind;
  const { label, icon } = metricLabels[kind];
  const basket = kind === 'benchmark' ? groceryBaskets[city] : undefined;
  return el('article', { className: 'mb-metric mb-' + kind, 'aria-labelledby': id },
    el('div', { className: 'mb-kicker' },
      el(icon, { size: 17, strokeWidth: 1.6, 'aria-hidden': true }), label),
    el('h3', { id, tabIndex: -1 }, series.title),
    el('p', { className: 'mb-geography' }, series.scope, el('span', { 'aria-hidden': true }, ' · '), series.period),
    el(MarketChart, { series, headingId: id }),
    el('div', { className: 'mb-commentary' },
      series.insight && el(MarketReading, { series }),
      el('p', { className: 'mb-note' }, series.note),
      kind === 'screening' && el('div', { className: 'mb-screening-files' },
        el('p', { className: 'mb-workbook-tip' },
          'In Excel, compare monthly checkout quotes or open Screening prices to test a different price against annual plans.'),
        monthlyScreeningFiles.map(file => el('a', { key: file.url, href: file.url, download: file.download },
          el(file.url.endsWith('.pdf') ? FileText : FileSpreadsheet, { size: 17, 'aria-hidden': true }), file.title)),
        el('a', { href: '#business-finance-costs' }, 'Monthly vs yearly')),
      kind === 'benchmark' && city === 'sydney' && el('p', { className: 'mb-workbook-tip' },
        'In Excel, compare room quotes with breakfast included or priced separately.')),
    el('div', { className: 'mb-chart-links' },
      basket ? el('div', { className: 'mb-basket' },
        el('h4', null, 'Item prices and sources'),
        el('ul', { 'aria-label': label + ' sources' }, basket.items.map((item, i) =>
          el('li', { key: item.url }, el('a', { href: item.url, 'aria-label': series.sources[i].title },
            el('span', null, item.product, el('small', null, item.unit)),
            el('strong', null, basket.currency + ' ' + marketNumber.format(item.price)),
            el(ArrowUpRight, { size: 14, 'aria-hidden': true }))))),
        el('p', null, 'Use the basket sheet in Excel to compare your own quotes.')) :
      el('ul', { className: 'mb-sources', 'aria-label': label + ' sources' },
        series.sources.map(source => el('li', { key: source.url },
          el('a', { href: source.url }, source.title, ' ', el(ArrowUpRight, { size: 13, 'aria-hidden': true }))))),
      el('div', { className: 'mb-actions' },
        el(CitySectionExport, {
          section: kind === 'demand' || kind === 'spending' ? kind : 'competition',
          label: { demand: 'Export demand', spending: 'Export spending', benchmark: 'Export competition', screening: 'Export screening and competition' }[kind],
        }),
        kind !== 'screening' && el(CompareTopic, { city, topic: kind === 'benchmark' ? 'competitors' : kind }))),
  );
}

function HouseholdSpending({ city }: { city: ReleasedCityId }) {
  const data = householdBudgets[city];
  const { items, currency, sharesOnly, source } = data;
  // These rows are distinct expense categories. Never combine a parent category
  // with one of its children. Sum before rounding, including published shares.
  const shown = budgetShare(data, items.reduce((sum, item) => sum + item.value, 0));
  const tenths = Math.round(shown * 1000);
  const roundedRows = items.reduce((sum, item) => sum + Math.round(budgetShare(data, item.value) * 1000), 0);
  return el('article', { className: 'mb-budget', 'aria-labelledby': householdSection.id },
    el('header', null,
      el('h3', { id: householdSection.id, tabIndex: -1 }, householdSection.label),
      el('p', { className: 'mb-budget-area' }, data.scope, ' · ', data.period),
      el('p', { className: 'mb-budget-total' },
        el('span', null, currency), ' ', budgetAmount(data)),
      el('p', { className: 'mb-budget-basis' }, 'Average ', budgetBasis(data)),
      shown > 0 && shown <= 1.000001 && el('div', { className: 'mb-budget-mix' },
        el('span', { className: 'mb-budget-strip', 'aria-hidden': true },
          el('span', { style: { width: tenths / 10 + '%' } })),
        el('p', null,
          el('span', null, el('strong', null, (tenths / 10).toFixed(1) + '%'), ' Listed categories'),
          tenths < 1000 && el('span', null, el('strong', null, ((1000 - tenths) / 10).toFixed(1) + '%'), ' Other spending')),
        roundedRows !== tenths && el('small', null, 'Individual shares are rounded.'))),
    el('div', { className: 'mb-budget-body' },
      el('table', { 'aria-label': 'Household spending by category', 'aria-describedby': 'mb-budget-note' },
        el('thead', null, el('tr', null,
          el('th', { scope: 'col' }, 'Selected categories'),
          !sharesOnly && el('th', { scope: 'col' }, currency),
          el('th', { scope: 'col' }, 'Share of total'))),
        el('tbody', null, items.map(({ label, value }) =>
          el('tr', { key: label },
            el('th', { scope: 'row' }, label,
              el('span', { className: 'mb-budget-track', 'aria-hidden': true },
                el('span', { style: { width: budgetShare(data, value) * 100 + '%' } }))),
            !sharesOnly && el('td', null, budgetAmount(data, value)),
            el('td', null, budgetShareLabel(data, value)))))),
      el('p', { id: 'mb-budget-note' }, data.note),
      el('div', { className: 'mb-budget-links' },
        el('a', { href: source.url }, source.title, el(ArrowUpRight, { size: 15, 'aria-hidden': true })),
        el(CitySectionExport, { section: 'spending', label: 'Export spending & budgets' }))));
}

function Competitors({ rivals, benchmark, city }: { rivals: readonly Rival[]; benchmark?: MetricSeries; city: ReleasedCityId }) {
  return el('article', { className: 'mb-rivals', 'aria-labelledby': 'market-competition' },
    el('h3', { id: 'market-competition', tabIndex: -1 }, 'Competition'),
    benchmark && el(MarketMetric, { series: benchmark, kind: 'benchmark', city }),
    el('h4', { className: 'mb-offer-heading' }, 'Offers and sales channels'),
    el('table', { className: 'mb-comparison', role: 'table', 'aria-labelledby': 'market-competition' },
      el('thead', { role: 'rowgroup' }, el('tr', { role: 'row' },
        el('th', { scope: 'col', role: 'columnheader' }, 'Business'), el('th', { scope: 'col', role: 'columnheader' }, 'Offer'), el('th', { scope: 'col', role: 'columnheader' }, 'Sales channel'))),
      el('tbody', { role: 'rowgroup' }, rivals.map(rival => el('tr', { key: rival.name, role: 'row' },
        el('th', { scope: 'row', role: 'rowheader' },
          el('a', { href: rival.source.url, title: rival.source.title }, rival.name, ' ', el(ArrowUpRight, { size: 13, 'aria-hidden': true })),
          el('small', null, rival.scope)),
        el('td', { role: 'cell' }, rival.offer), el('td', { role: 'cell' }, rival.channel))))));
}

export function MarketBriefing({ city, children, interactive = false }: { city: ReleasedCityId; children: ReactNode; interactive?: boolean }) {
  const data = marketSignals[city];
  return el('section', { className: 'market-briefing', 'aria-labelledby': 'city-local-market' },
    el('header', { className: 'mb-heading' },
      el('div', null, el('h2', { id: 'city-local-market', tabIndex: -1 }, 'The local market'),
        el('p', { className: 'mb-focus' }, 'Featured market · ', data.focus)),
      el('a', { className: 'mb-map', href: '#' + mapSection.id }, el(MapPinned, { size: 17, 'aria-hidden': true }), mapSection.label),
      el('nav', { 'aria-label': 'Jump within local market research' }, marketSignalSections.filter(item => item.id !== mapSection.id).map(item =>
        el('a', { key: item.id, href: '#' + item.id }, item.label)),
        city === 'new-york' && el('a', { href: '#market-screening' }, 'Screening prices'),
        city === 'new-york' && el('a', { className: 'mb-investing', href: '/nyc/investing#fi-demand' },
          'Halal investing research', el(ArrowRight, { size: 14, 'aria-hidden': true })),
        el('a', { className: 'mb-compare', href: compareFromGuide(city, 'demand') }, 'Compare cities', el(ArrowRight, { size: 14, 'aria-hidden': true })))),
    el('div', { className: 'mb-metrics' },
      el(MarketMetric, { series: data.demand, kind: 'demand', city }), el(MarketMetric, { series: data.spending, kind: 'spending', city })),
    el(Neighbourhoods, { key: city, city, interactive }),
    el(CustomerReach, { city, interactive }),
    el(HouseholdSpending, { city }),
    el('div', { className: 'mb-decision' },
      el(Competitors, { rivals: data.rivals, benchmark: data.competition, city }),
      el('aside', { className: 'mb-opportunity', 'aria-labelledby': 'market-opportunity' },
        el('h3', { id: 'market-opportunity', tabIndex: -1 }, 'Opportunity to test'),
        el('p', { className: 'mb-hypothesis' }, data.opportunity.hypothesis),
        el('h4', null, 'Compare two options'),
        el('dl', { className: 'mb-pilot-options' }, cityPilotMeasures[city].setup.map((name, index) =>
          el('div', { key: name }, el('dt', null, index ? 'Test B' : 'Test A'), el('dd', null, name)))),
        el('p', null, data.opportunity.test),
        el('div', { className: 'mb-actions' },
          el(CitySectionExport, { section: 'opportunity', label: 'Export opportunity' }),
          el(CompareTopic, { city, topic: 'opportunity' })),
        el('a', { href: '#city-launch-checklist' }, 'See the 90-day plan', el(ArrowRight, { size: 16, 'aria-hidden': true })))),
    city === 'new-york' && el('details', { className: 'mb-specialty' },
      el('summary', null, 'Shariah-compliant investing in New York'),
      el(MarketMetric, { series: screeningBenchmark, kind: 'screening', city }),
      el('a', { href: '/nyc/investing' }, 'Explore the New York investing research', el(ArrowRight, { size: 16, 'aria-hidden': true }))),
    el('h3', { className: 'mb-evidence-heading' }, 'Supporting market research'),
    children,
    el(CitySectionExport, { section: 'evidence', label: 'Export local evidence' }),
  );
}
