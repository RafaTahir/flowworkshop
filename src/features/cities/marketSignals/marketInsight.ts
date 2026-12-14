import type { ReleasedCityId } from '../../../data/cityReleases.ts';
import type { MetricSeries, MarketInsight } from './types.ts';

// Only time series use a percentage change. Name category comparisons explicitly so
// rearranging a source table cannot turn a comparison into a time trend.
type Reading = Pick<MarketInsight, 'kind' | 'numerator' | 'denominator' | 'label'>;

function change(numerator: string, denominator: string, label = numerator + ' vs ' + denominator): Reading {
  return { kind: 'change', numerator, denominator, label };
}

const demand: Record<ReleasedCityId, Reading> = {
  'new-york': { kind: 'share', numerator: 'Leisure', label: 'Leisure share of estimated visitors' },
  'san-francisco': change('2025', '2024'),
  toronto: { kind: 'share', numerator: 'Day trips', label: 'Day trips as a share of visits' },
  'mexico-city': { kind: 'share', numerator: 'International', label: 'International share of hotel guests' },
  'sao-paulo': change('2025', '2024'),
  london: { kind: 'share', numerator: 'Q3 2025', label: 'July to September share of 2025 visits' },
  paris: { kind: 'points', numerator: 'France', denominator: 'United States', label: 'France vs United States · Visitor shares' },
  berlin: { kind: 'share', numerator: 'Guests from abroad', label: 'Share of nights by international guests' },
  singapore: change('2025', '2024'),
  'kuala-lumpur': change('2025', '2024'),
  bangkok: change('2025', '2024'),
  manila: { kind: 'share', numerator: 'Jan–Mar', label: 'January to March share of 2025 entries' },
  jakarta: { kind: 'points', numerator: 'Q3 2026', denominator: 'Q3 2025', label: 'Q3 2026 vs Q3 2025 · Occupancy' },
  'ho-chi-minh-city': { kind: 'share', numerator: 'International', label: 'Estimated international share of visits' },
  sydney: change('2026', '2025', 'Year to June 2026 vs prior year'),
  auckland: { kind: 'ratio', numerator: '45 Queen Street', denominator: '210 Queen Street', label: 'Crossings at 45 vs 210 Queen Street' },
  lagos: { kind: 'points', numerator: 'As needed', denominator: 'Once a week', label: 'As needed vs once a week' },
  nairobi: { kind: 'difference', numerator: 'Supermarkets and hypermarkets', denominator: 'Online delivery', label: 'Supermarket vs delivery mentions in nine interviews' },
  'cape-town': { kind: 'points', numerator: 'Mar 2026', denominator: 'Mar 2025', label: 'March 2026 vs March 2025 · Occupancy' },
  mumbai: change('FY 2023–24', 'FY 2022–23'),
  dubai: change('2025', '2024'),
  shanghai: change('2025', '2024'),
  seoul: change('Jan–Sep 2026', 'Jan–Sep 2025'),
  tokyo: change('Q1 2026', 'Q1 2025'),
};

const spending: Record<ReleasedCityId, Reading> = {
  'new-york': { kind: 'ratio', numerator: 'Food and beverage', denominator: 'Lodging', label: 'Food and beverage vs lodging' },
  'san-francisco': change('2025', '2019', '2025 vs 2019, before inflation'),
  toronto: change('2025', '2024'),
  'mexico-city': { kind: 'share', numerator: 'International', label: 'International share of hotel visitor spending' },
  'sao-paulo': change('2026', '2025', 'Preliminary 2026 vs 2025'),
  london: { kind: 'share', numerator: 'Q3 2025', label: 'July to September share of 2025 spending' },
  paris: change('2025', '2024'),
  berlin: { kind: 'share', numerator: 'Private overnight trips', label: 'Overnight share of private trip spending' },
  singapore: change('Mar 2026', 'Mar 2025', 'Year to March 2026 vs prior year'),
  'kuala-lumpur': change('2025', '2024'),
  bangkok: change('2025', '2024'),
  manila: change('2025', '2023', 'Preliminary 2025 vs 2023, before inflation'),
  jakarta: change('Q3 2026', 'Q3 2025', 'Q3 2026 vs Q3 2025 · Median room rate'),
  'ho-chi-minh-city': { kind: 'ratio', numerator: 'Food service', denominator: 'Accommodation', label: 'Food service vs accommodation' },
  sydney: change('2026', '2025', 'Year to June 2026 vs prior year'),
  auckland: change('Sep 2026', 'Sep 2025', 'Year to September 2026 vs prior year'),
  lagos: { kind: 'ratio', numerator: '75th percentile', denominator: '25th percentile', label: '75th vs 25th percentile of monthly food spending' },
  nairobi: change('2022', '2021'),
  'cape-town': change('Mar 2026', 'Mar 2025', 'March 2026 vs March 2025 · Room rate'),
  mumbai: change('2026', '2025', 'April to September 2026 vs the same months in 2025'),
  dubai: change('2025', '2024', '2025 vs 2024 · Arrivals sales'),
  shanghai: change('2025', '2024'),
  seoul: change('Jan–Sep 2026', 'Jan–Sep 2025'),
  tokyo: change('Q1 2026', 'Q1 2025'),
};

const percent = { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 } as const;
const share = new Intl.NumberFormat('en-US', percent);
const delta = new Intl.NumberFormat('en-US', { ...percent, signDisplay: 'exceptZero' });

const gap = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });

export function marketInsight(city: ReleasedCityId, topic: 'demand' | 'spending', series: MetricSeries): MarketInsight {
  const reading = (topic === 'demand' ? demand : spending)[city];
  const point = (label: string) => series.points.find(row => row.label === label)?.value;
  const base = reading.denominator ? point(reading.denominator) : series.points.reduce((sum, row) => sum + row.value, 0);
  const current = point(reading.numerator);
  const difference = reading.kind === 'points' || reading.kind === 'difference';
  if (base === undefined || base < 0 || (!difference && !base) || current === undefined ||
    !Number.isFinite(current) || !Number.isFinite(base) || new Set(series.points.map(row => row.label)).size !== series.points.length) {
    throw new Error('Check ' + topic + ' observations for ' + city);
  }
  const value = difference ? current - base : current / base - (reading.kind === 'change' ? 1 : 0);
  const display = difference ? gap.format(value) + (reading.kind === 'points' ? ' pp' : '')
    : reading.kind === 'ratio' ? value.toFixed(2) + '×'
      : (reading.kind === 'share' ? share : delta).format(value);
  const printDisplay = reading.kind === 'points'
    ? gap.format(value) + (Math.abs(value) === 1 ? ' percentage point' : ' percentage points')
    : undefined;
  return { ...reading, value, display, printDisplay };
}
