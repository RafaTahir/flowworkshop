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

// Keep the seven source columns close to the printable width of landscape A4.
const sampleWidths = [14, 16, 22, 43, 22, 14, 21];

function sampleLines(text: string, width: number) {
  const available = width - 3; // Leave room for the cell indent and padding.
  return text.split(/\r?\n/).reduce((count, paragraph) => {
    let used = 0;
    let lines = 1;
    for (const word of paragraph.match(/\S+/g) ?? []) {
      const length = word.replace(/[\u3000-\u9fff\uac00-\ud7af]/g, 'xx').length;
      if (used && used + 1 + length > available) {
        used = 0;
        lines++;
      }
      used += (used ? 1 : 0) + length;
      while (used > available) {
        used -= available;
        lines++;
      }
    }
    return count + lines;
  }, 0);
}

function formatSample(page: Sheet, ids: readonly ReleasedCityId[]) {
  page.pageSetup.margins = { left: .32, right: .32, top: .35, bottom: .45, header: .15, footer: .2 };
  page.pageSetup.horizontalCentered = true;
  page.pageSetup.printArea = 'A1:G' + page.rowCount;
  page.headerFooter.oddFooter = '&LFlow    /    ' + ids.map(cityName).join('   ·   ') + '&R&P / &N';
  page.getCell('A1').font = { ...page.getCell('A1').font, size: 18 };
  page.getRow(1).height = 34;
  page.getRow(2).height = 28;
  page.getRow(3).height = 3;
  for (let column = 1; column <= sampleWidths.length; column++) page.getCell(3, column).fill = fill('C8AD75');
  page.getRow(4).height = 28;
  for (let index = 5; index <= page.rowCount; index++) {
    const row = page.getRow(index);
    let lines = 1;
    row.eachCell((cell, column) => {
      lines = Math.max(lines, sampleLines(cell.text, sampleWidths[column - 1]));
      cell.alignment = { ...cell.alignment, vertical: 'middle' };
      if (column === 1 || column === 3) cell.font = { ...cell.font, bold: true };
      if (column === 1) cell.fill = fill(cell.text === cityName(ids[0]) ? 'E0EEE5' : 'E4ECF2');
    });
    row.height = Math.min(400, lines * 15 + 15);
  }
}

export function addEvidence(book: ExcelJS.Workbook, ids: readonly ReleasedCityId[], sample: boolean) {
  const page = sheet(book, sample ? 'Sample evidence' : 'Market evidence',
    sample ? 'A sample of the evidence sheet. Open a source to check the finding and its geographic scope.' : 'Filter by city or topic. Each source occupies a separate row so every citation can be opened directly.',
    ['City', 'Topic', 'Finding', 'Evidence', 'Geography', 'Period', 'Open source'],
    sample ? sampleWidths : [20, 18, 40, 78, 40, 30, 50]);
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
  if (sample) formatSample(page, ids);
}

export async function buildWorkbookSample(first: ReleasedCityId = 'new-york', second: ReleasedCityId = 'london') {
  const book = await createWorkbook(first, second);
  const title = (id: ReleasedCityId) => id === 'new-york' ? 'New York' : cityName(id);
  book.title = `Flow · ${title(first)} and ${title(second)} sample`;
  addEvidence(book, [first, second], true);
  return new Uint8Array(await book.xlsx.writeBuffer());
}
