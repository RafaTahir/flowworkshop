import { screeningBillingSheet } from './screeningBillingSheet.ts';
import { selectionFirstDataRow, type SelectionSheet, type SelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import { screeningBenchmark, screeningPriceGap, screeningTestPrice, twelveScreeningPayments } from '../cities/marketSignals/newYorkInvesting.ts';

export function screeningPricesSheet(): SelectionSheet {
  const usd = '"$"#,##0.00;[Red]("$"#,##0.00);"$"0.00';
  const baseline = twelveScreeningPayments(screeningTestPrice);
  return {
    name: 'Investing subscriptions', title: screeningBenchmark.title,
    description: `${screeningBenchmark.period}. Enter a monthly checkout quote in gold or leave it blank for list price. Compare 12 monthly payments with $5/month ($${baseline}), excluding tax, trials and prepaid discounts. Open Screening prices to test another price or compare yearly plans.`,
    columns: ['Offer and channel', 'List / month', 'Your quote / month', '12 payments', 'Gap vs $60', 'Your notes'],
    widths: [34, 18, 20, 19, 19, 26], barColumn: 1, editableColumns: [2, 5],
    numberFormats: [undefined, usd, usd, usd, usd],
    rows: screeningBenchmark.points.map(({ label, value }, index) => {
      const n = selectionFirstDataRow + index;
      const price = `IF(ISBLANK(C${n}),B${n},C${n})`;
      const annual = {
        formula: `IFERROR(IF(AND(IF(ISBLANK(C${n}),ISNUMBER(B${n}),ISNUMBER(C${n})),${price}>=0,ROUND(${price},2)=${price}),ROUND(${price}*12,2),"Check price"),"Check price")`,
        result: twelveScreeningPayments(value),
      };
      const gap = {
        formula: `IFERROR(IF(ISNUMBER(D${n}),ROUND(D${n}-${baseline},2),"Check price"),"Check price")`,
        result: screeningPriceGap(value),
      };
      return [label, value, null, annual, gap, null];
    }),
  };
}

export function screeningPricesWorkbook(): SelectionWorkbook {
  return {
    title: 'New York · Monthly screening offers',
    subtitle: screeningBenchmark.scope,
    sheets: [screeningPricesSheet(), screeningBillingSheet(), {
      name: 'Sources', title: 'Check the monthly price before comparing',
      description: screeningBenchmark.note,
      columns: ['Original source', 'Offer seen at checkout', 'Checked on'],
      widths: [60, 45, 28], editableColumns: [1, 2],
      rows: screeningBenchmark.sources.map(({ title, url }) => [{ text: title, hyperlink: url }, null, null]),
    }],
  };
}
