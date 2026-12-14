import { selectionFirstDataRow, type SelectionSheet } from '../../lib/selectionWorkbook.ts';
import { screeningPriceGap, screeningTestPrice, twelveScreeningPayments } from '../cities/marketSignals/newYorkInvesting.ts';
import { screeningBillingPlans } from './screeningBilling.ts';

const usd = '"$"#,##0.00';
const signed = '"+$"#,##0.00;"-$"#,##0.00;"$"0.00';
const valid = (cell: string) => `ISNUMBER(${cell}),${cell}>=0,ROUND(${cell},2)=${cell}`;
const checked = (guards: string, value: string, result: number) => ({
  formula: `IFERROR(IF(AND(${guards}),${value},"Check price"),"Check price")`,
  result,
});

export function screeningBillingSheet(): SelectionSheet {
  const first = selectionFirstDataRow;
  const last = first + screeningBillingPlans.length;
  const test = 'Your test';
  const labels = `$B$${first}:$B$${last}`;
  // The test row sorts with the offers. A missing or duplicate label invalidates both comparisons.
  const baseline = `INDEX($E$${first}:$E$${last},MATCH("${test}",${labels},0))`;
  const gap = (cell: string, result: number) => checked(
    `COUNTIF(${labels},"${test}")=1,${valid(baseline)},${valid(cell)}`, `ROUND(${cell}-${baseline},2)`, result,
  );
  const payments = (row: number, price: number) => checked(valid('C' + row), `ROUND(C${row}*12,2)`, twelveScreeningPayments(price));
  const total = twelveScreeningPayments(screeningTestPrice);

  return {
    name: 'Screening prices',
    title: 'Monthly payments or one annual purchase?',
    description: `USD offers checked December 2026. Edit the gold monthly price beside “${test}”. Both gaps compare a full year with 12 payments at your test price. A positive gap means the provider costs more. Excludes taxes and trials. Confirm the offer at checkout.`,
    columns: ['Test price or source', 'Offer', 'Monthly price', 'Published annual price', '12 monthly payments', 'Gap on 12 payments', 'Gap on annual price', 'Your notes'],
    widths: [18, 27, 16, 17, 19, 17, 17, 25],
    headerHeight: 46, minimumRowHeight: 58, singlePage: true,
    barColumn: 4, editableColumns: [0, 7],
    numberFormats: [usd, undefined, usd, usd, usd, signed, signed],
    rows: [
      [screeningTestPrice, test, checked(valid('A' + first), 'A' + first, screeningTestPrice), null, payments(first, screeningTestPrice), null, null, null],
      ...screeningBillingPlans.map(({ name, source, monthly, annual }, index) => {
        const row = first + index + 1;
        return [
          { text: 'Open source', hyperlink: source.url }, name, monthly, annual, payments(row, monthly),
          gap('E' + row, screeningPriceGap(monthly)), gap('D' + row, Math.round((annual - total) * 100) / 100), null,
        ];
      }),
    ],
  };
}
