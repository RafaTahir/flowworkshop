import { jsPDF } from 'jspdf';
import { drawNoteLines } from './pdfNote.ts';
import { writeBusinessPage, type BusinessBrief } from './reportBusinessPage.ts';
import { boldReportFont, regularReportFont } from './reportPdfFont.ts';

type SourceLink = { title: string; url: string };
export type ReportChapter = { title: string; label: string };
type ChartPoint = { label: string; value: number; displayValue?: string };
type Chart = { title: string; unit: string; points: readonly ChartPoint[]; scaleMax?: number; valueSuffix?: string; insight?: { display: string; label: string; printDisplay?: string } };
type Ink = readonly [number, number, number];

const paper = {
  width: 210,
  height: 297,
  left: 19,
  right: 191,
  bodyWidth: 172,
  top: 28,
  bottom: 273,
};

const ink = {
  navy: [19, 32, 48],
  teal: [20, 112, 104],
  mint: [199, 235, 221],
  darkTeal: [13, 81, 76],
  slate: [64, 82, 97],
  muted: [86, 105, 119],
  cream: [247, 248, 244],
  rule: [216, 226, 224],
  white: [255, 255, 255],
} as const satisfies Record<string, Ink>;

const figures = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 });
const alternateCurrencies: Record<string, string> = { '₹': 'INR', '₱': 'PHP', '₦': 'NGN' };

export function createReportPdf({ title, subtitle, description, compactHeader = false, openingBrief }: {
  title: string;
  subtitle: string;
  description?: string;
  compactHeader?: boolean;
  openingBrief?: BusinessBrief;
}) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true, putOnlyUsedFonts: true });
  doc.addFileToVFS('FlowPdf-Regular.ttf', regularReportFont);
  doc.addFont('FlowPdf-Regular.ttf', 'Flow PDF Sans', 'normal');
  doc.addFileToVFS('FlowPdf-Bold.ttf', boldReportFont);
  doc.addFont('FlowPdf-Bold.ttf', 'Flow PDF Sans', 'bold');
  doc.setFont('Flow PDF Sans', 'normal');
  const regular = doc.getFont().metadata as { characterToGlyph?: (code: number) => number };
  doc.setProperties({
    title,
    subject: subtitle,
    author: 'Flow',
    creator: 'Flow',
  });

  let y = paper.top;
  let activeSection = subtitle;
  let index: { top: number; entries: readonly ReportChapter[]; columns: number } | undefined;
  const targets = new Map<string, { pageNumber: number; top: number }>();
  const businessLinks = new Map<number, SourceLink>();

  function contents(entries: readonly ReportChapter[], layout: 'list' | 'row' = 'list') {
    if (entries.length < 2) return;
    const columns = entries.length > 5 ? 4 : entries.length;
    const rowWidth = (paper.bodyWidth - 2 * (columns - 1)) / columns;
    font(8.5, ink.darkTeal, true);
    const inline = layout === 'row' && entries.length >= 3 && entries.length <= 8 &&
      entries.every(({ label }) => doc.getTextWidth(label) <= rowWidth - 10);
    // The compact grid has no contents heading. Give the worksheet the extra space.
    if (inline && compactHeader && !description) y -= 4;
    const height = inline ? 3.5 + Math.ceil(entries.length / columns) * 10.5 : 11 + Math.ceil(entries.length / 2) * 10.5;
    requireSpace(height + 36);
    index = { top: y, entries, columns: inline ? columns : 2 };
    y += height;
  }

  function drawContents() {
    if (!index) return;
    const { entries, top, columns } = index;
    const inline = columns > 2;
    doc.setPage(1);
    font(9, ink.darkTeal, true);
    if (!inline) doc.text('CONTENTS', paper.left, top);
    const gap = inline ? 2 : 4;
    const width = (paper.bodyWidth - gap * (columns - 1)) / columns;
    entries.forEach(({ title, label }, position) => {
      const destination = targets.get(title);
      if (!destination) throw new Error('Missing report section ' + title);
      const x = paper.left + position % columns * (width + gap);
      const row = top + (inline ? 0 : 3) + Math.floor(position / columns) * 10.5;
      fill(ink.cream, x, row, width, 9);
      fill(ink.teal, x, row, .8, 9);
      font(inline ? 8.5 : 9.5, ink.darkTeal, true);
      doc.text(label, x + 3, row + 5.9);
      font(9, ink.slate);
      doc.text(String(destination.pageNumber), x + width - 3, row + 5.9, { align: 'right' });
      doc.link(x, row, width, 9, { ...destination });
      doc.outline.add(null, label, { pageNumber: destination.pageNumber });
    });
  }

  function font(size: number, color: Ink, bold = false) {
    doc.setFont('Flow PDF Sans', bold ? 'bold' : 'normal');
    doc.setTextColor(...color);
    doc.setFontSize(size);
  }

  function fill(color: Ink, x: number, top: number, width: number, height: number) {
    doc.setFillColor(...color);
    doc.rect(x, top, width, height, 'F');
  }

  function rule(x1: number, y1: number, x2: number, y2: number, color: Ink = ink.rule, width = 0.23) {
    doc.setDrawColor(...color);
    doc.setLineWidth(width);
    doc.line(x1, y1, x2, y2);
  }

  function printableText(text: string) {
    return text.normalize('NFC')
      .replace(/[\u00a0\u202f]/g, ' ')
      .replace(/[\u2010-\u2015]/g, '-')
      .replace(/[₹₱₦]\s*/g, symbol => alternateCurrencies[symbol.trim()] + ' ');
  }

  function supportsText(text: string) {
    return Array.from(printableText(text)).every(char =>
      /[\n\r\t]/.test(char) || !!regular.characterToGlyph?.(char.codePointAt(0)!));
  }

  function wrapped(text: string, width: number): string[] {
    return doc.splitTextToSize(printableText(text), width);
  }

  function beginPage() {
    doc.addPage();
    pageHeader();
  }

  function pageHeader() {
    font(10, ink.navy, true);
    doc.text('flow.', paper.left, 15);
    font(8, ink.slate);
    doc.text(activeSection, paper.right, 15, { align: 'right' });
    rule(paper.left, 20, paper.right, 20);
    y = paper.top;
  }

  function requireSpace(height: number) {
    if (y + height > paper.bottom) beginPage();
  }

  function writeLines(lines: readonly string[], leading: number, resetFont: () => void, gap = 0) {
    for (const line of lines) {
      requireSpace(leading);
      resetFont();
      if (line) doc.text(line, paper.left, y);
      y += leading;
    }
    y += gap;
  }

  function paragraph(text: string) {
    const set = () => font(10.5, ink.navy);
    set();
    const lines = wrapped(text, paper.bodyWidth);
    if (index && lines.length <= 5) requireSpace(lines.length * 5.35);
    writeLines(lines, 5.35, set, 2.5);
  }

  function noteParagraph(text: string) {
    if (supportsText(text)) return paragraph(text);
    drawNoteLines(text, paper.bodyWidth, (image, height) => {
      requireSpace(height);
      if (image) doc.addImage(image, 'PNG', paper.left, y - 4.5, paper.bodyWidth, height, undefined, 'FAST');
      y += height;
    });
    y += 2.5;
  }

  function caption(text: string) {
    const set = () => font(9, ink.slate);
    set();
    writeLines(wrapped(text, paper.bodyWidth), 4.65, set, 2.3);
  }

  function headers() {
    if (compactHeader) {
      font(24, ink.white, true);
      const lines = wrapped(title, paper.bodyWidth);
      const bottom = 36 + (lines.length - 1) * 10;
      fill(ink.navy, 0, 0, paper.width, bottom);
      font(14, ink.white, true);
      doc.text('flow.', paper.left, 12);
      font(10, ink.mint, true);
      doc.text(subtitle, paper.right, 12, { align: 'right' });
      font(24, ink.white, true);
      lines.forEach((line, i) => doc.text(line, paper.left, 27 + 10 * i));
      y = bottom + 10;
      if (description) paragraph(description);
      return;
    }
    font(30, ink.white, true);
    const titleLines = wrapped(title, paper.bodyWidth);
    const titleBottom = 40 + (titleLines.length - 1) * 12;
    font(10, ink.mint, true);
    const subtitleLines = wrapped(subtitle, paper.bodyWidth);
    const coverBottom = titleBottom + 25 + (subtitleLines.length - 1) * 4.7;
    fill(ink.navy, 0, 0, paper.width, coverBottom);
    fill(ink.mint, paper.left, titleBottom + 10, 31, 0.9);
    font(16, ink.white, true);
    doc.text('flow.', paper.left, 19);
    font(30, ink.white, true);
    titleLines.forEach((line, index) => doc.text(line, paper.left, 40 + index * 12));
    font(10, ink.mint, true);
    subtitleLines.forEach((line, index) => doc.text(line, paper.left, titleBottom + 18 + index * 4.7));
    y = coverBottom + 11;
    if (description) paragraph(description);
  }

  function section(heading: string, description?: string, keepWith = 0) {
    const chapter = index?.entries.find(entry => entry.title === heading);
    activeSection = chapter?.label ?? heading;
    requireSpace(25 + keepWith);
    if (chapter) targets.set(heading, { pageNumber: doc.getNumberOfPages(), top: Math.max(0, y - 5) });
    y += 4;
    rule(paper.left, y - 2, paper.right, y - 2);
    fill(ink.teal, paper.left, y - 2.5, 14, 0.9);
    y += 7.5;
    const set = () => font(22, ink.navy, true);
    set();
    writeLines(wrapped(heading, paper.bodyWidth), 8.5, set, 2);
    if (description) caption(description);
  }

  function heading(text: string, keepWith = 0) {
    requireSpace(18 + keepWith);
    const set = () => font(13, ink.darkTeal, true);
    set();
    writeLines(wrapped(text, paper.bodyWidth), 6.3, set, 1.5);
  }

  function milestone(step: { day: number; title: string; action: string; outcome: string }, url: string) {
    actionCard({ ...step, badge: 'Day ' + step.day, link: 'Checklist' }, url);
  }

  function actionCard(step: { badge: string; link: string; title: string; action: string; outcome: string }, url: string) {
    const left = paper.left + 34;
    const width = paper.right - left - 3;
    font(12, ink.navy, true);
    const titles = wrapped(step.title, width);
    font(10, ink.navy);
    const actions = wrapped(step.action, width);
    font(9.5, ink.darkTeal, true);
    const outcomes = wrapped(step.outcome, width);
    const height = 10 + titles.length * 5.6 + actions.length * 4.65 + outcomes.length * 4.7;
    requireSpace(height);
    const top = y - 3;
    fill(ink.cream, paper.left, top, paper.bodyWidth, height);
    fill(ink.navy, paper.left, top, 29, height);
    fill(ink.teal, paper.left, top, 1.2, height);
    const center = paper.left + 15;
    font(12, ink.white, true);
    doc.text(step.badge, center, top + height / 2 - 1, { align: 'center' });
    font(8, ink.mint, true);
    doc.text(step.link, center, top + height / 2 + 4, { align: 'center' });
    const half = doc.getTextWidth(step.link) / 2;
    rule(center - half, top + height / 2 + 5, center + half, top + height / 2 + 5, ink.mint, .17);
    doc.link(paper.left, top, 29, height, { url });
    let lineY = top + 7;
    function draw(lines: string[], leading: number) {
      for (const line of lines) {
        doc.text(line, left, lineY);
        lineY += leading;
      }
    }
    font(12, ink.navy, true);
    draw(titles, 5.6);
    font(10, ink.navy);
    draw(actions, 4.65);
    lineY += 1;
    font(9.5, ink.darkTeal, true);
    draw(outcomes, 4.7);
    y += height + 3;
  }

  function pairedLinks(sources: readonly SourceLink[], label: string, gapBefore = 0) {
    const urls = sources.filter(({ url }) => /^https?:\/\//i.test(url));
    if (!urls.length) return;
    const gap = 6;
    const width = (paper.bodyWidth - gap) / 2;
    y += gapBefore;
    heading(label, 7);
    for (let i = 0; i < urls.length; i += 2) {
      font(9.3, ink.darkTeal, true);
      const row = urls.slice(i, i + 2).map(link => ({ ...link, lines: wrapped(link.title, width) }));
      const height = Math.max(...row.map(link => link.lines.length)) * 4.35 + 1.5;
      requireSpace(height);
      font(9.3, ink.darkTeal, true);
      row.forEach(({ url, lines }, col) => {
        const x = paper.left + col * (width + gap);
        lines.forEach((line, n) => {
          const top = y + 4.35 * n;
          doc.textWithLink(line, x, top, { url });
          rule(x, top + 0.7, x + doc.getTextWidth(line), top + 0.7, ink.teal, 0.16);
        });
      });
      y += height;
    }
  }

  function links(sources: readonly SourceLink[], label: string | false = 'Sources', format: 'full' | 'title' = 'full') {
    const urls = sources.filter(({ url }) => /^https?:\/\//i.test(url));
    if (!urls.length) return;
    if (label) heading(label);
    for (const { title: sourceTitle, url } of urls) {
      font(9.3, ink.darkTeal, true);
      const lines = wrapped(sourceTitle, paper.bodyWidth);
      font(8.0, ink.slate);
      const urlLines = format === 'full' ? wrapped(url, paper.bodyWidth) : [];
      requireSpace((lines.length + urlLines.length) * 4.35 + 2);
      font(9.3, ink.darkTeal, true);
      for (const line of lines) {
        doc.textWithLink(line, paper.left, y, { url });
        if (format === 'title') rule(paper.left, y + 0.7, paper.left + doc.getTextWidth(line), y + 0.7, ink.teal, 0.16);
        y += 4.35;
      }
      font(8.0, ink.slate);
      for (const line of urlLines) {
        doc.textWithLink(line, paper.left, y, { url });
        y += 4.35;
      }
      y += 2;
    }
    if (format === 'title') y += 4;
  }

  // Keep a source title and its scope together, even near the bottom of a directory page.
  function sourceEntry({ title: label, url, scope }: SourceLink & { scope: string }) {
    if (!/^https?:\/\//i.test(url)) return;
    font(9.3, ink.darkTeal, true);
    const lines = wrapped(label, paper.bodyWidth);
    font(9, ink.slate);
    requireSpace(lines.length * 4.35 + wrapped(scope, paper.bodyWidth).length * 4.65 + 3);
    font(9.3, ink.darkTeal, true);
    for (const line of lines) {
      doc.textWithLink(line, paper.left, y, { url });
      rule(paper.left, y + 0.7, paper.left + doc.getTextWidth(line), y + 0.7, ink.teal, 0.16);
      y += 4.35;
    }
    y += 0.8;
    caption(scope);
    y += 1.2;
  }

  function table(
    headers: readonly string[],
    rows: readonly (readonly (string | number)[])[],
    widths = headers.map(() => 1 / headers.length) as readonly number[],
  ) {
    if (!headers.length || !rows.length) return;
    const totalWidth = widths.reduce((sum, width) => sum + width, 0);
    const columns = widths.map(width => paper.bodyWidth * width / totalWidth);
    const rowLeading = 4.6;
    const maxLines = 34;
    function layout(values: readonly (string | number)[], isHeader = false) {
      font(9, isHeader ? ink.white : ink.navy, isHeader);
      return columns.map((width, index) => wrapped(String(values[index] ?? ''), width - 7));
    }
    function draw(lines: string[][], row: number, isHeader: boolean) {
      const height = Math.max(1, ...lines.map(cell => cell.length)) * rowLeading + 3.8;
      const top = y - 4;
      fill(isHeader ? ink.navy : row % 2 ? ink.white : ink.cream,
        paper.left, top, paper.bodyWidth, height);
      font(9, isHeader ? ink.white : ink.navy, isHeader);
      let x = paper.left;
      lines.forEach((cell, index) => {
        cell.forEach((line, i) => doc.text(line, x + 3.5, y + i * rowLeading));
        x += columns[index];
      });
      y += height;
      rule(paper.left, y - 4, paper.right, y - 4);
    }
    const labels = layout(headers, true);
    const labelHeight = Math.max(...labels.map(c => c.length)) * rowLeading + 3.8;
    requireSpace(labelHeight + 12);
    draw(labels, 0, true);
    rows.forEach((row, index) => {
      const cells = layout(row);
      const lineCount = Math.max(1, ...cells.map(cell => cell.length));
      for (let start = 0; start < lineCount; start += maxLines) {
        const portion = cells.map(cell => cell.slice(start, start + maxLines));
        const height = Math.min(lineCount - start, maxLines) * rowLeading + 3.8;
        if (y + height > paper.bottom) {
          beginPage();
          draw(labels, 0, true);
        }
        draw(portion, index, false);
      }
    });
    y += 5;
  }

  // Keep both options and all of their write-in rows together on a printed sheet.
  function comparisonGrid(options: readonly [string, string], fields: readonly string[]) {
    const fieldWidth = 66;
    const optionWidth = (paper.bodyWidth - fieldWidth) / 2;
    font(10, ink.white, true);
    const labels = options.map(label => wrapped(label, optionWidth - 8));
    const header = 11 + Math.max(...labels.map(lines => lines.length)) * 4.4;
    font(9.5, ink.navy);
    const rows = fields.map(field => wrapped(field, fieldWidth - 8));
    const heights = rows.map(lines => 5 + lines.length * 4.4);
    const height = header + heights.reduce((a, b) => a + b, 0);
    requireSpace(height + 3);
    const top = y - 1;
    fill(ink.navy, paper.left, top, fieldWidth, header);
    font(10.5, ink.white, true);
    doc.text('What to record', paper.left + 4, top + header / 2 + 1.3);
    labels.forEach((lines, i) => {
      const x = paper.left + fieldWidth + i * optionWidth;
      fill(i ? ink.mint : ink.darkTeal, x, top, optionWidth, header);
      font(8, i ? ink.darkTeal : ink.mint, true);
      doc.text(i ? 'TEST B' : 'TEST A', x + 4, top + 5.3);
      font(10, i ? ink.navy : ink.white, true);
      lines.forEach((line, index) => doc.text(line, x + 4, top + 11 + index * 4.4));
    });
    y = top + header;
    rows.forEach((lines, i) => {
      const bottom = y + heights[i];
      fill(ink.cream, paper.left, y, fieldWidth, heights[i]);
      font(9.5, ink.navy);
      lines.forEach((line, index) => doc.text(line, paper.left + 4, y + 5.9 + index * 4.4));
      for (const slot of [0, 1]) {
        const x = paper.left + fieldWidth + slot * optionWidth;
        rule(x + 4, bottom - 2, x + optionWidth - 4, bottom - 2, ink.muted, .15);
      }
      y = bottom;
    });
    y += 8;
  }

  function barChart({ title: chartTitle, unit, points, scaleMax, valueSuffix = '', insight }: Chart, compactRows = false) {
    if (!points.length) return;
    const barRows = 14;
    for (let i = 0; i < points.length; i += barRows) {
      const slice = points.slice(i, i + barRows);
      const labels = slice.map(({ label }) => {
        font(9, ink.navy);
        return wrapped(label, 51);
      });
      const rowHeights = labels.map(label => Math.max(compactRows ? 7.5 : 9, label.length * 4.1 + 2.6));
      requireSpace(rowHeights.reduce((sum, height) => sum + height, 0) + 23 + (insight ? 14 : 0));
      heading(i ? chartTitle + ' (continued)' : chartTitle);
      caption(scaleMax === undefined ? unit : unit + ' · scale to ' + figures.format(scaleMax) + valueSuffix);
      const baseline = Math.min(0, ...points.map(({ value }) => value));
      const peak = Math.max(0, scaleMax ?? 0, ...points.map(({ value }) => value));
      const plotLeft = paper.left + 55;
      const plotWidth = 79;
      const multiplier = plotWidth / (peak - baseline || 1);
      const zero = plotLeft - baseline * multiplier;
      slice.forEach(({ value, displayValue }, index) => {
        const height = rowHeights[index];
        fill(ink.cream, plotLeft, y - 3.7, plotWidth, 4.5);
        rule(zero, y - 4.2, zero, y + 1.2, ink.muted, 0.17);
        if (value) fill(ink.teal, Math.min(zero, zero + value * multiplier), y - 3.7,
          Math.abs(value * multiplier), 4.5);
        font(9, ink.navy, true);
        doc.text(displayValue ?? figures.format(value) + valueSuffix, paper.right, y, { align: 'right' });
        font(9, ink.navy);
        labels[index].forEach((line, lineIndex) => doc.text(line, paper.left, y + lineIndex * 4.1));
        y += height;
      });
      if (insight && i + barRows >= points.length) {
        fill(ink.mint, paper.left, y - 3, paper.bodyWidth, 11);
        font(12, ink.darkTeal, true);
        const amount = insight.printDisplay ?? insight.display;
        doc.text(amount, paper.left + 4, y + 4);
        const labelLeft = paper.left + Math.max(30, 10 + doc.getTextWidth(amount));
        font(9, ink.navy, true);
        doc.text(insight.label, labelLeft, y + 3.7);
        y += 14;
      }
      y += 2;
    }
  }

  function lineChart({ title: chartTitle, unit, points, projectionFrom }: Chart & { projectionFrom?: number }) {
    if (points.length < 2) return;
    requireSpace(69);
    heading(chartTitle);
    caption(unit);
    const graph = { x: paper.left + 25, y: y + 1, height: 34, width: paper.bodyWidth - 30 };
    const min = Math.min(...points.map(point => point.value));
    const max = Math.max(...points.map(point => point.value));
    const scale = max - min || 1;
    const xs = points.map((_, i) => graph.x + graph.width * i / (points.length - 1));
    const ys = points.map(point => graph.y + graph.height * (1 - (point.value - min) / scale));
    for (const amount of new Set([min, max])) {
      const row = graph.y + graph.height * (1 - (amount - min) / scale);
      rule(graph.x, row, graph.x + graph.width, row);
      font(8, ink.slate);
      doc.text(figures.format(amount), graph.x - 2.5, row + 1, { align: 'right' });
    }
    for (let i = 1; i < points.length; i++) {
      const forecast = projectionFrom !== undefined && i >= projectionFrom;
      doc.setLineDashPattern(forecast ? [1.5, 1.15] : [], 0);
      rule(xs[i - 1], ys[i - 1], xs[i], ys[i], forecast ? ink.muted : ink.teal, 0.65);
    }
    doc.setLineDashPattern([], 0);
    y = graph.y + graph.height + 5;
    const indices = new Set([0, Math.floor((points.length - 1) / 2), points.length - 1]);
    font(8, ink.slate);
    for (const i of indices) doc.text(points[i].label, xs[i], y, { align: 'center' });
    y += 7;
    if (projectionFrom !== undefined) caption('The solid line shows estimates. The dashed line shows projections.');
  }

  function finish(defaultLink?: SourceLink) {
    const total = doc.getNumberOfPages();
    drawContents();
    for (let page = 1; page <= total; page++) {
      doc.setPage(page);
      rule(paper.left, 281, paper.right, 281);
      font(8, ink.slate);
      doc.text(title, paper.left, 287);
      const footerLink = businessLinks.get(page) ?? defaultLink;
      if (footerLink) {
        const center = paper.width / 2;
        font(9, ink.darkTeal, true);
        const half = doc.getTextWidth(footerLink.title) / 2;
        doc.text(footerLink.title, center, 287, { align: 'center' });
        rule(center - half, 288, center + half, 288, ink.darkTeal, .16);
        doc.link(center - half - 2, 282, half * 2 + 4, 8, { url: footerLink.url });
        font(8, ink.slate);
      }
      if (index && page > 1) {
        font(9, ink.darkTeal, true);
        doc.text('Contents', paper.right - 22, 287, { align: 'right' });
        doc.link(paper.right - 45, 282, 25, 8, { pageNumber: 1, top: 0 });
        font(8, ink.slate);
      }
      doc.text(String(page) + ' / ' + String(total), paper.right, 287, { align: 'right' });
    }
    return new Uint8Array(doc.output('arraybuffer'));
  }

  function businessPage(brief: BusinessBrief, position: number, count: number, start: (() => void) | SourceLink = beginPage) {
    // Register the city only once the full brief has measured successfully.
    const open = typeof start === 'function' ? start : () => {
      activeSection = index?.entries.find(entry => entry.title === start.title)?.label ?? start.title;
      beginPage();
      const pageNumber = doc.getNumberOfPages();
      targets.set(start.title, { pageNumber, top: 0 });
      businessLinks.set(pageNumber, { title: 'Open this opportunity', url: start.url });
    };
    const rendered = writeBusinessPage({ doc, ink, paper, fill, font, wrapped, beginPage: open }, brief, position, count);
    if (rendered) y = paper.bottom;
    return rendered;
  }

  if (openingBrief) {
    if (!businessPage(openingBrief, 1, 1, pageHeader)) throw new RangeError('Business brief exceeds one page for ' + title);
  } else headers();
  return { contents, section, heading, milestone, actionCard, paragraph, noteParagraph, caption, links, pairedLinks, sourceEntry, table, comparisonGrid, barChart, lineChart, businessPage, finish };
}
