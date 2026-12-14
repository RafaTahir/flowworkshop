import { selectionFirstDataRow, type SelectionSheet, type WorkbookValue } from '../../lib/selectionWorkbook.ts';
import { breakfastForFour, sydneyBreakfast, sydneyBuffets } from './marketSignals/sydneyBreakfast.ts';

const ages = ['Both under 12', 'One under 12, one 12–16', 'Both 12–16'];
const amount = '#,##0.00;[Red](#,##0.00);0.00';

export function sydneyBreakfastSheet(): SelectionSheet {
  const rows: WorkbookValue[][] = [];
  for (const older of [0, 1, 2] as const) {
    for (const hotel of sydneyBuffets) {
      const n = selectionFirstDataRow + rows.length;
      const quotes = 'F' + n + ':G' + n;
      // Only include the older-child rate when this family needs it. A blank rate is not a zero quote.
      const rates = older ? `C${n}:D${n}` : `C${n}`;
      const total = `2*C${n}` + (older ? `+${older}*D${n}` : '');
      const buffet = {
        formula: `IFERROR(IF(AND(COUNT(${rates})=${older ? 2 : 1},MIN(${rates})>=0),${total},"Check rates"),"Check rates")`,
        result: breakfastForFour(hotel, older),
      };
      const savings = {
        formula: `IF(NOT(ISNUMBER(E${n})),"Check rates",IFERROR(IF(COUNTBLANK(${quotes}),"",IF(OR(COUNT(${quotes})<>2,MIN(${quotes})<0),"Check quotes",ROUND(F${n}+E${n}-G${n},2))),"Check quotes"))`,
      };
      rows.push([
        { text: hotel.name, hyperlink: hotel.source.url }, ages[older], hotel.adult, hotel.child12to16,
        buffet, null, null, savings, null,
      ]);
    }
  }
  return {
    name: 'Family breakfast', title: 'Is breakfast worth adding? · AUD',
    description: sydneyBreakfast.period + '. Two parents and two children. Under-12s eat free with parents. Excludes barista coffee and discounts. Enter matching one-night quotes in gold. Savings = room only + buffet for four − package. A negative amount means buying separately costs less.',
    columns: ['Hotel and rates', 'Children’s ages', 'Adult buffet', 'Age 12–16 buffet', 'Buffet for four', 'Room only', 'Room + breakfast for four', 'Package savings', 'Date and terms'],
    widths: [28, 24, 15, 16, 17, 16, 20, 17, 25], headerHeight: 44,
    numberFormats: [undefined, undefined, amount, amount, amount, amount, amount, amount],
    editableColumns: [5, 6, 8], barColumn: 4, rows,
  };
}
