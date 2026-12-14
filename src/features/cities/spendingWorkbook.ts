import { selectionFirstDataRow, type SelectionSheet } from '../../lib/selectionWorkbook.ts';
import type { MetricSeries } from './marketSignals/types.ts';

const formats = {
  change: '+0.0%;-0.0%;0.0%',
  share: '0.0%',
  ratio: '0.00"×"',
  points: '+0.0" pp";-0.0" pp";0.0" pp"',
  difference: '+#,##0;-#,##0;0',
};

function literal(label: string) {
  return '"' + label.replace(/"/g, '""') + '"';
}

/** Append the live comparison to the observed amounts, leaving column C for notes. */
export function addMarketCalculation(sheet: SelectionSheet, { points, insight, scaleMax }: MetricSeries) {
  if (!insight) return;
  const { kind, numerator, denominator, label, value } = insight;
  const index = points.findIndex(point => point.label === numerator);
  if (index < 0 || (kind !== 'share' && denominator === undefined)) return;
  const first = selectionFirstDataRow;
  const last = first + points.length - 1;
  const row = first + index;
  const labels = `$A$${first}:$A$${last}`;
  const amounts = `$B$${first}:$B$${last}`;

  // Sorting moves the formula with its numerator. Check each original label exactly once,
  // treating years, dates, quotes and wildcard characters as literal text.
  const match = (name: string) => `--((${labels}&"")=${literal(name)})`;
  const checks = [
    `(A${row}&"")=${literal(numerator)}`,
    ...points.map(point => `SUMPRODUCT(${match(point.label)})=1`),
    `COUNT(${amounts})=${points.length}`, `MIN(${amounts})>=0`,
  ];
  const subtract = kind === 'points' || kind === 'difference';
  const maximum = kind === 'points' ? 100 : kind === 'difference' ? scaleMax : undefined;
  if (maximum !== undefined) checks.push(`MAX(${amounts})<=${maximum}`);
  if (kind === 'difference') checks.push(`SUMPRODUCT(--(MOD(${amounts},1)<>0))=0`);
  const base = denominator === undefined ? `SUM(${amounts})` : `SUMPRODUCT(${match(denominator)},${amounts})`;
  if (!subtract) checks.push(base + '>0');
  const calculation = subtract ? `B${row}-${base}` : `B${row}/${base}` + (kind === 'change' ? '-1' : '');
  const formula = `IFERROR(IF(AND(${checks.join(',')}),${calculation},"n.a."),"n.a.")`;
  const headings = { change: 'Change', ratio: 'Ratio', points: 'Percentage points', difference: 'Difference' };
  const heading = kind === 'share' ? label : headings[kind] + ' (' + label + ')';
  sheet.columns.push(heading);
  sheet.widths?.push(Math.max(28, Math.ceil(heading.length * .75)));
  sheet.numberFormats ??= [];
  sheet.numberFormats[3] = formats[kind];
  sheet.rows.forEach((cells, i) => cells.push(i === index ? { formula, result: value } : null));
}
