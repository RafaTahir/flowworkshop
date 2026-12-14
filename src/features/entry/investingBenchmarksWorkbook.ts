import { selectionFirstDataRow, type SelectionSheet, type SelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import { bankAccessNotes, bankAccessReport, bankingExperience } from '../nyc/bankAccess.ts';
import { dividendAreas, dividendCity, dividendNotes, dividendSources } from '../nyc/dividendReturns.ts';
import { halalInvestingInterest, preferenceSources, preferenceStudy, productPreferences, topicShares } from '../nyc/halalInvestingInterest.ts';
import { nycIndexProfile, planAssetInfo, planAssetRows, planAssetSources } from '../nyc/planAssets.ts';
import { NYC_SOURCES } from '../nyc/sources.ts';
import { boroughInvestingPlanPath } from './boroughInvestingRoute.ts';
import { boroughMarketEvidence, cellularSource } from './boroughMarketEvidence.ts';
import { fundHoldings, fundPositions, hlalNetAssets, spusNetAssets } from './fundHoldings.ts';
import { investingBenchmarks, ownershipBenchmark, payingCustomers } from './investingBenchmarks.ts';

function dividendReturnSheet(): SelectionSheet {
  const first = selectionFirstDataRow;
  const last = first + dividendAreas.length - 1;
  const range = (column: string) => `$${column}$${first}:$${column}$${last}`;
  const share = (row: number, data: { returns: number; dividends: number }) => {
    const all = 'B' + row, part = 'C' + row;
    const valid = `AND(A${row}<>"",COUNT(${all}:${part})=2,${all}>0,${part}>=0,${part}<=${all},INT(${all})=${all},INT(${part})=${part})`;
    return { formula: `IFERROR(IF(${valid},${part}/${all},"n.a."),"n.a.")`, result: data.dividends / data.returns };
  };
  // Use every validated borough exactly once, even when the visible rows have been sorted or filtered.
  const complete = [
    `COUNT(${range('D')})=${dividendAreas.length}`,
    ...dividendAreas.map(area => `COUNTIF(${range('A')},"${area.name}")=1`),
  ].join(',');
  const total = (column: 'B' | 'C', result: number) => ({
    formula: `IFERROR(IF(AND(${complete}),SUM(${range(column)}),"n.a."),"n.a.")`, result,
  });
  return {
    name: 'Dividend returns',
    title: dividendNotes.title,
    description: `${dividendNotes.period}. ${dividendNotes.method} ${dividendNotes.scope} Select the source cells to open the IRS workbook. Changes in gold update the shares.`,
    columns: ['Borough', 'All returns', 'Returns with ordinary dividends', 'Share of returns', 'County', 'IRS source cells', 'Your notes'],
    widths: [20, 17, 24, 23, 22, 19, 28], headerHeight: 42,
    barColumn: 3, barMax: 1, hasTotalRow: true,
    editableColumns: [1, 2, 6], wholeCountColumns: [1, 2],
    numberFormats: [undefined, '#,##0', '#,##0', '0.0%'],
    rows: [
      ...dividendAreas.map((area, i) => [
        area.name, area.returns, area.dividends, share(first + i, area), area.county,
        { text: `C${area.sourceRow} and AB${area.sourceRow}`, hyperlink: dividendSources[0].url }, null,
      ]),
      [dividendCity.name, total('B', dividendCity.returns), total('C', dividendCity.dividends),
        share(last + 2, dividendCity), 'All five counties', { text: 'IRS methods', hyperlink: dividendSources[1].url }, null],
    ],
  };
}

function nycFundSheet(): SelectionSheet {
  const { title, period, description, note, positions, topTen, source } = nycIndexProfile;
  const first = selectionFirstDataRow;
  const last = first + positions.length - 1;
  const names = `$A$${first}:$A$${last}`;
  const weights = `$B$${first}:$B$${last}`;
  // The reported top ten include the three positions. Keep that figure outside the filter.
  const ten = `$B$${last + 2}`;
  const three = `SUM(${weights})`;
  const complete = [
    ...positions.map(({ company }) => `COUNTIF(${names},"${company}")=1`),
    `COUNT(${weights})=${positions.length}`, `MIN(${weights})>=0`,
    `COUNT(${ten})=1`, `${ten}<=1`, `${three}<=${ten}`,
  ].join(',');
  const share = (expression: string, percent: number) => ({
    formula: `IFERROR(IF(AND(${complete}),ROUND(${expression},4),"n.a."),"n.a.")`,
    result: Number((percent / 100).toFixed(4)),
  });
  const topThree = positions.reduce((sum, item) => sum + item.percent, 0);
  return {
    name: 'NYC fund profile', title, singlePage: true,
    description: `${period}. ${description} ${note}`,
    columns: ['Three largest positions', 'Share of portfolio', 'Field notes'],
    widths: [36, 34, 55], barColumn: 1, barMax: 1, editableColumns: [2],
    numberFormats: [undefined, '0.00%'], hasTotalRow: true,
    rows: [
      ...positions.map(({ company, percent }) => [company, percent / 100, null]),
      [{ text: 'Top ten · Open NYC profile', hyperlink: source.url }, topTen / 100, 'Includes the three companies above.'],
    ],
    summary: {
      title: 'How concentrated was the portfolio?',
      description: `These groups use the rounded NYC weights from ${period}. See Fund holdings for separate SPUS and HLAL figures dated ${fundHoldings.period.split(' · ')[0]}.`,
      columns: ['Portfolio group', 'Share of portfolio', 'Calculation'],
      rows: [
        ['Three largest', share(three, topThree), 'Sum of the three positions above'],
        ['Next seven', share(`${ten}-${three}`, topTen - topThree), 'Top ten less the three largest'],
        ['Outside the top ten', share(`1-${ten}`, 100 - topTen), 'Full portfolio less the top ten'],
      ],
    },
  };
}

export function investingBenchmarksWorkbook(): SelectionWorkbook {
  const boroughs: SelectionSheet = {
    name: 'NYC boroughs',
    title: 'Local evidence and tests for the five boroughs',
    description: 'Select a borough to open its launch plan. The 2025 ACS estimates the share of all households with only a cellular internet subscription. Approximate 90% margins are in percentage points. Household figures and local programs cannot establish demand for a paid app.',
    columns: ['Borough plan', 'Cellular-only share', '90% margin of error', 'Date and source', 'Local evidence', 'What to test', 'Your notes'],
    widths: [21, 23, 18, 22, 41, 35, 24],
    barColumn: 1, barMax: 1, editableColumns: [6],
    numberFormats: [undefined, '0.0%', '"±"0.0" pp"'],
    rows: boroughMarketEvidence.map(({ id, name, share, margin, period, source, finding, check }) => [
      { text: name, hyperlink: 'https://flowworkshop.vercel.app' + boroughInvestingPlanPath(id) },
      share / 100, margin, { text: period, hyperlink: source.url }, finding, check, null,
    ]),
  };
  const bankAccess: SelectionSheet = {
    name: 'Bank access',
    title: 'Households without a bank account',
    description: bankAccessNotes.scope + ' Change is in percentage points (pp). ' + bankAccessNotes.rounding,
    columns: ['Area', '2021 share', '2023 share', 'Change', 'Households in 2023', 'Your notes'],
    widths: [22, 16, 24, 16, 22, 32],
    barColumn: 2, barMax: 1, editableColumns: [5], hasTotalRow: true,
    numberFormats: [undefined, '0.0%', '0.0%', '+0.0" pp";-0.0" pp";0.0" pp"', '#,##0'],
    rows: [...bankAccessReport.boroughs, bankAccessReport.city].map(({ name, percent2021, percent, households }, index) => {
      // hasTotalRow leaves one empty row between the filter and the published city estimate.
      const row = selectionFirstDataRow + index + (index === bankAccessReport.boroughs.length ? 1 : 0);
      const range = `B${row}:C${row}`;
      const change = {
        formula: `IFERROR(IF(AND(COUNT(${range})=2,MIN(${range})>=0,MAX(${range})<=1),ROUND(100*(C${row}-B${row}),1),"n.a."),"n.a.")`,
        result: Number((percent - percent2021).toFixed(1)),
      };
      return [name, percent2021 / 100, percent / 100, change, households, null];
    }),
  };
  const bankSurvey: SelectionSheet = {
    name: 'US bank survey',
    title: bankingExperience.title,
    description: [bankingExperience.period + '.', bankingExperience.method, bankingExperience.limit].join(' '),
    columns: ['US survey group', 'Weighted share', 'Adults in sample', 'Your notes'],
    widths: [30, 30, 25, 48],
    barColumn: 1, barMax: 1, editableColumns: [3],
    numberFormats: [undefined, '0%', '#,##0'],
    rows: bankingExperience.points.map(({ label, share, sample }) => [label, share / 100, sample, null]),
  };
  const dividends = dividendReturnSheet();
  const profile = nycFundSheet();
  const planAssets: SelectionSheet = {
    name: 'NYC plan assets',
    title: planAssetInfo.title,
    description: [
      planAssetInfo.period + '.', planAssetInfo.scope,
      'Bars show self-directed balances in thousands of US dollars. Each share uses all investments in that plan on that date.',
      planAssetInfo.limit, planAssetInfo.test,
    ].join(' '),
    columns: ['Year (Dec 31)', 'Plan', 'Self-directed brokerage (USD thousands)', 'All plan investments (USD thousands)', 'Self-directed share of plan investments', 'Review notes'],
    widths: [18, 14, 27, 28, 26, 36], headerHeight: 46,
    barColumn: 2, editableColumns: [5],
    numberFormats: ['0', undefined, '#,##0', '#,##0', '0.000%'],
    rows: planAssetRows.map(({ year, plan, selfDirected, investments }, index) => {
      const n = selectionFirstDataRow + index;
      const valid = `AND(A${n}=${year},(B${n}&"")="${plan}",COUNT(C${n}:D${n})=2,C${n}>=0,D${n}>0,C${n}<=D${n})`;
      return [year, plan, selfDirected, investments, {
        formula: `IFERROR(IF(${valid},C${n}/D${n},"n.a."),"n.a.")`,
        result: selfDirected / investments,
      }, null];
    }),
  };
  const holdings: SelectionSheet = {
    name: 'Fund holdings',
    title: fundHoldings.heading,
    description: [
      fundHoldings.period + '.',
      'These historical snapshots of SPUS and HLAL do not describe NYC retirement plans or establish Shariah status.',
      'The percentage is the position’s market value divided by the fund’s total net assets. Select a fund ticker to open its SEC filing.',
    ].join(' '),
    columns: ['Company', 'Fund ticker', 'Equity position (USD)', 'Fund net assets (USD)', 'Share of net assets', 'Field notes'],
    widths: [21, 16, 24, 26, 28, 34], headerHeight: 38,
    barColumn: 4, barMax: 1, editableColumns: [5],
    numberFormats: [undefined, undefined, '"$"#,##0', '"$"#,##0', '0.00%'],
    rows: [],
  };
  for (const { company, spus, hlal } of fundPositions) {
    for (const [ticker, value, assets, source] of [
      ['SPUS', spus, spusNetAssets, fundHoldings.sources[0]],
      ['HLAL', hlal, hlalNetAssets, fundHoldings.sources[1]],
    ] as const) {
      const n = selectionFirstDataRow + holdings.rows.length;
      const valid = `AND(A${n}="${company}",B${n}="${ticker}",COUNT(C${n}:D${n})=2,C${n}>=0,D${n}>0,C${n}<=D${n})`;
      holdings.rows.push([company, { text: ticker, hyperlink: source.url }, value, assets, {
        formula: `IFERROR(IF(${valid},C${n}/D${n},"n.a."),"n.a.")`,
        result: value / assets,
      }, null]);
    }
  }
  const attribution = `Data released July 2, 2026. ${preferenceStudy.credit}`;
  const topics: SelectionSheet = {
    name: 'NY topics',
    title: halalInvestingInterest.title,
    description: `${halalInvestingInterest.scope} · ${halalInvestingInterest.period}. ${preferenceStudy.rounding} Visitors chose to respond. These responses cannot establish NYC demand for a paid app. ${attribution}`,
    columns: ['Topic selected', 'Published share', 'Field notes'],
    widths: [36, 35, 55], editableColumns: [2], barColumn: 1, barMax: 1,
    numberFormats: [undefined, '0%'],
    rows: topicShares.map(({ label, value }) => [label, value / 100, null]),
  };
  const preferences: SelectionSheet = {
    name: 'Product preferences',
    title: 'Investing goals, control, screening and stock picking',
    description: `${halalInvestingInterest.period} · These self-selected US responses are not representative and have no New York breakdown. Each question has its own sample. Answers cannot be paired across questions. ${attribution}`,
    columns: ['Question', 'Answer', 'Responses', 'Sample size', 'Share of answers', 'Field notes'],
    widths: [31, 29, 16, 16, 26, 36], editableColumns: [5], barColumn: 4, barMax: 1,
    numberFormats: [undefined, undefined, '#,##0', '#,##0', '0.0%'],
    rows: [],
  };
  for (const { title, total, points } of productPreferences) {
    for (const { label, value } of points) {
      // Keep the question and sample together when the reader sorts the table.
      const row = selectionFirstDataRow + preferences.rows.length;
      const share = {
        formula: `IFERROR(IF(AND(COUNT(C${row}:D${row})=2,C${row}>=0,D${row}>0,C${row}<=D${row},INT(C${row})=C${row},INT(D${row})=D${row}),C${row}/D${row},"n.a."),"n.a.")`,
        result: value / total,
      };
      preferences.rows.push([title, label, value, total, share, null]);
    }
  }
  const sources: SelectionSheet = {
    name: 'Sources',
    description: `Select a source to open it. ${preferenceStudy.method}`,
    columns: ['Measure', 'Original source'],
    widths: [42, 86],
    rows: [
      ['Cellular-only share', { text: cellularSource.title, hyperlink: cellularSource.url }],
      ['Bank access · NYC DCWP, pp. 1–2', { text: bankAccessReport.title, hyperlink: bankAccessReport.url }],
      ...dividendSources.map(source => [dividends.name, { text: source.title, hyperlink: source.url }]),
      ...planAssetSources.map(source => [planAssets.name, { text: source.title, hyperlink: source.url }]),
      ...fundHoldings.sources.map(source => [holdings.name, { text: source.title, hyperlink: source.url }]),
      [profile.name, { text: nycIndexProfile.source.title, hyperlink: nycIndexProfile.source.url }],
      ...bankingExperience.sources.map(source => [bankSurvey.name, { text: source.title, hyperlink: source.url }]),
      ['90% margin of error', { text: NYC_SOURCES.acsPrecision.title, hyperlink: NYC_SOURCES.acsPrecision.url }],
      ...boroughMarketEvidence.map(({ name, source }) => [name, { text: source.title, hyperlink: source.url }]),
      ...preferenceSources.map(source => ['NY topics and Product preferences', { text: source.title, hyperlink: source.url }]),
    ],
  };
  for (const series of [ownershipBenchmark, payingCustomers]) {
    for (const source of series.sources) {
      sources.rows.push([series.title, { text: source.title, hyperlink: source.url }]);
    }
  }
  const ownership: SelectionSheet = {
    name: 'Household investing',
    title: ownershipBenchmark.title,
    description: ownershipBenchmark.scope + ' · ' + ownershipBenchmark.period + '. ' + ownershipBenchmark.note,
    columns: ['Geography', ownershipBenchmark.unit, 'Your notes'],
    widths: [32, 40, 55], editableColumns: [2], barColumn: 1, barMax: 1,
    numberFormats: [undefined, '0%'],
    rows: ownershipBenchmark.points.map(point => [point.label, point.value / 100, null]),
  };
  const customers: SelectionSheet = {
    name: 'Paying customers',
    title: payingCustomers.title,
    description: payingCustomers.scope + ' · ' + payingCustomers.period + '. ' + payingCustomers.note,
    columns: ['Filing month', payingCustomers.unit, 'Your notes'],
    widths: [31, 39, 57], editableColumns: [2],
    numberFormats: [undefined, '"Over "#,##0'],
    rows: payingCustomers.points.map(point => [point.label, point.value, null]),
  };
  const sheets = investingBenchmarks.map((series): SelectionSheet => {
    for (const source of series.sources) {
      sources.rows.push([series.title, { text: source.title, hyperlink: source.url }]);
    }

    const first = selectionFirstDataRow;
    const last = first + series.points.length - 1;
    return {
      name: series.name,
      title: series.title,
      description: series.scope + ' · ' + series.period + '. ' + series.note,
      columns: ['Year', series.unit, 'Annual change', 'Your notes'],
      widths: [16, 39, 25, 54],
      numberFormats: ['0', series.unit === 'USD' ? '"$"#,##0' : '#,##0', '0.0%'],
      barColumn: 1,
      editableColumns: [3],
      rows: series.points.map(({ label, value }, index) => {
        const row = first + index;
        const year = Number(label);
        const prior = series.points.find(point => Number(point.label) === year - 1);
        // Look up the previous year so the calculation stays valid after sorting.
        const previous = `SUMIF($A$${first}:$A$${last},A${row}-1,$B$${first}:$B$${last})`;
        const change = prior ? {
          formula: `IFERROR(IF(COUNT(B${row}),B${row}/${previous}-1,"n.a."),"n.a.")`,
          result: prior.value ? value / prior.value - 1 : 'n.a.',
        } : null;
        return [year, value, change, null];
      }),
    };
  });
  return {
    title: 'New York investing benchmarks',
    subtitle: 'Borough evidence, website responses, household investments, worldwide customers, Manhattan forum activity and company-wide revenue.',
    sheets: [boroughs, bankAccess, dividends, planAssets, holdings, profile, bankSurvey, topics, preferences, ownership, customers, ...sheets, sources],
  };
}
