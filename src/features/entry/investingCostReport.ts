import type { TextReport } from '../../lib/textReportPdf.ts';
import { bankAccessNotes, bankingExperience } from '../nyc/bankAccess.ts';
import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { dividendNotes } from '../nyc/dividendReturns.ts';
import { planAssetInfo } from '../nyc/planAssets.ts';
import { halalSh } from '../nyc/halalSh.ts';
import { defaultShares, type ExampleShares } from './historicalPayments.ts';
import { annualFeeShare, type AnnualCostRow } from './investingAnnualCosts.ts';
import { investingFilters, type AnnualBalance, type InvestingFilter } from './investingFilters.ts';
import { annualComparisonFor, annualFeeHeading, investingChecks, investingComparisonText, investingProductsFor, investingReportScope, investingResearchText } from './investingResearchData.ts';

export function investingDocument(filter: InvestingFilter | undefined, balance: AnnualBalance, shares: ExampleShares = defaultShares, borough?: AtlasBoroughId) {
  const { name } = investingReportScope(borough);
  return {
    title: filter ? investingFilters[filter] + ' comparison' : 'Shariah-compliant investing in New York',
    subtitle: name && !filter ? name + ' findings · U.S. services and launch checks' : 'U.S. services and local market evidence',
    lines: filter ? investingComparisonText(filter, balance, borough) : investingResearchText(balance, shares, borough),
    ...investingCostVisuals(filter ?? 'all', balance, !filter, borough),
  };
}

function feeBasis(row: AnnualCostRow) {
  if (row.proposed) return 'Screening price test';
  if (row.secondFeeKind === 'listings') return 'App Store or website';
  if (row.name === halalSh.name) return 'Prepaid or monthly · trial excluded';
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

export function investingCostVisuals(filter: InvestingFilter, balance: AnnualBalance, fullResearch = false, borough?: AtlasBoroughId):
  Pick<TextReport, 'table' | 'chart' | 'contents' | 'compactHeader' | 'headings'> {
  const rows = annualComparisonFor(filter, balance);
  const table = {
    title: 'One year with a $' + balance.toLocaleString('en-US') + ' balance',
    columns: ['Product', 'Annual cost', '% of balance', 'Service or billing'],
    widths: [0.31, 0.25, 0.20, 0.24],
    rows: rows.map(row => [row.name, row.amount, annualFeeShare(row, balance), feeBasis(row)]),
  };

  const contents = [
    { title: table.title, label: 'Cost summary' },
    { title: 'Compare US products — ' + investingFilters[filter], label: 'Products and sources' },
    { title: annualFeeHeading(balance), label: 'Fee calculations' },
  ];
  const headings = [
    ...investingProductsFor(filter).map(product => product.name + ' · ' + investingFilters[product.kind]),
    ...rows.map(row => row.name + ' · ' + row.amount),
  ];
  if (fullResearch) {
    const { demand, groups } = investingReportScope(borough);
    contents.push(
      demand,
      { title: 'What to check before launch', label: 'Launch checks' },
      { title: 'Preview the proposed $5 screening plan', label: '$5 screening plan' },
    );
    headings.push(dividendNotes.title, planAssetInfo.title, bankAccessNotes.title, bankingExperience.title,
      ...groups.flatMap(group => [group.title, ...group.findings.map(finding => finding.title)]),
      ...investingChecks.map(check => check.title));
  }
  const layout = { table, contents, headings, compactHeader: true };
  if (filter === 'all') return layout;
  return {
    ...layout,
    chart: {
      title: 'Cost by option',
      unit: 'USD per year at a constant balance',
      points: rows.flatMap(feePoints),
    },
  };
}
