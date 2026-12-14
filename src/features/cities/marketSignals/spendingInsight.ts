import type { ReleasedCityId } from '../../../data/cityReleases.ts';
import type { MetricSeries, SpendingInsight } from './types.ts';

// Only time series use a percentage change. Name category comparisons explicitly so
// rearranging a source table cannot turn a comparison into a time trend.
type Reading = Pick<SpendingInsight, 'kind' | 'numerator' | 'denominator' | 'label'>;

function change(numerator: string, denominator: string, label = numerator + ' vs ' + denominator): Reading {
  return { kind: 'change', numerator, denominator, label };
}

const readings: Record<ReleasedCityId, Reading> = {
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
  auckland: change('Jun 2026', 'Jun 2025', 'Year to June 2026 vs prior year'),
  lagos: { kind: 'ratio', numerator: '75th percentile', denominator: '25th percentile', label: '75th vs 25th percentile of monthly food spending' },
  nairobi: change('2022', '2021'),
  'cape-town': change('Mar 2026', 'Mar 2025', 'March 2026 vs March 2025 · Room rate'),
  mumbai: change('FY 2025–26', 'FY 2024–25'),
  dubai: change('2025', '2024', '2025 vs 2024 · Arrivals sales'),
  shanghai: change('2025', '2024'),
  seoul: change('Jan–Sep 2026', 'Jan–Sep 2025'),
  tokyo: change('2025', '2024'),
};

const percent = { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 } as const;
const share = new Intl.NumberFormat('en-US', percent);
const delta = new Intl.NumberFormat('en-US', { ...percent, signDisplay: 'exceptZero' });

export function spendingInsight(city: ReleasedCityId, series: MetricSeries): SpendingInsight {
  const reading = readings[city];
  const point = (label: string) => series.points.find(row => row.label === label)?.value;
  const base = reading.denominator ? point(reading.denominator) : series.points.reduce((sum, row) => sum + row.value, 0);
  const current = point(reading.numerator);
  if (!base || base < 0 || current === undefined) throw new Error('Check spending observations for ' + city);
  const value = current / base - (reading.kind === 'change' ? 1 : 0);
  const display = reading.kind === 'ratio' ? value.toFixed(2) + '×'
    : (reading.kind === 'share' ? share : delta).format(value);
  return { ...reading, value, display };
}
