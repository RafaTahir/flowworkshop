import { selectionFirstDataRow, type SelectionSheet, type SelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import { investingBenchmarks, ownershipBenchmark, payingCustomers } from './investingBenchmarks.ts';

export function investingBenchmarksWorkbook(): SelectionWorkbook {
  const sources: SelectionSheet = {
    name: 'Sources',
    columns: ['Measure', 'Original source'],
    widths: [42, 86],
    rows: [],
  };
  for (const series of [ownershipBenchmark, payingCustomers]) {
    for (const source of series.sources) {
      sources.rows.push([series.title, { text: source.title, hyperlink: source.url }]);
    }
  }
  const ownership: SelectionSheet = {
    name: 'Household investing',
    title: ownershipBenchmark.title,
    description: ownershipBenchmark.scope + ' · ' + ownershipBenchmark.period + '. ' + ownershipBenchmark.note,
    columns: ['Geography', ownershipBenchmark.unit, 'Your notes'],
    widths: [32, 40, 55], editableColumns: [2], barColumn: 1, barMax: 1,
    numberFormats: [undefined, '0%'],
    rows: ownershipBenchmark.points.map(point => [point.label, point.value / 100, null]),
  };
  const customers: SelectionSheet = {
    name: 'Paying customers',
    title: payingCustomers.title,
    description: payingCustomers.scope + ' · ' + payingCustomers.period + '. ' + payingCustomers.note,
    columns: ['Filing month', payingCustomers.unit, 'Your notes'],
    widths: [31, 39, 57], editableColumns: [2],
    numberFormats: [undefined, '"Over "#,##0'],
    rows: payingCustomers.points.map(point => [point.label, point.value, null]),
  };
  const sheets = investingBenchmarks.map((series): SelectionSheet => {
    for (const source of series.sources) {
      sources.rows.push([series.title, { text: source.title, hyperlink: source.url }]);
    }

    const first = selectionFirstDataRow;
    const last = first + series.points.length - 1;
    return {
      name: series.name,
      title: series.title,
      description: series.scope + ' · ' + series.period + '. ' + series.note,
      columns: ['Year', series.unit, 'Annual change', 'Your notes'],
      widths: [16, 39, 25, 54],
      numberFormats: ['0', series.unit === 'USD' ? '"$"#,##0' : '#,##0', '0.0%'],
      barColumn: 1,
      editableColumns: [3],
      rows: series.points.map(({ label, value }, index) => {
        const row = first + index;
        const year = Number(label);
        const prior = series.points.find(point => Number(point.label) === year - 1);
        // Look up the previous year so the calculation stays valid after sorting.
        const previous = `SUMIF($A$${first}:$A$${last},A${row}-1,$B$${first}:$B$${last})`;
        const change = prior ? {
          formula: `IFERROR(IF(COUNT(B${row}),B${row}/${previous}-1,"n.a."),"n.a.")`,
          result: prior.value ? value / prior.value - 1 : 'n.a.',
        } : null;
        return [year, value, change, null];
      }),
    };
  });
  return {
    title: 'New York investing benchmarks',
    subtitle: 'Household investment survey, worldwide customers, Manhattan forum activity and company-wide revenue.',
    sheets: [ownership, customers, ...sheets, sources],
  };
}
