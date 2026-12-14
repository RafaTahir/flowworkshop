import type ExcelJS from 'exceljs';
import { releasedCities, type ReleasedCityId } from '../../data/cityReleases.ts';
import { cityMarketEvidence, marketTopics } from '../cities/evidence/index.ts';
import { readMarketWorkbookPair } from './offer.ts';

const ink = '18392F';
const muted = '456055';
const paper = 'F5F4EF';
const mint = 'E2F2D9';
const white = 'FFFFFF';
type Sheet = ExcelJS.Worksheet;

export function fill(color: string): ExcelJS.Fill {
  return { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + color } };
}

export function sheet(book: ExcelJS.Workbook, name: string, intro: string, headers: string[], widths: number[]) {
  const page = book.addWorksheet(name, {
    views: [{ state: 'frozen', ySplit: 4, showGridLines: false }],
    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  page.columns = widths.map(width => ({ width }));
  for (const [row, value] of [[1, name], [2, intro]] as const) {
    page.mergeCells(row, 1, row, headers.length);
    const cell = page.getCell(row, 1);
    cell.value = value;
    cell.fill = fill(row === 1 ? ink : paper);
    cell.font = { name: 'Calibri', size: row === 1 ? 20 : 11, bold: row === 1, color: { argb: 'FF' + (row === 1 ? white : muted) } };
    cell.alignment = { vertical: 'middle', indent: 1, wrapText: true };
    page.getRow(row).height = row === 1 ? 38 : 36;
  }
  page.getRow(3).height = 8;
  const head = page.getRow(4);
  head.values = headers;
  head.height = 30;
  head.eachCell(cell => {
    cell.fill = fill('35624B');
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { vertical: 'middle', wrapText: true, indent: 1 };
  });
  page.pageSetup.printTitlesRow = '1:4';
  return page;
}

export function line(page: Sheet, values: ExcelJS.CellValue[], inputs: number[] = []) {
  const row = page.addRow(values);
  let lines = 1;
  for (let i = 1; i <= page.columns.length; i++) {
    const cell = row.getCell(i);
    cell.fill = fill(inputs.includes(i) ? mint : row.number % 2 ? white : paper);
    cell.font = { name: 'Calibri', size: 11, color: { argb: 'FF' + ink } };
    cell.alignment = { wrapText: true, vertical: 'top', indent: 1 };
    const value = cell.value;
    const content = typeof value === 'string' ? value : (value && typeof value === 'object' && 'text' in value ? value.text : '');
    const available = Math.max(8, (page.getColumn(i).width ?? 18) - 4);
    lines = Math.max(lines, content.split('\n').reduce((n, part) => n + Math.max(1, Math.ceil(part.length / available)), 0));
    if (cell.hyperlink) cell.font = { ...cell.font, color: { argb: 'FF125D49' }, underline: true };
  }
  row.height = Math.min(350, Math.max(34, (lines + 1) * 16));
  return row;
}

export async function createWorkbook(first: ReleasedCityId, second: ReleasedCityId) {
  if (!readMarketWorkbookPair(first, second)) throw new Error('Choose two different cities.');
  const { default: ExcelJS } = await import('exceljs');
  const book = new ExcelJS.Workbook();
  book.creator = 'Flow';
  book.calcProperties.fullCalcOnLoad = true;
  return book;
}

export function cityName(id: ReleasedCityId) {
  return releasedCities.find(city => city.id === id)!.name;
}

export function addEvidence(book: ExcelJS.Workbook, ids: readonly ReleasedCityId[], sample: boolean) {
  const page = sheet(book, sample ? 'Sample evidence' : 'Market evidence',
    sample ? 'A sample of the evidence sheet. Open a source to check the finding and its geographic scope.' : 'Filter by city or topic. Each source occupies a separate row so every citation can be opened directly.',
    ['City', 'Topic', 'Finding', 'Evidence', 'Geography', 'Period', 'Open source'], [20, 18, 40, 78, 40, 30, 50]);
  for (const id of ids) {
    for (const { key, label } of (sample ? marketTopics.slice(0, 2) : marketTopics)) {
      const entries = cityMarketEvidence[id][key];
      for (const item of (sample ? entries.slice(0, 1) : entries)) {
        for (const source of item.sources) line(page, [
          cityName(id), label, item.title, item.detail, item.scope, item.period, { text: source.title, hyperlink: source.url },
        ]);
      }
    }
  }
  page.autoFilter = { from: 'A4', to: 'G' + page.rowCount };
}

export async function buildWorkbookSample(first: ReleasedCityId = 'new-york', second: ReleasedCityId = 'london') {
  const book = await createWorkbook(first, second);
  const title = (id: ReleasedCityId) => id === 'new-york' ? 'New York' : cityName(id);
  book.title = `Flow · ${title(first)} and ${title(second)} sample`;
  addEvidence(book, [first, second], true);
  return new Uint8Array(await book.xlsx.writeBuffer());
}
