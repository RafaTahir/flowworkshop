import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { selectionFirstDataRow, type SelectionSheet } from '../../lib/selectionWorkbook.ts';
import { customerReach, reachCredit, reachSources } from './marketSignals/customerReach.ts';

const rate = '0.0%';
const area = '#,##0.0';
const points = '+0.0" pp";-0.0" pp";0.0" pp"';

export function reachSheets(city: ReleasedCityId, sources: SelectionSheet): SelectionSheet[] {
  const data = customerReach(city);
  for (const link of reachSources) sources.rows.push(['Customer reach', { text: link.title, hyperlink: link.url }]);
  const digital: SelectionSheet = {
    name: 'Digital reach',
    title: 'Digital access · ' + data.country + ' · 2024',
    description: 'Ages 15+ · Urban covers respondents across the country’s urban areas. N/A means no published estimate. ' +
      'Record local responses in gold. The gap compares your sample with the urban survey in percentage points. ' +
      'Test locally · ' + data.test + ' Measure · ' + data.measure + '.',
    columns: ['Indicator and definition', 'Urban areas', 'Nationwide', 'People asked', 'Answered yes', 'Local share', 'Gap vs urban (pp)'],
    widths: [48, 23, 18, 16, 16, 18, 20],
    headerHeight: 40, minimumRowHeight: 45, singlePage: true,
    barColumn: 1, barMax: 1, editableColumns: [3, 4], wholeCountColumns: [3, 4],
    numberFormats: [undefined, rate, rate, '#,##0', '#,##0', rate, points],
    rows: data.digital.map(({ label, definition, urban, national }, i) => {
      const row = selectionFirstDataRow + i;
      const asked = 'D' + row, yes = 'E' + row, local = 'F' + row;
      // Check pasted values as well as typed entries. A blank answer is not a zero.
      const valid = `COUNT(${asked}:${yes})=2,${asked}>0,${asked}=INT(${asked}),${yes}>=0,${yes}<=${asked},${yes}=INT(${yes})`;
      const share = `IFERROR(IF(COUNTBLANK(${asked}:${yes}),"—",IF(AND(${valid}),${yes}/${asked},"Check counts")),"Check counts")`;
      return [label + '\n' + definition, urban ?? 'N/A', national, null, null,
        { formula: share, result: '—' },
        urban === null ? 'N/A' : { formula: `IF(COUNT(${local},B${row})=2,(${local}-B${row})*100,"—")`, result: '—' }];
    }),
  };
  const footprint: SelectionSheet = {
    name: 'Building footprint',
    title: 'Building footprint · ' + data.centre,
    description: 'JRC urban centre ' + data.centreId + ' · ' + data.areaKm2.toLocaleString('en-US') + ' km². ' +
      (data.nearby.length ? 'The fixed boundary also covers parts of ' + data.nearby.join(' and ') + '. ' : 'The boundary is fixed at 2025. ') +
      'The 2025 figures are projections. ' +
      'Bars show the share of all building footprints classed as mainly non-residential. ' + reachCredit,
    columns: ['Year', 'Total footprint (km²)', 'Mainly non-residential (km²)', 'Share of total', 'Your location notes'],
    widths: [15, 26, 31, 25, 51],
    headerHeight: 40, minimumRowHeight: 45, singlePage: true,
    barColumn: 3, barMax: 1, editableColumns: [4],
    numberFormats: ['0', area, area, rate],
    rows: data.history.map(({ year, total, nonResidential }, i) => {
      const row = selectionFirstDataRow + i;
      return [year, total, nonResidential, {
        formula: `IFERROR(IF(AND(COUNT(B${row}:C${row})=2,C${row}>=0,C${row}<=B${row}),C${row}/B${row},"Check area"),"Check area")`,
        result: nonResidential / total,
      }, null];
    }),
  };
  return [digital, footprint];
}
