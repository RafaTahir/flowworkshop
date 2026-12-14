import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { selectionFirstDataRow, type SelectionSheet, type WorkbookValue } from '../../lib/selectionWorkbook.ts';
import { basketItemIncluded, basketPeriod, basketTotal, groceryBaskets } from './marketSignals/groceryBaskets.ts';

const amount = '#,##0.00;[Red](#,##0.00);0.00';

function checkedPrice(cell: string) {
  return `IF(AND(ISNUMBER(${cell}),${cell}>=0),${cell},"Check price")`;
}

// A local quote replaces the listed figure for this line only. Empty cells keep the reference price.
export function groceryBasketSheet(id: ReleasedCityId): SelectionSheet | undefined {
  const basket = groceryBaskets[id];
  if (!basket) return;
  const first = selectionFirstDataRow;
  const last = first + basket.items.length - 1;
  const rows: WorkbookValue[][] = basket.items.map((item, i) => {
    const { product, unit, price, url } = item;
    const row = first + i;
    const line = {
      formula: `IFERROR(IF(ISBLANK(D${row}),${checkedPrice('C' + row)},${checkedPrice('D' + row)}),"Check price")`,
      result: price,
    };
    return [
      { text: product, hyperlink: url }, unit, price, null,
      basketItemIncluded(item, 0) ? line : 0, basketItemIncluded(item, 1) ? { ...line } : 0, null,
    ];
  });
  const total = (column: 'E' | 'F') => {
    const ref = column + first + ':' + column + last;
    const result = basketTotal(basket, column === 'E' ? 0 : 1);
    return {
      formula: `IFERROR(IF(AND(COUNT(${ref})=${basket.items.length},MIN(${ref})>=0),SUM(${ref}),"Check prices"),"Check prices")`,
      result,
    };
  };
  rows.push(['Basket total', basket.currency, null, null, total('E'), total('F'), null]);
  return {
    name: basket.city + ' basket', title: basket.store + ' · ' + basket.currency,
    description: basketPeriod + '. ' + basket.detail + ' Enter a local quote in gold or leave it blank to use the listed amount. Select an item to check the source.',
    columns: ['Item and source', 'Unit', 'Listed price', 'Your price', ...basket.labels, 'Shop and date'],
    widths: [30, 22, 18, 18, 24, 26, 26], headerHeight: 42,
    numberFormats: [undefined, undefined, amount, amount, amount, amount], editableColumns: [3, 6],
    barColumn: 2, hasTotalRow: true, rows,
  };
}
