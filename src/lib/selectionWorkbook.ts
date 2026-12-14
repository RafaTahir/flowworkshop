import type { FillPattern, Worksheet } from 'exceljs';
import { downloadFile } from './downloadText.ts';

export type WorkbookValue = string | number | null | { formula: string; result?: number | string } | { text: string; hyperlink: string };
export type SelectionSheet = {
  name: string;
  title?: string;
  description?: string;
  columns: string[];
  rows: WorkbookValue[][];
  /** Keep the final total out of sortable observations and their data bars. */
  hasTotalRow?: boolean;
  barColumn?: number;
  barMax?: number;
  editableColumns?: number[];
  /** Require non-negative whole counts in input cells of these zero-based columns. */
  wholeCountColumns?: number[];
  choices?: Record<number, readonly string[]>;
  widths?: number[];
  headerHeight?: number;
  minimumRowHeight?: number;
  /** For a compact worksheet whose summary must print beside the observations. */
  singlePage?: boolean;
  /** A read-only summary below the filter. It can show a rate separate from the editable data above. */
  summary?: {
    title: string; description: string; columns: string[]; rows: WorkbookValue[][];
    barColumn?: number; numberFormats?: (string | undefined)[];
  };
  numberFormats?: (string | undefined)[];
  /** Format a row of comparable measures after the leftmost label. */
  measureFormats?: (string | undefined)[];
  /** Zero-based rows with rates on the same fixed 0–100% scale. */
  rateRows?: number[];
};
export type SelectionWorkbook = { title: string; subtitle: string; sheets: SelectionSheet[]; customizeUrl?: string };
export const selectionFirstDataRow = 6;
export const summaryFirstDataRow = (inputRows: number) => selectionFirstDataRow + inputRows + 4;

const colors = { ink: 'FF17382E', gold: 'FFB29250', pale: 'FFF6F2E8', mint: 'FFE3F0E5', paper: 'FFFFFDF7', input: 'FFFFF1CC', link: 'FF21624F' };
const fill = (argb: string): FillPattern => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });

function displayed(value: WorkbookValue | undefined) {
  if (value == null) return '';
  if (typeof value !== 'object') return String(value);
  return 'text' in value ? value.text : String(value.result ?? '');
}

// Excel wraps at word boundaries, then starts a fresh line after each explicit
// break. Counting characters across those breaks can clip the last line in print.
function wrappedLines(value: WorkbookValue | undefined, width: number) {
  const capacity = Math.max(8, Math.floor(width * .82 - 2));
  return displayed(value).split('\n').reduce((sum, paragraph) => {
    let used = 0;
    let lines = 1;
    for (const word of paragraph.split(/\s+/)) {
      if (used && used + 1 + word.length > capacity) {
        lines++;
        used = 0;
      }
      const length = used + (used ? 1 : 0) + word.length;
      const extra = Math.max(0, Math.ceil(length / capacity) - 1);
      lines += extra;
      used = length - extra * capacity;
    }
    return sum + lines;
  }, 0);
}

function rateBar(priority: number, argb: string) {
  return {
    type: 'dataBar' as const, priority, gradient: false, minLength: 0, maxLength: 100,
    color: { argb }, cfvo: [{ type: 'num' as const, value: 0 }, { type: 'num' as const, value: 1 }],
  };
}

function renderSummary(sheet: Worksheet, data: SelectionSheet, headerHeight: number) {
  if (!data.summary) return;
  const { columns, title, description, rows } = data.summary;
  const barColumn = data.summary.barColumn ?? data.barColumn;
  const formats = data.summary.numberFormats ?? data.numberFormats;
  const start = summaryFirstDataRow(data.rows.length);
  for (const [i, line] of [title, description].entries()) {
    const row = sheet.getRow(start - 3 + i);
    sheet.mergeCells(row.number, 1, row.number, columns.length);
    const cell = row.getCell(1);
    cell.value = line;
    cell.fill = fill(i ? colors.pale : colors.ink);
    cell.font = { name: 'Aptos', size: i ? 11 : 15, bold: !i, color: { argb: i ? colors.ink : 'FFFFFFFF' } };
    cell.alignment = { vertical: 'middle', wrapText: true, indent: 1 };
    row.height = i ? Math.max(42, 9 + 15 * wrappedLines(line, data.widths?.reduce((a, b) => a + b, 0) ?? 120)) : 34;
  }
  const heading = sheet.getRow(start - 1);
  heading.height = headerHeight;
  heading.values = columns;
  heading.eachCell((cell, index) => { cell.style = sheet.getCell(5, index).style; });
  rows.forEach((values, i) => {
    const row = sheet.getRow(start + i);
    row.height = 42;
    row.values = values;
    row.eachCell((cell, column) => {
      const isRate = column - 1 === barColumn;
      cell.font = { name: 'Aptos', size: isRate ? 13 : 11, bold: column < 3 || isRate, color: { argb: colors.ink } };
      cell.fill = fill(i % 2 ? colors.pale : colors.mint);
      cell.alignment = { vertical: 'middle', wrapText: true, indent: 1 };
      const format = formats?.[column - 1];
      if (format) cell.numFmt = format;
    });
  });
  if (barColumn !== undefined) {
    const col = sheet.getColumn(barColumn + 1).letter;
    sheet.addConditionalFormatting({
      ref: col + start + ':' + col + (start + rows.length - 1),
      rules: [rateBar(2, 'FF88C8AD')],
    });
  }
}

export async function buildSelectionWorkbook(report: SelectionWorkbook) {
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Flow';
  workbook.title = report.title;
  workbook.subject = report.subtitle;
  workbook.calcProperties.fullCalcOnLoad = true;

  for (const data of report.sheets) {
    const sheet = workbook.addWorksheet(data.name, {
      properties: { tabColor: { argb: data.barColumn === undefined ? colors.gold : colors.ink } },
      views: [{ state: 'frozen', ySplit: selectionFirstDataRow - 1, showGridLines: false }],
      pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: data.singlePage ? 1 : 0, printTitlesRow: '5:5' },
    });
    const widths = data.columns.map((label, index) => data.widths?.[index] ??
      Math.max(16, Math.min(54, Math.max(label.length, ...data.rows.slice(0, 300).map(row => displayed(row[index]).length)) + 4)));
    widths.forEach((width, i) => { sheet.getColumn(i + 1).width = width; });
    const totalWidth = widths.reduce((a, b) => a + b, 0);
    const bands = [report.title, data.title || data.name, data.description || report.subtitle];
    bands.forEach((line, index) => {
      const row = sheet.getRow(index + 1);
      const customize = index === 0 && widths.length > 1 && report.customizeUrl;
      const end = customize ? widths.length - 1 : widths.length;
      if (end > 1) sheet.mergeCells(row.number, 1, row.number, end);
      const cell = row.getCell(1);
      cell.value = line;
      cell.fill = fill(index === 0 ? colors.ink : colors.pale);
      cell.font = { name: 'Aptos', size: index === 1 ? 17 : 11, bold: index < 2, color: { argb: index === 0 ? 'FFFFFFFF' : colors.ink } };
      cell.alignment = { vertical: 'middle', wrapText: true, indent: 1 };
      const lineWidth = customize ? totalWidth - widths[end] : totalWidth;
      row.height = Math.max(index === 1 ? 33 : 26, Math.ceil(line.length / Math.max(8, lineWidth * .8)) * 17 + 10);
      if (customize) {
        const link = row.getCell(widths.length);
        link.value = { text: 'Customize in Flow', hyperlink: customize };
        link.fill = fill(colors.link);
        link.font = { name: 'Aptos', size: 11, bold: true, underline: true, color: { argb: 'FFFFFFFF' } };
        link.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      }
    });
    sheet.getRow(4).height = 6;
    const header = sheet.getRow(5);
    header.values = data.columns;
    header.height = data.headerHeight ?? 32;
    header.eachCell(cell => {
      cell.font = { name: 'Aptos', size: 10, color: { argb: 'FFFFFFFF' }, bold: true };
      cell.fill = fill(colors.ink);
      cell.alignment = { vertical: 'middle', wrapText: true, indent: 1 };
      cell.border = { bottom: { style: 'medium', color: { argb: colors.gold } } };
    });
    data.rows.forEach((values, index) => {
      const total = data.hasTotalRow && index === data.rows.length - 1;
      // Desktop Excel expands the filter on open if the total touches the data.
      if (total) sheet.getRow(selectionFirstDataRow + index).height = 7;
      const row = sheet.getRow(selectionFirstDataRow + index + (total ? 1 : 0));
      let lines = 1;
      data.columns.forEach((_, column) => {
        const cell = row.getCell(column + 1);
        const value = values[column] ?? null;
        const url = typeof value === 'string' && /^https?:\/\/\S+$/.test(value);
        cell.value = url ? { text: value as string, hyperlink: value as string } : value;
        const link = cell.type === ExcelJS.ValueType.Hyperlink ||
          (value != null && typeof value === 'object' && 'formula' in value && value.formula.startsWith('HYPERLINK("#'));
        const editable = !total && data.editableColumns?.includes(column) && !(value && typeof value === 'object');
        const choices = data.choices?.[column];
        if (editable && choices?.length) {
          cell.dataValidation = {
            type: 'list', formulae: ['"' + choices.join(',') + '"'], allowBlank: true,
            showErrorMessage: true, errorTitle: 'Choose a listed option', error: choices.join(' · '),
          };
        } else if (editable && data.wholeCountColumns?.includes(column)) {
          cell.dataValidation = {
            type: 'whole', operator: 'greaterThanOrEqual', formulae: [0], allowBlank: true,
            showErrorMessage: true, errorStyle: 'stop', errorTitle: 'Check the count',
            error: 'Enter a whole number of zero or more. Leave unused columns blank.',
          };
        }
        cell.font = { name: 'Aptos', size: 11, bold: total || column === data.barColumn, underline: link, color: { argb: link ? colors.link : editable ? 'FF245580' : colors.ink } };
        cell.fill = fill(total ? colors.mint : editable ? colors.input : index % 2 ? colors.pale : colors.paper);
        cell.alignment = { vertical: 'middle', wrapText: true, indent: 1 };
        cell.border = { bottom: { style: 'hair', color: { argb: 'FFD4DCCE' } } };
        const format = (column > 0 && !total ? data.measureFormats?.[index] : undefined) ?? data.numberFormats?.[column];
        if (format) cell.numFmt = format;
        lines = Math.max(lines, wrappedLines(value, widths[column]));
      });
      row.height = Math.min(409, Math.max(data.minimumRowHeight ?? 26, lines * 15 + 9));
    });
    const last = selectionFirstDataRow + data.rows.length - 1 - (data.hasTotalRow ? 1 : 0);
    if (last >= selectionFirstDataRow) {
      if (data.rateRows?.length) {
        // Keep rate bars on their specific measures. Dollar costs have no percentage scale.
        for (const [index, rateRow] of data.rateRows.entries()) {
          const row = selectionFirstDataRow + rateRow;
          sheet.addConditionalFormatting({
            ref: 'B' + row + ':' + sheet.getColumn(widths.length).letter + row,
            rules: [rateBar(index + 1, 'FFA9D8BF')],
          });
        }
      } else {
        sheet.autoFilter = { from: { row: 5, column: 1 }, to: { row: last, column: widths.length } };
      }
      if (data.barColumn !== undefined) {
        const col = sheet.getColumn(data.barColumn + 1).letter;
        const numbers = data.rows.map(r => r[data.barColumn!]).filter((x): x is number => typeof x === 'number');
        const rule = {
          // Solid bars let ExcelJS write explicit bounds. Excel's legacy default draws a bar even at zero.
          type: 'dataBar' as const, priority: 1, color: { argb: 'FFA9D8BF' }, gradient: false, minLength: 0, maxLength: 100,
          cfvo: [numbers.some(n => n < 0) ? { type: 'min' as const } : { type: 'num' as const, value: 0 },
            data.barMax !== undefined ? { type: 'num' as const, value: data.barMax } : { type: 'max' as const }],
        };
        sheet.addConditionalFormatting({ ref: col + selectionFirstDataRow + ':' + col + last, rules: [rule] });
      }
    }
    if (data.summary) renderSummary(sheet, data, header.height);
  }
  return new Uint8Array(await workbook.xlsx.writeBuffer());
}

export async function downloadSelectionWorkbook(filename: string, report: SelectionWorkbook) {
  const bytes = await buildSelectionWorkbook(report);
  downloadFile(filename, new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}
