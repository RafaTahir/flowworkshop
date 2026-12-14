import { downloadSelectionWorkbook, selectionFirstDataRow, type SelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { collectionLocation } from './screeningPilotRoute.ts';
import { paidPilotFields, paidPilotIssue, paidPilotMetrics, type PaidPilotResults } from './paidPilotResults.ts';
import { paidPilotValue, paidValueKeys, paidValueLabels, paidValueNote } from './paidPilotValue.ts';
import { fields, pilotCountRules, pilotIssue, pilotMetrics, type PilotKey, type PilotValues } from './pilotMath.ts';
import { screeningLimit, screeningOptions, tallyTotal, type ScreeningTally } from './screeningTally.ts';

const metricInputs = [
  { numerator: 'paid', denominator: 'qualified' },
  { numerator: 'spend', denominator: 'paid' },
  { numerator: 'renewed', denominator: 'eligible' },
] as const;

function filenameAsWorkbook(filename: string): string {
  return filename.replace(/\.txt$/i, '') + '.xlsx';
}

export function screeningWorkbook(tally: ScreeningTally, borough?: AtlasBoroughId): SelectionWorkbook {
  const countColumn = screeningOptions.map(({ id }) => tally.counts[id]);
  const total = tallyTotal(tally);
  if (countColumn.some(count => !Number.isSafeInteger(count) || count < 0) || total > screeningLimit) {
    throw new RangeError('Check counts before exporting the volunteer tally.');
  }
  const end = selectionFirstDataRow + countColumn.length - 1;
  const countRange = `$B$${selectionFirstDataRow}:$B$${end}`;
  const countTotal = `SUM(${countRange})`;
  const invalid = `OR(COUNT(${countRange})<>${countColumn.length},MIN(${countRange})<0,SUMPRODUCT(--(MOD(${countRange},1)<>0))>0,${countTotal}>${screeningLimit})`;
  const shares = countColumn.map((count, index) => ({
    formula: `IFERROR(IF(${invalid},"Check counts",IF(${countTotal}=0,"",B${selectionFirstDataRow + index}/${countTotal})),"Check counts")`,
    result: total ? count / total : '',
  }));
  return {
    title: 'NYC stock screening preference test',
    subtitle: collectionLocation(borough) + ' · Use a copy per location. Enter only group totals in gold. Use 0 for unchosen options. Count each volunteer once, up to ' +
      screeningLimit + ' answers. The $5 plan is a proposal. These are stated preferences. No payments were collected.',
    sheets: [{
      name: 'Volunteer tally',
      columns: ['Option', 'Count', 'Share of recorded answers'],
      rows: [
        ...screeningOptions.map(({ label }, index) => [label, countColumn[index], shares[index]]),
        ['Total answers', { formula: `IFERROR(IF(${invalid},"Check counts",${countTotal}),"Check counts")`, result: total }, null],
      ],
      hasTotalRow: true,
      widths: [37, 21, 40],
      barColumn: 2, barMax: 1,
      editableColumns: [1], wholeCountColumns: [1],
      numberFormats: [undefined, 'General', '0.0%'],
    }],
  };
}

export function downloadScreeningWorkbook(filename: string, tally: ScreeningTally, borough?: AtlasBoroughId) {
  return downloadSelectionWorkbook(filenameAsWorkbook(filename), screeningWorkbook(tally, borough));
}

type Input = typeof fields[number];
type PilotInput = Partial<PilotValues>;
const money = '"$"#,##0.00';
const rate = '0.0%';
const targets = ['conversionTarget', 'costTarget', 'renewalTarget'] as const;

function excelValue(field: Input, cohort: PilotInput) {
  const value = cohort[field.key];
  if (value == null) return null;
  return field.unit === 'percent' ? value / 100 : value;
}

function cohortCalculator(
  inputFields: readonly Input[],
  cohorts: readonly PilotInput[],
  names: readonly [string, string],
  subtitle: string,
  readings: { name: string; actual: number | null; unit: string; value?: string }[][],
  includeTargets = false,
) {
  const inputs = 'Cohort inputs';
  const columns = ['B', 'C'] as const;
  const rows = [
    ...inputFields.map(field => [field.label, ...cohorts.map(cohort => excelValue(field, cohort))]),
    ['Acquisition channel', ...cohorts.map(cohort => cohort.channel ?? null)],
    ['Observed through (YYYY-MM-DD)', ...cohorts.map(cohort => cohort.observedOn ?? null)],
    ...(includeTargets ? [['Decision', ...cohorts.map(cohort => cohort.decision ?? null)]] : []),
  ];
  const first = selectionFirstDataRow;
  const last = first + rows.length - 1;
  const range = (column: string) => `$${column}$${first}:$${column}$${last}`;
  const fieldFor = (key: PilotKey) => inputFields.find(field => field.key === key)!;
  const quoted = (key: PilotKey) => '"' + fieldFor(key).label.replace(/"/g, '""') + '"';
  // A sort can move an observation anywhere in the table, including past the metadata.
  const lookup = (column: string, key: PilotKey, sheet = '') =>
    `INDEX(${sheet}${range(column)},MATCH(${quoted(key)},${sheet}${range('A')},0))`;
  const check = (column: string) => {
    const cell = (key: PilotKey) => lookup(column, key);
    const exceeds = (child: PilotKey, parent: PilotKey) => {
      const a = cell(child), b = cell(parent);
      return `AND(COUNT(${a},${b})=2,${a}>${b})`;
    };
    const invalid = inputFields.flatMap(({ key, unit }) => {
      const x = cell(key);
      const fraction = unit === 'count' ? `,MOD(${x},1)<>0`
        : unit === 'money' && !includeTargets ? `,ROUND(${x},2)<>${x}` : '';
      return [
        `COUNTIF(${range('A')},${quoted(key)})<>1`,
        `AND(NOT(ISBLANK(${x})),OR(NOT(ISNUMBER(${x})),${x}<0,${x}>${unit === 'percent' ? 1 : 1000000000}${fraction}))`,
      ];
    });
    for (const [child, parent] of pilotCountRules) invalid.push(exceeds(child, parent));
    return `IFERROR(IF(OR(${invalid.join(',')}),"Check inputs","OK"),"Check inputs")`;
  };
  const issues = cohorts.map(cohort => includeTargets ? pilotIssue(cohort) : paidPilotIssue(cohort));
  const estimates = includeTargets ? [] : cohorts.map(cohort => paidPilotValue(cohort));
  const cached = (index: number, result: number | string) => issues[index] ? 'Check inputs' : result;
  const source = `'${inputs}'!`;
  const checked = (column: string, formula: string) =>
    `IFERROR(IF(${source}$${column}$${last + 2}="OK",${formula},"Check inputs"),"Check inputs")`;
  const ratio = ({ numerator, denominator }: typeof metricInputs[number], column: string) => {
    const a = lookup(column, numerator, source);
    const b = lookup(column, denominator, source);
    const zero = includeTargets ? 'Unknown' : 'Undefined';
    return checked(column, `IF(ISBLANK(${b}),"Unknown",IF(${b}=0,"${zero}",IF(ISBLANK(${a}),"Unknown",${a}/${b})))`);
  };
  const amount = (key: typeof paidValueKeys[number], column: string) => {
    const price = lookup(column, 'price', source);
    const paid = lookup(column, 'paid', source);
    const renewed = lookup(column, 'renewed', source);
    const spend = lookup(column, 'spend', source);
    const payments = `SUM(${paid},${renewed})`;
    // Nonnegative counts make the combined total a bound on each month.
    // Keep all arithmetic in whole cents up to Excel's 15-digit limit.
    const cents = `ROUND(${price}*100,0)`;
    const combined = `${cents}*${payments}`;
    const invalid = `OR(AND(${price}=0,${payments}>0),${combined}>999999999999999)`;
    const count = key === 'first' ? paid : renewed;
    const missing = key === 'afterSpend'
      ? `OR(ISBLANK(${paid}),ISBLANK(${renewed}),ISBLANK(${spend}))`
      : `ISBLANK(${count})`;
    const value = key === 'afterSpend' ? `(${combined}-ROUND(${spend}*100,0))/100` : `${cents}*${count}/100`;
    return checked(column, `IF(ISBLANK(${price}),"Unknown",IF(${invalid},"Check inputs",IF(${missing},"Unknown",${value})))`);
  };
  return {
    title: includeTargets ? 'Private subscription pilot comparison' : 'NYC paid pilot cohort comparison',
    subtitle,
    sheets: [{
      name: inputs,
      columns: ['Editable input', ...names],
      rows: [...rows, ['Input check', ...columns.map((column, i) => ({ formula: check(column), result: cached(i, 'OK') }))]],
      hasTotalRow: true,
      editableColumns: [1, 2],
      measureFormats: inputFields.map(field => field.unit === 'percent' ? rate : field.unit === 'money' ? money : '#,##0'),
      widths: [50, 27, 27],
    }, {
      name: 'Calculated measures',
      description: 'Edit the gold cells on Cohort inputs. Green bars show shares from 0% to 100%. A missing figure leaves a result unknown.' +
        (includeTargets ? '' : ' Division by zero is undefined. The final three rows estimate subscription value in USD. ' + paidValueNote),
      columns: ['Measure', ...names],
      rows: [
        ...metricInputs.map((metric, index) => [readings[0][index].name, ...columns.map((column, i) => {
          const { actual, unit, value } = readings[i][index];
          return {
            formula: ratio(metric, column),
            result: cached(i, actual === null ? value ?? 'Unknown' : unit === '%' ? actual / 100 : actual),
          };
        })]),
        ...(includeTargets ? targets.map(key => [fieldFor(key).label, ...columns.map((column, i) => {
          const x = lookup(column, key, source);
          return {
            formula: checked(column, `IF(ISBLANK(${x}),"Unknown",${x})`),
            result: cached(i, excelValue(fieldFor(key), cohorts[i]) ?? 'Unknown'),
          };
        })]) : paidValueKeys.map(key => [paidValueLabels[key], ...columns.map((column, i) => ({
          formula: amount(key, column), result: estimates[i][key],
        }))])),
      ],
      rateRows: [0, 2],
      measureFormats: [rate, money, rate, ...(includeTargets ? [rate, money, rate] : [money, money, money])],
      widths: [50, 27, 27],
    }],
  };
}

export function paidPilotWorkbook(results: PaidPilotResults, borough?: AtlasBoroughId) {
  const readings = [paidPilotMetrics(results.A), paidPilotMetrics(results.B)];
  return cohortCalculator(
    paidPilotFields, [results.A, results.B], ['Cohort A', 'Cohort B'],
    collectionLocation(borough) + ' · Edit the gold cells, then open Calculated measures. Leave unknowns blank. Use whole numbers for counts.',
    readings,
  );
}

export function downloadPaidPilotWorkbook(filename: string, results: PaidPilotResults, borough?: AtlasBoroughId) {
  return downloadSelectionWorkbook(filenameAsWorkbook(filename), paidPilotWorkbook(results, borough));
}

export function downloadPrivatePilotWorkbook(filename: string, pilots: readonly [PilotValues, PilotValues]) {
  const readings = pilots.map(pilotMetrics);
  return downloadSelectionWorkbook(filenameAsWorkbook(filename), cohortCalculator(
    fields, pilots, ['Pilot A', 'Pilot B'],
    'Edit the gold cells in this copy. Enter targets as percentages, such as 20%. Open Calculated measures to see results.',
    readings, true,
  ));
}
