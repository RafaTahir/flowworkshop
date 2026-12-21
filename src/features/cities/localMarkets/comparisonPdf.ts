import { jsPDF } from 'jspdf';
import { releasedCities, type ReleasedCityId } from '../../../data/cityReleases.ts';
import { boldReportFont, regularReportFont } from '../../../lib/reportPdfFont.ts';
import {
  localBars, localNumber, localSources, markets, nearbyNote, nearbyPeriod, nearbySeries, nearbySource,
  observations, topics, type LocalSeries,
} from './data.ts';

const navy = '#132030', slate = '#405261', teal = '#0D514C', mint = '#C7EBDD';
const rule = '#D8E2E0', paper = '#F3F7F5';
const shades = ['#147068', '#995E17'];
const margin = 17, right = 210 - margin, width = right - margin, column = 83;
const number = (n: number) => String(n).padStart(2, '0');
const printable = (text: string) => text.normalize('NFC').replace(/[\u2010-\u2015]/g, '-');

export async function comparisonPdf(
  city: ReleasedCityId, first: number, second: number, url: string,
): Promise<Uint8Array> {
  const location = releasedCities.find(item => item.id === city);
  const data = markets[city];
  const pair = [first, second];
  if (!location || first === second || pair.some(i => !Number.isInteger(i) || !data.places[i])) {
    throw new RangeError('Choose two different locations in one city.');
  }
  const name = location.name;
  const places = pair.map(i => data.places[i]);
  const title = name + ' · ' + places.map(p => p[0]).join(' and ');
  const measures = observations(data);
  const sources = localSources(city);
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true, putOnlyUsedFonts: true });
  doc.addFileToVFS('FlowPdf-Regular.ttf', regularReportFont);
  doc.addFont('FlowPdf-Regular.ttf', 'Flow PDF Sans', 'normal');
  doc.addFileToVFS('FlowPdf-Bold.ttf', boldReportFont);
  doc.addFont('FlowPdf-Bold.ttf', 'Flow PDF Sans', 'bold');
  doc.setProperties({ title, subject: 'Neighbourhood comparison', author: 'Flow', creator: 'Flow' });

  function font(size: number, color: string, bold = false) {
    doc.setFont('Flow PDF Sans', bold ? 'bold' : 'normal');
    doc.setTextColor(color);
    doc.setFontSize(size);
  }

  function fill(x: number, y: number, w: number, h: number, color: string) {
    doc.setFillColor(color);
    doc.rect(x, y, w, h, 'F');
  }

  function lines(text: string, w = width): string[] {
    return doc.splitTextToSize(printable(text), w);
  }

  function rightText(text: string, x: number, y: number) {
    doc.text(printable(text), x, y, { align: 'right' });
  }

  function heading(page: number) {
    fill(0, 0, 210, page === 1 ? 37 : 23, navy);
    font(15, '#FFFFFF', true);
    doc.text('flow.', margin, 14);
    font(9, mint, true);
    rightText(page === 1 ? 'NEIGHBOURHOOD COMPARISON' : name + '   /   Neighbourhoods', right, 14);
    if (page === 1) {
      font(26, '#FFFFFF', true);
      doc.text(name, margin, 30);
    }

    places.forEach(([label, lat, lng, scope], side) => {
      const x = margin + side * (width - column);
      const y = page === 1 ? 51 : 34;
      fill(x, y - 4, 3.4, 4, shades[side]);
      font(page === 1 ? 16 : 12, navy, true);
      doc.text(printable(label), x + 6, y);
      if (page !== 1) return;
      font(9.5, slate);
      doc.text(lines(scope, column), x, y + 7, { lineHeightFactor: 1.28 });
      font(8, shades[side], true);
      const latText = Math.abs(lat).toFixed(4) + (lat < 0 ? ' S' : ' N');
      const lngText = Math.abs(lng).toFixed(4) + (lng < 0 ? ' W' : ' E');
      doc.text('PIN   ' + latText + '   /   ' + lngText, x, y + 19);
    });
  }

  // Use the exact same domain as the interactive comparison, including locations
  // outside the pair. A missing observation never draws a zero-length bar.
  function values(series: LocalSeries, top: number, compact = false) {
    const { bars, zero } = localBars(series);
    pair.forEach((index, side) => {
      const x = margin + side * (width - column);
      const bar = bars[index];
      const value = bar ? localNumber(series.values[index]) : 'Unavailable';
      font(bar ? (compact ? 13 : 16) : 10, bar ? shades[side] : slate, true);
      doc.text(value, x, top);
      const labelWidth = doc.getTextWidth(value);
      const qualifier = series.qualifiers?.[index];
      if (qualifier) {
        font(8.5, slate);
        const details = lines(qualifier, column - labelWidth - 3);
        details.forEach((line, i) => rightText(line, x + column, top - (details.length - i - 1) * 3.6));
      }
      if (!bar) return;
      const y = top + 2.6;
      fill(x, y, column, 2.9, '#E4EBE9');
      if (bar.width) fill(x + bar.left * column / 100, y, bar.width * column / 100, 2.9, shades[side]);
      fill(x + zero * column / 100 - .16, y - .7, .32, 4.3, navy);
    });
  }

  function references(links: readonly (readonly [string, string])[], y: number) {
    const ids = links.map(([, href]) => number(sources.findIndex(s => s.url === href) + 1));
    font(8.3, teal, true);
    const label = (ids.length > 1 ? 'Sources ' : 'Source ') + ids.join(', ');
    rightText(label, right, y);
    const w = doc.getTextWidth(label);
    fill(right - w, y + .8, w, .15, teal);
    return { x: right - w, y: y - 3.5, w };
  }

  const citations: { page: number; x: number; y: number; w: number }[] = [];
  function measure(series: LocalSeries, i: number, top: number, compact: boolean) {
    const topic = topics[i]?.[1] ?? 'Local context';
    fill(margin, top, width, .22, rule);
    font(8.5, teal, true);
    doc.text(topic.toUpperCase(), margin, top + 6);
    citations.push({ page: doc.getNumberOfPages(), ...references(series.sources, top + 6) });
    font(compact ? 12 : 14, navy, true);
    doc.text(series.label, margin, top + 13);
    font(8.8, slate);
    rightText(series.unit + '  ·  ' + series.period, right, top + 13);
    const baseline = top + (compact ? 21 : 25);
    values(series, baseline, compact);
    font(compact ? 8.8 : 9.5, slate);
    const note = lines(series.note);
    const leading = compact ? 3.9 : 4.5;
    const firstLine = baseline + (compact ? 11 : 13);
    note.forEach((s, j) => doc.text(s, margin, firstLine + j * leading));
    return firstLine + (note.length - 1) * leading + 5;
  }

  heading(1);
  font(9.1, slate);
  doc.text(lines('Each row uses one scale across all ' + data.places.length +
    ' locations in this guide. The dark tick marks zero. Unavailable means no comparable figure was reported. Check dates and coverage before comparing.'), margin, 79);
  const firstPage = measures.slice(0, measures.length > 5 ? 4 : 3);
  let y = 90;
  firstPage.forEach((series, i) => {
    const compact = firstPage.length > 3;
    y = measure(series, i, y, compact) + (compact ? 2 : 9);
  });

  function nextPage() {
    doc.addPage();
    heading(doc.getNumberOfPages());
    return 41;
  }

  y = nextPage();
  for (let i = firstPage.length; i < measures.length; i++) {
    if (y > 228) y = nextPage();
    y = measure(measures[i], i, y, true);
  }
  if (y > 182) y = nextPage();
  const dense = y > 45;
  const row = dense ? 12.5 : 17;
  fill(margin, y, width, .22, rule);
  font(15, navy, true);
  doc.text('Businesses within 350 m', margin, y + 9);
  citations.push({ page: doc.getNumberOfPages(), ...references([nearbySource], y + 8) });
  font(9, slate);
  doc.text('Mapped listings  ·  ' + nearbyPeriod, margin, y + 15);
  y += 21;
  for (const series of nearbySeries(city)) {
    font(9.5, navy, true);
    doc.text(series.label, margin, y + 4);
    const { bars } = localBars(series);
    pair.forEach((index, side) => {
      const x = margin + 45 + 68 * side;
      const bar = bars[index];
      if (!bar) {
        font(9, slate);
        rightText('Unavailable', x + 63, y + 4);
        return;
      }
      fill(x, y + 1, 49, 3.1, '#E4EBE9');
      if (bar.width) fill(x, y + 1, bar.width * .49, 3.1, shades[side]);
      fill(x - .16, y + .3, .32, 4.5, navy);
      font(11, shades[side], true);
      rightText(localNumber(series.values[index]), x + 63, y + 4);
    });
    y += row;
  }
  font(9, slate);
  const caveats = lines(nearbyNote, width - 10);
  fill(margin, y - 3, width, 6 + caveats.length * 4, paper);
  caveats.forEach((line, i) => doc.text(line, margin + 5, y + 2 + i * 4));
  y += 12 + caveats.length * 4;

  // Lay out whole source pairs before drawing them. Keep the title attached
  // to the first pair and give each chart a jump to the reference list.
  font(9, teal, true);
  const titles = sources.map(s => lines(s.title, column - 10));
  const sourceRows = titles.filter((_, i) => i % 2 === 0)
    .map((a, i) => Math.max(a.length, titles[i * 2 + 1]?.length ?? 0) * 4 + 5);
  if (y + 14 + sourceRows.reduce((sum, h) => sum + h, 0) > 275) y = nextPage();
  const sourcePage = doc.getNumberOfPages();
  const sourceTop = y;
  doc.outline.add(null, 'Neighbourhood comparison', { pageNumber: 1 });
  doc.outline.add(null, 'Sources', { pageNumber: sourcePage });
  font(15, navy, true);
  doc.text('Sources', margin, y + 6);
  font(8.8, slate);
  rightText('Select a title to open the original data.', right, y + 6);
  y += 13;
  for (const [r, height] of sourceRows.entries()) {
    if (y + height > 275) y = nextPage();
    fill(margin, y, width, .22, rule);
    for (const side of [0, 1]) {
      const id = r * 2 + side;
      if (!sources[id]) continue;
      const x = margin + side * (width - column);
      font(8.5, slate);
      doc.text(number(id + 1), x, y + 5.7);
      font(9, teal, true);
      titles[id].forEach((line, j) => doc.text(line, x + 9, y + 5.7 + j * 4));
      doc.link(x, y, column, height, { url: sources[id].url });
    }
    y += height;
  }

  for (const link of citations) {
    doc.setPage(link.page);
    doc.link(link.x, link.y, link.w, 5, { pageNumber: sourcePage, top: sourceTop });
  }
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    fill(margin, 281, width, .2, rule);
    font(8.5, slate);
    doc.text('flow.   /   ' + name, margin, 287);
    rightText(page + ' / ' + pages, right, 287);
    if (/^https?:\/\//i.test(url)) {
      font(9, teal, true);
      const label = 'Open this comparison';
      const w = doc.getTextWidth(label);
      doc.text(label, 105, 287, { align: 'center' });
      fill(105 - w / 2, 288, w, .18, teal);
      doc.link(105 - w / 2, 282, w, 8, { url });
    }
  }
  return new Uint8Array(doc.output('arraybuffer'));
}
