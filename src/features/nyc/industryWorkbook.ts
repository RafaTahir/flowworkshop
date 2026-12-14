import { selectionFirstDataRow, type SelectionSheet, type SelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import { boroughGeography } from './boroughAtlasRoute.ts';
import { NYC_BDS_FLAGS } from './businessDynamics.ts';
import { NYC_QCEW_PERIOD, type NYCSectorBrief } from './index.ts';
import { jobsTrendCurrentLabel, jobsTrendPriorLabel } from './jobsTrend.ts';
import { NYC_NES_METHOD_SOURCES, NYC_NES_NOISE, NYC_NES_SOURCE, NYC_NES_YEAR } from './nonemployer.ts';
import { industryMeasures, type IndustryMeasure } from './sectorNames.ts';
import { NYC_SOURCES, type NYCSource } from './sources.ts';

const count = '#,##0';
const signed = '+#,##0;-#,##0;0';
const dollars = '"$"#,##0';
const first = selectionFirstDataRow;
const last = first + boroughGeography.length - 1;
const totalRow = last + 2; // The workbook inserts a gap below the sortable range.
const jobStatus = { withheld: 'Withheld', absent: 'No published row', incomplete: 'Incomplete government data' };
type Source = Pick<NYCSource, 'title' | 'publisher' | 'url' | 'scope'>;

// Keep incomplete columns unavailable even if someone types over a withheld cell.
function total(column: string, value: number | null) {
  if (value === null) return 'Incomplete';
  const range = column + first + ':' + column + last;
  const valid = `AND(COUNT(${range})=${boroughGeography.length},MIN(${range})>=0,SUMPRODUCT(--(MOD(${range},1)<>0))=0)`;
  return { formula: `IFERROR(IF(${valid},SUM(${range}),"Incomplete"),"Incomplete")`, result: value };
}

// The first two measures always occupy B and C. Calculate the city ratio from totals,
// never by adding percentages or averaging the five borough ratios.
function calculate(row: number, b: number | null, c: number | null, kind: 'ratio' | 'change' | 'percent' | 'net') {
  if (b === null || c === null) return 'Unavailable';
  const left = 'B' + row, right = 'C' + row;
  const valid = `AND(COUNT(${left}:${right})=2,MIN(${left}:${right})>=0,MOD(${left},1)=0,MOD(${right},1)=0)`;
  const divide = kind === 'ratio' || kind === 'percent';
  const delta = kind === 'net' ? left + '-' + right : right + '-' + left;
  const dividend = kind === 'ratio' ? right : '(' + delta + ')';
  const expression = divide ? `IF(${left}=0,"Zero base",${dividend}/${left})` : delta;
  const difference = kind === 'net' ? b - c : c - b;
  const result = !divide ? difference : b === 0 ? 'Zero base' : (kind === 'ratio' ? c : difference) / b;
  return { formula: `IFERROR(IF(${valid},${expression},"Unavailable"),"Unavailable")`, result };
}

function selectedData(brief: NYCSectorBrief, measure: IndustryMeasure): { sheet: SelectionSheet; sources: readonly Source[] } {
  const common = { name: 'Boroughs', title: industryMeasures[measure], hasTotalRow: true, headerHeight: 40 };
  switch (measure) {
    case 'employers': {
      const { establishments, jobs, annualWages } = brief.totals;
      return {
        sheet: {
          ...common, description: `BLS QCEW · ${brief.cohort} · ${NYC_QCEW_PERIOD} for locations and jobs. Wages cover the full year in current USD. A business can have several locations. Borough averages may be rounded.`,
          columns: ['Borough', 'Locations', 'Payroll jobs', 'Annual wages (USD)', 'Jobs per location', 'Your notes'],
          widths: [22, 23, 23, 27, 22, 38], editableColumns: [5], barColumn: 1,
          numberFormats: [undefined, count, count, dollars, '#,##0.0'],
          rows: [
            ...brief.rows.map((row, i) => {
              const missing = row.status === 'partly withheld' ? 'Withheld' : 'No published row';
              return [row.borough.name, row.establishments ?? 'No published row', row.jobs ?? missing, row.annualWages ?? missing,
                calculate(first + i, row.establishments, row.jobs, 'ratio'), null];
            }),
            ['Five boroughs', total('B', establishments), total('C', jobs), total('D', annualWages),
              calculate(totalRow, establishments, jobs, 'ratio'), null],
          ],
        },
        sources: [
          ...brief.rows.map(({ borough, url }) => ({
            title: borough.county + ' · 2025 annual CSV', publisher: NYC_SOURCES.qcew.publisher, url,
            scope: borough.name + ' · ' + brief.cohort + ' · NAICS ' + brief.code + '. Annual average establishments and jobs, and total annual wages.',
          })),
          NYC_SOURCES.qcew, NYC_SOURCES.qcewDisclosure, NYC_SOURCES.blsRights,
        ],
      };
    }
    case 'jobsTrend': {
      const { rows, totals, sources } = brief.jobsTrend;
      const changes = (row: number, prior: number | null, current: number | null) => [
        calculate(row, prior, current, 'change'), calculate(row, prior, current, 'percent'),
      ];
      return {
        sheet: {
          ...common, description: `BLS QCEW · ${brief.cohort} · ${jobsTrendCurrentLabel} is preliminary. Flow compares reported June payroll jobs using ${jobsTrendPriorLabel} as the base. BLS adjusts its published growth rates for county reclassifications.`,
          columns: ['Borough', jobsTrendPriorLabel, jobsTrendCurrentLabel + ' (preliminary)', 'Job change', 'Change (%)', 'Your notes'],
          widths: [22, 25, 26, 20, 21, 40], editableColumns: [5], barColumn: 2,
          numberFormats: [undefined, count, count, signed, '+0.00%;-0.00%;0.00%'],
          rows: [
            ...rows.map(({ borough, prior, current }, i) => [
              borough, typeof prior === 'number' ? prior : jobStatus[prior], typeof current === 'number' ? current : jobStatus[current],
              ...changes(first + i, typeof prior === 'number' ? prior : null, typeof current === 'number' ? current : null), null,
            ]),
            ['Five boroughs', total('B', totals.prior), total('C', totals.current), ...changes(totalRow, totals.prior, totals.current), null],
          ],
        },
        sources: [...sources, NYC_SOURCES.qcewDisclosure, NYC_SOURCES.blsRights],
      };
    }
    case 'nonemployers': {
      const { rows, scope, totals } = brief.nonemployer;
      const { establishments, annualReceiptsUsd } = totals;
      const outside = rows.every(row => row.status === 'outside scope');
      return {
        sheet: {
          ...common, description: `U.S. Census Bureau · ${NYC_NES_YEAR} · Annual receipts are revenue before expenses in current USD. Census adjusts receipts for privacy. The noise flag describes the size of that adjustment. ${scope ?? ''}`.trim(),
          columns: ['Borough', 'Businesses', 'Annual receipts (USD)', 'Receipts per business (USD)', 'Receipts noise flag', 'Your notes'],
          widths: [21, 22, 24, 25, 32, 34], editableColumns: [5], barColumn: 1,
          numberFormats: [undefined, count, dollars, dollars],
          rows: [
            ...rows.map((row, i) => {
              const borough = boroughGeography.find(area => area.fips === row.countyFips)!.name;
              if (row.status !== 'published') {
                const reason = row.status === 'outside scope' ? 'Outside scope' : 'No published row';
                return [borough, reason, reason, 'Unavailable', 'Unavailable', null];
              }
              return [borough, row.establishments, row.annualReceiptsUsd,
                calculate(first + i, row.establishments, row.annualReceiptsUsd, 'ratio'),
                row.receiptsNoise + ' · ' + NYC_NES_NOISE[row.receiptsNoise], null];
            }),
            ['Five boroughs', outside ? 'Outside scope' : total('B', establishments), outside ? 'Outside scope' : total('C', annualReceiptsUsd),
              calculate(totalRow, establishments, annualReceiptsUsd, 'ratio'), null, null],
          ],
        },
        sources: [NYC_NES_SOURCE, ...NYC_NES_METHOD_SOURCES],
      };
    }
    case 'openings': {
      const { status, scope, period, notes, rows, totals, sources } = brief.businessDynamics;
      const outside = status === 'outside scope';
      const level = (value: number | null, flag: keyof typeof NYC_BDS_FLAGS | null) =>
        outside ? 'Outside scope' : value ?? (flag ? flag + ' · ' + NYC_BDS_FLAGS[flag] : 'Unavailable');
      return {
        sheet: {
          ...common, description: `U.S. Census Bureau · ${period} · Employer locations. ${notes[0]} Net equals openings minus closings. ${scope}`,
          columns: ['Borough', 'Openings', 'Closings', 'Net openings', 'Your notes'],
          widths: [22, 32, 32, 22, 40], editableColumns: [4], barColumn: 1,
          numberFormats: [undefined, count, count, signed],
          rows: [
            ...rows.map((row, i) => [row.borough.name, level(row.openings, row.openingFlag), level(row.closings, row.closingFlag),
              calculate(first + i, row.openings, row.closings, 'net'), null]),
            ['Five boroughs', outside ? 'Outside scope' : total('B', totals.openings), outside ? 'Outside scope' : total('C', totals.closings),
              calculate(totalRow, totals.openings, totals.closings, 'net'), null],
          ],
        },
        sources: [...sources, NYC_SOURCES.censusRights],
      };
    }
  }
}

export function industryWorkbook(brief: NYCSectorBrief, measure: IndustryMeasure): SelectionWorkbook {
  const { sheet, sources } = selectedData(brief, measure);
  return {
    title: 'New York City · NAICS ' + brief.code + ' · ' + brief.title,
    subtitle: industryMeasures[measure],
    sheets: [sheet, {
      name: 'Sources', title: industryMeasures[measure] + ' · Sources and coverage',
      description: 'Open a source to check the figures. Flow calculates each total only when all five boroughs have published values for that measure. Brooklyn uses Kings County, Manhattan uses New York County and Staten Island uses Richmond County.',
      columns: ['Original source', 'Publisher', 'Scope and methods', 'Your notes'],
      widths: [46, 30, 67, 32], editableColumns: [3],
      rows: sources.map(source => [{ text: source.title, hyperlink: source.url }, source.publisher, source.scope, null]),
    }],
  };
}
