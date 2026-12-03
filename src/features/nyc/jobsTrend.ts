import { boroughGeography } from './boroughAtlasRoute.ts';
import { jobsTrendMonth, jobsTrendQuarter, jobsTrendSnapshot, jobsTrendYears, type JobsTrendObservation } from './jobsTrendSnapshot.ts';
import type { NYCSectorCode } from './sectorNames.ts';
import type { NYCSource } from './sources.ts';

export const jobsTrendHeading = 'Change in payroll jobs';
export const jobsTrendPriorLabel = jobsTrendMonth + ' ' + jobsTrendYears[0];
export const jobsTrendCurrentLabel = jobsTrendMonth + ' ' + jobsTrendYears[1];
const publisher = 'U.S. Bureau of Labor Statistics';
export const jobsTrendSources: readonly NYCSource[] = [
  {
    id: 'qcew-june-2026-release', title: 'BLS · Second-quarter 2026 release and technical note', publisher, use: 'Reference',
    url: 'https://www.bls.gov/news.release/archives/cewqtr_12022026.htm',
    scope: 'Released December 2, 2026. The latest quarter is preliminary. BLS explains the adjustments to its published over-the-year changes.',
  },
  {
    id: 'qcew-area-slices', title: 'QCEW · How to read the county CSV files', publisher, use: 'Reference',
    url: 'https://www.bls.gov/cew/additional-resources/open-data/csv-data-slices.htm',
    scope: 'QCEW area files cover one county and period, split by industry and ownership.',
  },
  {
    id: 'qcew-change-method', title: 'BLS · Comparing employment across years', publisher, use: 'Reference',
    url: 'https://www.bls.gov/cew/about-data/over-the-year-calculations.htm',
    scope: 'BLS gives the formulas for changes in the number of jobs and for percentage changes in the data files.',
  },
  ...boroughGeography.flatMap(borough => jobsTrendYears.map(year => ({
    id: `qcew-${year}-q${jobsTrendQuarter}-${borough.fips}`, title: `${borough.county} · Q${jobsTrendQuarter} ${year} CSV`,
    publisher, use: 'Data' as const, url: `https://data.bls.gov/cew/data/api/${year}/${jobsTrendQuarter}/area/${borough.fips}.csv`,
    scope: `Published monthly employment levels for ${borough.name}. The third month of this quarter is June.`,
  }))),
];

function completeTotal(values: readonly JobsTrendObservation[]) {
  let total = 0;
  for (const value of values) {
    if (typeof value !== 'number') return null;
    total += value;
  }
  return total;
}

export function getJobsTrend(sector: NYCSectorCode) {
  const snapshot = jobsTrendSnapshot[sector];
  const rows = boroughGeography.map(({ name, fips }) => {
    const [prior, current] = snapshot[fips];
    return { borough: name, fips, prior, current };
  });
  return {
    sector, rows, sources: jobsTrendSources,
    totals: { prior: completeTotal(rows.map(row => row.prior)), current: completeTotal(rows.map(row => row.current)) },
  };
}

const counts = new Intl.NumberFormat('en-US');
const percents = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
const missing = { withheld: 'Withheld', absent: 'No published row', incomplete: 'Incomplete government data' } as const;

function displayLevel(value: JobsTrendObservation | null): string {
  if (value === null) return 'Incomplete';
  return typeof value === 'number' ? counts.format(value) : missing[value];
}

function changeText(prior: JobsTrendObservation | null, current: JobsTrendObservation | null): string {
  if (typeof prior !== 'number' || typeof current !== 'number') return 'Unavailable';
  const change = current - prior;
  const sign = change < 0 ? '−' : change > 0 ? '+' : '';
  const delta = sign + counts.format(Math.abs(change));
  if (prior === 0) return delta + ' (zero starting level)';
  const percent = Math.abs(change / prior * 100);
  if (percent > 0 && percent < 0.05) return delta + (change > 0 ? ' (increase under 0.1%)' : ' (decrease under 0.1%)');
  return delta + ' (' + sign + percents.format(percent) + '%)';
}

export function jobsTrendReading(data: ReturnType<typeof getJobsTrend>) {
  const scope = data.sector === '92' ? 'Federal, state and local government jobs' : 'Private payroll jobs';
  const period = jobsTrendPriorLabel + ' to ' + jobsTrendCurrentLabel;
  const comparable = data.rows.filter(row => typeof row.prior === 'number' && typeof row.current === 'number').length;
  const totals = {
    prior: displayLevel(data.totals.prior), current: displayLevel(data.totals.current),
    change: changeText(data.totals.prior, data.totals.current),
  };
  const summary = comparable === data.rows.length
    ? `${scope} across NYC went from ${totals.prior} to ${totals.current} (${period}). Net change was ${totals.change}.`
    : `${comparable} of 5 boroughs have published employment counts for both Junes. A citywide change requires all five.`;
  return {
    summary, scope: scope + ' · ' + period,
    note: 'Flow compares reported June job counts. June 2026 is preliminary. BLS adjusts the growth rates in its news release for county reclassifications. Payroll jobs count positions. Use buyer interviews to test demand.',
    rows: data.rows.map(row => ({
      borough: row.borough, prior: displayLevel(row.prior), current: displayLevel(row.current), change: changeText(row.prior, row.current),
    })), totals,
  };
}
