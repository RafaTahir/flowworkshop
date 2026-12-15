import { selectionFirstDataRow, type SelectionSheet, type WorkbookValue } from '../../lib/selectionWorkbook.ts';
import { budgetBasis, budgetShare, type HouseholdBudget } from './marketSignals/householdBudgets.ts';

const money = '#,##0.00';
const difference = '+#,##0.00;-#,##0.00;0.00';
const points = '+0.00" pp";-0.00" pp";0.00" pp"';
const valid = (cell: string, places: number) => `ISNUMBER(${cell}),${cell}>=0,ROUND(${cell},${places})=${cell}`;

export function householdBudgetSheet(data: HouseholdBudget): SelectionSheet {
  const { currency, items, sharesOnly } = data;
  const first = selectionFirstDataRow;
  const last = first + items.length - 1;
  // The total is published separately and stays below the filter and its spacer row.
  const total = '$B$' + (last + 2);
  const observedRange = `$D$${first}:$D$${last}`;
  // Pasting a negative or nonnumeric share in one category must not hide over-allocation elsewhere.
  const validSplit = `COUNT(${observedRange})=COUNTA(${observedRange}),MIN(${observedRange})>=0,ROUND(SUM(${observedRange}),4)<=1`;
  const unit = currency + ' ' + budgetBasis(data);
  const sourceFormat = Number.isInteger(data.total) && (sharesOnly || items.every(item => Number.isInteger(item.value))) ? '#,##0' : money;
  const guidance = sharesOnly
    ? 'Enter observed shares in gold, such as 25%. Keep their sum at or below 100%. The gap is observed minus published, in percentage points.'
    : 'Enter amounts in gold using the same unit and period. A positive difference means spending exceeded the survey average.';
  const rows: WorkbookValue[][] = items.map(({ label, value }, i) => {
    const row = first + i;
    const amount = 'B' + row, share = 'C' + row, observed = 'D' + row;
    const benchmark = `${valid(total, 2)},${total}>0,${valid(amount, 2)},${amount}<=${total}`;
    const rate = budgetShare(data, value);
    const comparison = sharesOnly
      ? `IF(AND(${valid(share, 4)},${share}<=1,${valid(observed, 4)},${observed}<=1,${validSplit}),ROUND((${observed}-${share})*100,2),"Check shares")`
      : `IF(AND(${benchmark},${valid(observed, 2)},${observed}<=9999999999999.99),ROUND(${observed}-${amount},2),"Check amounts")`;
    return [
      label, sharesOnly ? 'Share only' : value,
      sharesOnly ? rate : { formula: `IFERROR(IF(AND(${benchmark}),${amount}/${total},"Check amounts"),"Check amounts")`, result: rate },
      null, { formula: `IFERROR(IF(ISBLANK(${observed}),"—",${comparison}),"Check input")`, result: '—' }, null,
    ];
  });
  rows.push([{ text: 'All spending · source', hyperlink: data.source.url }, data.total, null, null, null, 'The survey total covers all categories.']);
  return {
    name: 'Household budget', title: 'Average spending · ' + unit,
    description: `${data.scope} · ${data.period}. ${data.note} ${guidance}`,
    columns: ['Category', 'Survey total or amount (' + currency + ')', 'Share of total', sharesOnly ? 'Observed share' : 'Observed (' + currency + ')',
      sharesOnly ? 'Gap in percentage points' : 'Difference (' + currency + ')', 'Your comparison notes'],
    widths: [32, 23, 20, 21, 22, 34], headerHeight: 42, minimumRowHeight: 68, singlePage: true,
    numberFormats: [undefined, sourceFormat, '0.0#%', sharesOnly ? '0.00%' : money, sharesOnly ? points : difference],
    barColumn: 2, barMax: 1, editableColumns: [3, 5], hasTotalRow: true, rows,
  };
}
