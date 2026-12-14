import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { selectionFirstDataRow, summaryFirstDataRow, type SelectionSheet } from '../../lib/selectionWorkbook.ts';
import { marketSignals } from './marketSignals/index.ts';
import { cityPilotMeasures } from './cityPilotMeasures.ts';

const count = 'General';
const ratio = '#,##0.00';
const tests = ['A', 'B', 'A repeat', 'B repeat'];

function conversionFormula(row: number) {
  const reached = 'C' + row;
  const acted = 'D' + row;
  const counts = `${reached}:${acted}`;
  const invalid = `OR(COUNT(${counts})<>2,${reached}<=0,${acted}<0,${acted}>${reached},` +
    `${reached}<>INT(${reached}),${acted}<>INT(${acted}))`;
  return { formula: `IFERROR(IF(COUNTBLANK(${counts}),"",IF(${invalid},"Check counts",${acted}/${reached})),"Check counts")` };
}

// Volume is independent of conversion. A single paid booking can cover several seats or nights.
function volumeFormula(row: number, perHundred: boolean) {
  const base = 'C' + row;
  const volume = 'F' + row;
  const invalid = `OR(COUNT(${base},${volume})<>2,${base}<=0,${base}<>INT(${base}),${volume}<0,${volume}<>INT(${volume}))`;
  return { formula: `IFERROR(IF(OR(${base}="",${volume}=""),"",IF(${invalid},"Check counts",${volume}/${base}${perHundred ? '*100' : ''})),"Check counts")` };
}

function contribution(row: number) {
  const sales = 'H' + row;
  const costs = 'I' + row;
  const input = sales + ':' + costs;
  return { formula: `IFERROR(IF(COUNTBLANK(${input}),"",IF(OR(COUNT(${input})<>2,${costs}<0),"Check amounts",${sales}-${costs})),"Check amounts")` };
}

function contributionRate(row: number, hourly: boolean) {
  const total = 'J' + row;
  const base = (hourly ? 'K' : 'C') + row;
  const error = hourly ? 'Check hours' : 'Check count';
  const invalid = `OR(NOT(ISNUMBER(${base})),${base}<=0${hourly ? '' : `,${base}<>INT(${base})`})`;
  return { formula: `IFERROR(IF(OR(${total}="",${base}=""),"",IF(NOT(ISNUMBER(${total})),"Check amounts",IF(${invalid},"${error}",${total}/${base}))),"${error}")` };
}

// Pool the counts for completed runs, preserving the A/B assignment after a sort.
// SUMPRODUCT with separate arguments treats text in incomplete runs as zero.
function pooledRuns(columns: string[], hourly: boolean, perHundred: boolean) {
  const first = selectionFirstDataRow;
  const last = first + tests.length - 1;
  const range = (col: string) => `$${col}$${first}:$${col}$${last}`;
  const valid = ['E', 'G', 'J', hourly ? 'L' : 'K'].map(col => `--ISNUMBER(${range(col)})`).join(',');
  return {
    title: 'Compare A and B',
    description: 'Includes complete runs only. Enter counts, receipts and costs' + (hourly ? ' plus guide hours' : '') +
      '. Use zero for no sales. Each rate uses the combined totals, so a larger run carries more weight.',
    columns: ['Test', 'Complete runs', ...columns.slice(2, -1), 'Next step'],
    rows: ['A', 'B'].map((label, i) => {
      const row = summaryFirstDataRow(tests.length) + i;
      const group = `--(LEFT(${range('A')},1)="${label}")`;
      const matches = `${group},${valid}`;
      const started = ['C', 'D', 'F', 'H', 'I', ...(hourly ? ['K'] : [])]
        .map(col => `(${range(col)}<>"")`).join('+');
      const incomplete = `SUMPRODUCT(${group},--((${started})>0))>B${row}`;
      const total = (col: string) => ({
        formula: `IFERROR(IF(B${row}=0,"",SUMPRODUCT(${matches},${range(col)})),"Check inputs")`,
      });
      return [
        label, { formula: `SUMPRODUCT(${matches})` }, total('C'), total('D'), conversionFormula(row),
        total('F'), volumeFormula(row, perHundred), total('H'), total('I'), contribution(row),
        ...(hourly ? [total('K')] : []), contributionRate(row, hourly),
        { formula: `IFERROR(IF(${incomplete},"Check open rows",IF(B${row}=0,"Complete a run",IF(B${row}=1,"Try a repeat","Review both runs"))),"Check inputs")` },
      ];
    }),
  };
}

export function pilotResultSheet(city: ReleasedCityId, name = 'Opportunity'): SelectionSheet {
  const { opportunity, focus } = marketSignals[city];
  const { reached, converted, quantity, unit, setup, currency } = cityPilotMeasures[city];
  const hourly = city === 'toronto' || city === 'berlin';
  const perHundred = city === 'auckland';
  const amount = ['KRW', 'JPY', 'VND'].includes(currency) ? '#,##0;[Red](#,##0);0' : '#,##0.00;[Red](#,##0.00);0.00';
  const volumeLabel = perHundred ? 'Paid pickups per 100 offers' : quantity + ' per ' + unit;
  const columns = ['Test', 'Offer or slot', reached, converted, 'Conversion', quantity, volumeLabel,
    'Receipts', 'Direct costs', 'Contribution', ...(hourly ? ['Guide hours'] : []),
    'Contribution per ' + (hourly ? 'guide hour' : unit), 'Notes'];
  return {
    name, title: focus + ' · ' + currency,
    description: opportunity.hypothesis + ' ' + opportunity.test +
      ' Enter totals in gold. Count each ' + unit + ' once for conversion. Use receipts after refunds and subtract direct costs only once.',
    columns, summary: pooledRuns(columns, hourly, perHundred),
    headerHeight: 54,
    widths: [14, 22, 18, 20, 16, 16, 19, 16, 16, 18, ...(hourly ? [15] : []), 19, 25],
    editableColumns: [1, 2, 3, 5, 7, 8, ...(hourly ? [10, 12] : [11])],
    barColumn: 4, barMax: 1,
    numberFormats: [undefined, undefined, count, count, '0.0%', count, ratio, amount, amount, amount,
      ...(hourly ? [ratio] : []), amount],
    rows: tests.map((label, i) => {
      const row = selectionFirstDataRow + i;
      return [label, setup?.[i % 2] ?? null, null, null, conversionFormula(row), null, volumeFormula(row, perHundred),
        null, null, contribution(row), ...(hourly ? [null] : []), contributionRate(row, hourly), null];
    }),
  };
}
