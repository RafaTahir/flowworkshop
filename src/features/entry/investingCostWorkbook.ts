import { downloadSelectionWorkbook, selectionFirstDataRow, type SelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import { annualCostsCheckedOn } from './investingAnnualCosts.ts';
import { screeningPriceCheck } from '../nyc/screeningPlans.ts';
import { halalSh } from '../nyc/halalSh.ts';
import { pennyPro } from '../nyc/pennyPro.ts';
import { investingFilters, type AnnualBalance, type InvestingFilter } from './investingFilters.ts';
import { annualComparisonFor, annualCostNote, annualFeeHeading } from './investingResearchData.ts';

function feeShare(cell: string, fee: number | null | undefined, balance: AnnualBalance) {
  return {
    formula: `IFERROR(IF(ISBLANK(${cell}),"",IF(AND(ISNUMBER(${cell}),${cell}>=0),${cell}/${balance},"Check fee")),"Check fee")`,
    result: fee == null ? '' : fee / balance,
  };
}

export function investingCostWorkbook(filter: InvestingFilter, balance: AnnualBalance): SelectionWorkbook {
  const costs = annualComparisonFor(filter, balance);
  const updates = [pennyPro, halalSh].filter(product => costs.some(row => row.name === product.name))
    .map(product => product.name + ' checked ' + product.checkedOn + '.');
  if (costs.some(row => row.kind === 'screening')) updates.push('Zoya and Musaffa monthly prices checked ' + screeningPriceCheck + '.');
  const usd = '"$"#,##0.00';
  const title = 'New York investing · ' + investingFilters[filter] + ' · ' + annualFeeHeading(balance);
  return {
    title,
    subtitle: annualCostNote,
    sheets: [{
      name: 'Annual costs',
      description: 'Edit the gold cells to test annual fees in USD. Each percentage uses the selected balance. The second fee is the upper end of a range or a different billing option, as shown in the guide.',
      columns: ['Product', 'Pricing', 'Guide amount', 'Fee (USD)', '% of balance', 'Second fee (USD)', '% of balance (second)', 'Your notes'],
      widths: [31, 17, 25, 17, 18, 18, 20, 32],
      editableColumns: [3, 5, 7],
      barColumn: 3,
      numberFormats: [undefined, undefined, undefined, usd, '0.00%', usd, '0.00%'],
      rows: costs.map((cost, index) => {
        const row = selectionFirstDataRow + index;
        return [
          cost.name, cost.proposed ? 'Proposed' : cost.secondFeeKind === 'listings' ? 'Apple / web' : 'Published', cost.amount,
          cost.feeUsd, feeShare('D' + row, cost.feeUsd, balance),
          cost.secondFeeUsd ?? null, feeShare('F' + row, cost.secondFeeUsd, balance), null,
        ];
      }),
    }, {
      name: 'Assumptions',
      columns: ['Product', 'Service', 'Guide amount', 'How the guide calculated the fee'],
      widths: [35, 24, 26, 86],
      rows: costs.map(cost => [cost.name, investingFilters[cost.kind], cost.amount, cost.basis]),
    }, {
      name: 'Sources',
      description: ['Sources checked ' + annualCostsCheckedOn + '.', ...updates, 'Select a source to open it.'].join(' '),
      columns: ['Product', 'Source'],
      widths: [38, 86],
      rows: costs.flatMap(cost => [cost.source, ...(cost.references ?? [])].map(source => [
        cost.name, { text: source.title, hyperlink: source.url },
      ])),
    }],
  };
}

export function downloadInvestingCosts(filter: InvestingFilter, balance: AnnualBalance) {
  const filename = 'flow-nyc-investing-' + filter + '-' + balance + '-annual-costs.xlsx';
  return downloadSelectionWorkbook(filename, investingCostWorkbook(filter, balance));
}
