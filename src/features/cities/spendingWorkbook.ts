import { selectionFirstDataRow, type SelectionSheet } from '../../lib/selectionWorkbook.ts';
import type { MetricSeries } from './marketSignals/types.ts';

const formats = {
  change: '+0.0%;-0.0%;0.0%',
  share: '0.0%',
  ratio: '0.00"×"',
};

function literal(label: string) {
  return '"' + label.replace(/"/g, '""') + '"';
}

/** Append the live comparison to the observed amounts, leaving column C for notes. */
export function addSpendingCalculation(sheet: SelectionSheet, { points, insight }: MetricSeries) {
  if (!insight) return;
  const { kind, numerator, denominator, label, value } = insight;
  const index = points.findIndex(point => point.label === numerator);
  if (index < 0 || (kind !== 'share' && denominator === undefined)) return;
  const first = selectionFirstDataRow;
  const last = first + points.length - 1;
  const row = first + index;
  const labels = `$A$${first}:$A$${last}`;
  const amounts = `$B$${first}:$B$${last}`;

  // Match literal labels, including years and month names, without parsing them as dates.
  // The relative numerator follows its row when the sheet is sorted.
  const checks = [`(A${row}&"")=${literal(numerator)}`, `COUNT(B${row})=1`, `MIN(${amounts})>=0`];
  let base: string;
  if (denominator !== undefined) {
    const match = `--((${labels}&"")=${literal(denominator)})`;
    checks.push(`SUMPRODUCT(${match})=1`);
    base = `SUMPRODUCT(${match},${amounts})`;
  } else {
    // A partially filled range would silently inflate the category's share.
    checks.push(`COUNT(${amounts})=${points.length}`, `COUNTBLANK(${labels})=0`);
    base = `SUM(${amounts})`;
  }
  const calculation = `B${row}/${base}` + (kind === 'change' ? '-1' : '');
  const formula = `IFERROR(IF(AND(${checks.join(',')}),${calculation},"n.a."),"n.a.")`;
  const heading = kind === 'share' ? label : (kind === 'change' ? 'Change' : 'Ratio') + ' (' + label + ')';
  sheet.columns.push(heading);
  sheet.widths?.push(Math.max(28, Math.ceil(heading.length * .75)));
  sheet.numberFormats ??= [];
  sheet.numberFormats[3] = formats[kind];
  sheet.rows.forEach((cells, i) => cells.push(i === index ? { formula, result: value } : null));
}
