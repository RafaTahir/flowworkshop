import { selectionFirstDataRow, type SelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import { dividendPurification } from './dividendPurification.ts';
import { defaultShares, exampleLimit, historicalPayments, paymentRates, type ExampleShares } from './historicalPayments.ts';

const dollars = '"$"#,##0.00';
const perShare = '"$"0.0000';

function total(checks: string, calculation: string, amount: number) {
  return {
    formula: `IFERROR(IF(AND(${checks}),ROUND(${calculation},2),"Check inputs"),"Check inputs")`,
    result: Number(amount.toFixed(2)),
  };
}

export function historicalPaymentsWorkbook(shares: ExampleShares = defaultShares): SelectionWorkbook {
  const payments = historicalPayments(shares);
  const { heading, description, examples } = dividendPurification;
  return {
    title: heading,
    subtitle: exampleLimit,
    sheets: [{
      name: 'Examples',
      title: 'Two ways to calculate the purification amount · USD',
      description: 'Enter whole shares in gold, including zero. HLAL uses a dollar amount per share. SPUS applies a percentage to all three dividends before rounding. Only the totals round to cents. ' + exampleLimit,
      columns: ['Fund', 'Payment dates', 'Eligible shares', 'Payments', 'Dividend per share per payment', 'Purification per share', 'Quarterly factor', 'Gross dividend', 'Purification amount'],
      widths: [12, 24, 15, 14, 18, 18, 15, 19, 19], headerHeight: 50,
      editableColumns: [2], wholeCountColumns: [2],
      numberFormats: [undefined, undefined, '#,##0', '0', perShare, perShare, '0.00%', dollars, dollars],
      rows: payments.map(({ fund, gross, amount }, index) => {
        const n = selectionFirstDataRow + index;
        const { period } = examples.find(example => example.fund === fund)!;
        const hlal = fund === 'HLAL';
        const count = hlal ? 1 : paymentRates.spusPayments;
        const dividend = hlal ? paymentRates.hlalDividend : paymentRates.spusDividend;
        const rate = hlal ? paymentRates.hlalPerShare : paymentRates.spusPercent / 100;
        const rateCell = (hlal ? 'F' : 'G') + n;
        // Keep every reference on its own row when sorted. Only the share count can vary in a historical example.
        const valid = `A${n}="${fund}",B${n}="${period}",COUNT(C${n}:E${n})=3,C${n}>=0,INT(C${n})=C${n},D${n}=${count},E${n}=${dividend}`;
        const grossFormula = `C${n}*D${n}*E${n}`;
        const amountFormula = hlal ? `C${n}*F${n}` : `${grossFormula}*G${n}`;
        return [
          fund, period, shares, count, dividend, hlal ? rate : '—', hlal ? '—' : rate,
          total(valid, grossFormula, gross),
          total(`${valid},ISNUMBER(${rateCell}),${rateCell}=${rate}`, amountFormula, amount),
        ];
      }),
    }, {
      name: 'Sources',
      title: 'Issuer figures, payment history and responsibilities',
      description: description + ' Select a source to open the original record.',
      columns: ['Fund', 'Payment dates', 'Who handles purification', 'Open source'],
      widths: [35, 28, 43, 42],
      rows: examples.flatMap(example => example.sources.map(source => [
        example.title, example.period, example.responsibility, { text: source.title, hyperlink: source.url },
      ])),
    }],
  };
}
