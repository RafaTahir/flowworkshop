import type { TextReport } from '../../lib/textReportPdf.ts';
import { annualFeeShare, type AnnualCostRow } from './investingAnnualCosts.ts';
import { investingFilters, type AnnualBalance, type InvestingFilter } from './investingFilters.ts';
import { annualComparisonFor } from './investingResearchData.ts';

function feeBasis(row: AnnualCostRow) {
  if (row.proposed) return 'Screening price test';
  if (row.secondFeeKind === 'listings') return 'App Store or website';
  if (row.secondFeeKind === 'alternative') return 'Prepaid or monthly';
  if (row.secondFeeKind === 'upper') return row.kind === 'screening' ? 'Annual listings' : 'Holdings range';
  return investingFilters[row.kind];
}

function feePoints(row: AnnualCostRow) {
  if (row.feeUsd === null) return [];
  if (row.secondFeeUsd === undefined) return [{ label: row.name, value: row.feeUsd }];
  const [first, second] = row.secondFeeKind === 'listings' ? ['App Store list', 'website']
    : row.secondFeeKind === 'alternative'
    ? ['prepaid', '12 payments']
    : ['low', 'high'];
  return [
    { label: row.name + ' · ' + first, value: row.feeUsd },
    { label: row.name + ' · ' + second, value: row.secondFeeUsd },
  ];
}

export function investingCostVisuals(filter: InvestingFilter, balance: AnnualBalance): Pick<TextReport, 'table' | 'chart'> {
  const rows = annualComparisonFor(filter, balance);
  const table = {
    title: 'One year with a $' + balance.toLocaleString('en-US') + ' balance',
    columns: ['Product', 'Annual cost', '% of balance', 'Service or billing'],
    widths: [0.31, 0.25, 0.20, 0.24],
    rows: rows.map(row => [row.name, row.amount, annualFeeShare(row, balance), feeBasis(row)]),
  };

  // The complete guide fits every service on one page. Plot comparable options within a service.
  if (filter === 'all') return { table };
  return {
    table,
    chart: {
      title: 'Cost by option',
      unit: 'USD per year at a constant balance',
      points: rows.flatMap(feePoints),
    },
  };
}
