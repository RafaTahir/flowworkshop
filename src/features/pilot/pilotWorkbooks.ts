import { downloadSelectionWorkbook, selectionFirstDataRow } from '../../lib/selectionWorkbook.ts';
import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { collectionLocation } from './screeningPilotRoute.ts';
import { paidPilotFields, paidPilotMetrics, type PaidPilotResults } from './paidPilotResults.ts';
import { fields, metricText, pilotMetrics, type PilotKey, type PilotValues } from './pilotMath.ts';
import { screeningLimit, screeningOptions, tallyTotal, type ScreeningTally } from './screeningTally.ts';

const metricInputs = [
  { numerator: 'paid', denominator: 'qualified', format: '0.0%' },
  { numerator: 'spend', denominator: 'paid', format: '$0.00' },
  { numerator: 'renewed', denominator: 'eligible', format: '0.0%' },
] as const;

function filenameAsWorkbook(filename: string): string {
  return filename.replace(/\.txt$/i, '') + '.xlsx';
}

export function downloadScreeningWorkbook(filename: string, tally: ScreeningTally, borough?: AtlasBoroughId) {
  const countColumn = screeningOptions.map(({ id }) => tally.counts[id]);
  const end = selectionFirstDataRow + countColumn.length - 1;
  const countRange = `$B$${selectionFirstDataRow}:$B$${end}`;
  const countTotal = `SUM(${countRange})`;
  const total = tallyTotal(tally);
  const invalid = `OR(COUNT(${countRange})<>${countColumn.length},MIN(${countRange})<0,SUMPRODUCT(--(MOD(${countRange},1)<>0))>0,${countTotal}>${screeningLimit})`;
  const shares = countColumn.map((count, index) => ({
    formula: `IFERROR(IF(${invalid},"Check counts",IF(${countTotal}=0,"",B${selectionFirstDataRow + index}/${countTotal})),"Check counts")`,
    result: total ? count / total : '',
  }));
  return downloadSelectionWorkbook(filenameAsWorkbook(filename), {
    title: 'NYC stock screening preference test',
    subtitle: collectionLocation(borough) + ' · Edit the three counts in gold. Count each volunteer once, up to ' + screeningLimit + ' answers. These choices record preferences only. No payments were collected.',
    sheets: [{
      name: 'Volunteer tally',
      columns: ['Option', 'Count', 'Share of recorded answers'],
      rows: [
        ...screeningOptions.map(({ label }, index) => [label, countColumn[index], shares[index]]),
        ['Total answers', { formula: `IFERROR(IF(${invalid},"Check counts",${countTotal}),"Check counts")`, result: total }, null],
      ],
      hasTotalRow: true,
      widths: [31, 21, 32],
      barColumn: 1,
      barMax: screeningLimit,
      editableColumns: [1],
      numberFormats: [undefined, '0', '0.0%'],
    }],
  });
}

function cohortCalculator(
  inputFields: readonly { key: PilotKey; label: string }[],
  cohorts: readonly (Partial<Record<PilotKey, number>> & { channel?: string; observedOn?: string; decision?: string })[],
  names: readonly [string, string],
  subtitle: string,
  readings: string[][],
  includeTargets = false,
) {
  const inputs = 'Cohort inputs';
  const rowStart = selectionFirstDataRow;
  const columns = ['B', 'C'] as const;
  const cell = (column: string, field: PilotKey) => `'${inputs}'!${column}${rowStart + inputFields.findIndex(input => input.key === field)}`;
  const ratio = ({ numerator, denominator, format }: typeof metricInputs[number], column: string) => {
    const a = cell(column, numerator);
    const b = cell(column, denominator);
    const exceeds = (numerator: PilotKey, denominator: PilotKey) => {
      const left = cell(column, numerator);
      const right = cell(column, denominator);
      return `AND(COUNT(${left},${right})=2,${left}>${right})`;
    };
    const invalid = [exceeds('paid', 'qualified'), exceeds('eligible', 'paid'), exceeds('renewed', 'eligible'),
      `AND(NOT(ISBLANK(${a})),OR(NOT(ISNUMBER(${a})),${a}<0))`, `AND(NOT(ISBLANK(${b})),OR(NOT(ISNUMBER(${b})),${b}<0))`];
    const zero = includeTargets ? 'Unknown' : 'Undefined';
    return `IFERROR(IF(OR(${invalid.join(',')}),"Check inputs",IF(ISBLANK(${b}),"Unknown",IF(${b}=0,"${zero}",IF(ISBLANK(${a}),"Unknown",TEXT(${a}/${b},"${format}"))))),"Check inputs")`;
  };
  const inputRows = inputFields.map(({ key, label }) => [label, ...cohorts.map(cohort => cohort[key] ?? null)]);
  return {
    title: (includeTargets ? 'Private subscription pilot comparison' : 'NYC paid pilot cohort comparison'),
    subtitle,
    sheets: [{
      name: inputs,
      columns: ['Editable input', ...names],
      rows: [
        ...inputRows,
        ['Acquisition channel', ...cohorts.map(cohort => cohort.channel ?? null)],
        ['Observed through (YYYY-MM-DD)', ...cohorts.map(cohort => cohort.observedOn ?? null)],
        ...(includeTargets ? [['Decision', ...cohorts.map(cohort => cohort.decision ?? null)]] : []),
      ],
      editableColumns: [1, 2],
      widths: [46, 25, 25],
    }, {
      name: 'Calculated measures',
      columns: ['Measure', ...names],
      rows: [
        ...metricInputs.map((metric, index) => [readings[index][0], ...columns.map((column, i) => ({
          formula: ratio(metric, column), result: readings[index][i + 1],
        }))]),
        ...(includeTargets ? [
          ['Target paid conversion (%)', ...columns.map(column => ({ formula: `IF(ISBLANK(${cell(column, 'conversionTarget')}),"Unknown",${cell(column, 'conversionTarget')})` }))],
          ['Maximum acquisition cost (USD)', ...columns.map(column => ({ formula: `IF(ISBLANK(${cell(column, 'costTarget')}),"Unknown",${cell(column, 'costTarget')})` }))],
          ['Target month-two renewal (%)', ...columns.map(column => ({ formula: `IF(ISBLANK(${cell(column, 'renewalTarget')}),"Unknown",${cell(column, 'renewalTarget')})` }))],
        ] : []),
      ],
      widths: [46, 25, 25],
    }],
  };
}

export function downloadPaidPilotWorkbook(filename: string, results: PaidPilotResults, borough?: AtlasBoroughId) {
  const cohortB = paidPilotMetrics(results.B);
  const readings = paidPilotMetrics(results.A).map((metric, index) => [metric.name, metric.value, cohortB[index].value]);
  return downloadSelectionWorkbook(filenameAsWorkbook(filename), cohortCalculator(
    paidPilotFields, [results.A, results.B], ['Cohort A', 'Cohort B'],
    collectionLocation(borough) + ' · Edit the aggregate counts on Cohort inputs to recalculate. A blank cell means unknown.',
    readings,
  ));
}

export function downloadPrivatePilotWorkbook(filename: string, pilots: readonly [PilotValues, PilotValues]) {
  const cohortB = pilotMetrics(pilots[1]);
  const readings = pilotMetrics(pilots[0]).map((metric, index) => [
    metric.name, metricText(metric.actual, metric.unit), metricText(cohortB[index].actual, metric.unit),
  ]);
  return downloadSelectionWorkbook(filenameAsWorkbook(filename), cohortCalculator(
    fields, pilots, ['Pilot A', 'Pilot B'],
    'Latest saved workspace observations. Inputs and targets can be edited in this copy.',
    readings, true,
  ));
}
