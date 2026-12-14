import type ExcelJS from 'exceljs';
import type { ReleasedCityId } from '../src/data/cityReleases.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { addEvidence, buildWorkbookSample as sampleBytes, cityName, createWorkbook, fill, line, sheet } from '../src/features/commerce/workbookEvidence.ts';

const resultPaper = 'EEF3F7';
const leadingResult = { background: 'D3E7F5', foreground: '153F63' };
const checkResult = { background: 'FCEACC', foreground: '744515' };
const lossResult = { background: 'F8DEDE', foreground: '792529' };
type Sheet = ExcelJS.Worksheet;

function numeric(cell: ExcelJS.Cell, type: 'whole' | 'decimal', min: number, max: number) {
  cell.dataValidation = { type, operator: 'between', allowBlank: true, formulae: [min, max], showErrorMessage: true, errorStyle: 'stop', errorTitle: 'Check this entry', error: `Enter a number from ${min} to ${max}.` };
}

function resultRow(row: ExcelJS.Row, lastColumn: number) {
  for (let column = 1; column <= lastColumn; column++) {
    const cell = row.getCell(column);
    cell.fill = fill(resultPaper);
    cell.font = { ...cell.font, bold: true };
    cell.border = { top: { style: 'thin', color: { argb: 'FFC7D4DE' } } };
    cell.alignment = { ...cell.alignment, vertical: 'middle', horizontal: column === 1 ? 'left' : 'center' };
  }
}

function markResult(page: Sheet, ref: string, formula: string, color: typeof leadingResult, priority: number) {
  page.addConditionalFormatting({
    ref,
    rules: [{
      type: 'expression',
      priority,
      formulae: [formula],
      style: { fill: fill(color.background), font: { bold: true, color: { argb: 'FF' + color.foreground } } },
    }],
  });
}

export async function buildMarketWorkbook(first: ReleasedCityId, second: ReleasedCityId): Promise<Buffer> {
  const book = await createWorkbook(first, second);
  const ids = [first, second] as const;
  const a = cityName(first), b = cityName(second);
  book.title = `${a} and ${b} · Market Decision Workbook`;
  const score = sheet(book, 'Decision scorecard',
    `Compare ${a} and ${b}. Enter your own scores from 1–5 (higher is better) in green cells. Weights must total 100%. The result reflects your judgments.`,
    ['Criterion', 'Weight', a, b, 'What would justify this score?'], [32, 15, 23, 23, 72]);
  const criteria = [
    ['Customer demand', .30, 'How often do prospective customers buy a comparable offer?'],
    ['Competitive opening', .20, 'Which customer need remains underserved by the named competitors?'],
    ['Regulatory feasibility', .20, 'Which permissions or operating constraints have you confirmed?'],
    ['Customer access', .15, 'How easily can you reach the first customers in this catchment?'],
    ['Pilot economics', .15, 'Can your expected revenue cover the costs in the Pilot budget sheet?'],
  ] as const;
  for (const [criterion, weight, question] of criteria) {
    const row = line(score, [criterion, weight, null, null, question], [2, 3, 4]);
    row.getCell(2).numFmt = '0.###%';
    numeric(row.getCell(2), 'decimal', 0, 1);
    for (const n of [3, 4]) numeric(row.getCell(n), 'whole', 1, 5);
  }
  const weighted = (col: string) => ({
    formula: `IF(OR(COUNT(${col}5:${col}9)<>5,ABS(SUM(B5:B9)-1)>0.00001),"",SUMPRODUCT(B5:B9,${col}5:${col}9))`,
    result: '',
  });
  const total = line(score, ['Weighted score / 5', { formula: 'SUM(B5:B9)', result: 1 }, weighted('C'), weighted('D'),
    'Amber flags a weight total other than 100%. Blue marks the higher score when both are complete. Review the evidence before deciding.']);
  resultRow(total, 4);
  total.getCell(2).numFmt = '0.00##%';
  total.getCell(3).numFmt = total.getCell(4).numFmt = '0.00';
  markResult(score, 'B10', 'ABS(B10-1)>0.00001', checkResult, 1);
  markResult(score, 'C10:D10', 'IF(COUNT($C$10:$D$10)<>2,FALSE,ROUND(C10,2)>ROUND(MIN($C$10:$D$10),2))', leadingResult, 2);
  line(score, ['Decision and rationale', null, null, null, null], [5]);
  line(score, ['Next owner and review date', null, null, null, null], [5]);
  addEvidence(book, ids, false);
  const budget = sheet(book, 'Pilot budget', 'Use one currency for both cities and note it beside your inputs. Green cells are editable. Totals appear once every required input is filled.',
    ['Input or result', a, b, 'Notes and assumptions'], [38, 26, 26, 68]);
  for (const [label, note] of [
    ['Currency', 'Use the same currency in both columns.'], ['Trial units sold', 'Expected number of paid orders.'],
    ['Price per unit', 'Expected receipts per order before costs.'], ['Variable cost per unit', 'Include fulfillment and payment fees.'],
    ['Fixed pilot costs', 'Include setup, local permissions and promotion. Use zero when none applies.'],
  ]) {
    const row = line(budget, [label, null, null, note], [2, 3, 4]);
    if (row.number > 5) for (const i of [2, 3]) numeric(row.getCell(i), row.number === 6 ? 'whole' : 'decimal', 0, 1000000000);
  }
  for (const [label, formula, note] of [
    ['Pilot contribution after costs', (c: string) => `IF(COUNT(${c}6:${c}9)=4,${c}6*(${c}7-${c}8)-${c}9,"")`, 'Projected receipts less variable and fixed costs. Red marks a projected loss.'],
    ['Break-even units', (c: string) => `IF(COUNT(${c}7:${c}9)<>3,"",IF(${c}7<=${c}8,"No positive margin",ROUNDUP(${c}9/(${c}7-${c}8),0)))`, 'Amber flags a non-positive unit margin or required orders above projected sales.'],
  ] as const) {
    const row = line(budget, [label, { formula: formula('B'), result: '' }, { formula: formula('C'), result: '' }, note]);
    resultRow(row, 3);
    row.getCell(2).numFmt = row.getCell(3).numFmt = row.number === 10 ? '#,##0.00;(#,##0.00);0.00' : '#,##0';
  }
  markResult(budget, 'B10:C10', 'AND(ISNUMBER(B10),B10<0)', lossResult, 1);
  markResult(budget, 'B11:C11', 'OR(B11="No positive margin",AND(ISNUMBER(B11),ISNUMBER(B6),B11>B6))', checkResult, 2);
  const plan = sheet(book, '90-day pilot', 'Choose an owner and a measurable success threshold before the trial. Record observed results at the end of each phase.',
    ['City', 'By day', 'Milestone', 'Local action', 'Outcome to record', 'Owner', 'Target or result'], [20, 12, 34, 65, 52, 22, 35]);
  for (const id of ids) for (const phase of cityHubContent[id].phases) {
    line(plan, [cityName(id), phase.day, phase.title, phase.action, phase.outcome, null, null], [6, 7]);
  }
  return Buffer.from(await book.xlsx.writeBuffer());
}

export async function buildWorkbookSample(first?: ReleasedCityId, second?: ReleasedCityId): Promise<Buffer> {
  return Buffer.from(await sampleBytes(first, second));
}
