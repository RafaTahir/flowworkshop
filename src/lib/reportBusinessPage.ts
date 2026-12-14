import type { jsPDF } from 'jspdf';

type Ink = readonly [number, number, number];
export type BusinessBrief = {
  title: string;
  scope: string;
  test: string;
  rows: readonly {
    label: string;
    evidence: {
      title: string; reading: string; limit: string; scope: string; period: string;
      sources: readonly { publisher: string; url: string }[];
    };
  }[];
};
type Page = {
  doc: jsPDF;
  ink: Record<'navy' | 'darkTeal' | 'teal' | 'slate' | 'mint' | 'cream' | 'white' | 'rule', Ink>;
  paper: { left: number; right: number; bodyWidth: number; top: number; bottom: number };
  fill: (color: Ink, x: number, top: number, width: number, height: number) => void;
  font: (size: number, color: Ink, bold?: boolean) => void;
  wrapped: (text: string, width: number) => string[];
  beginPage: () => void;
};

// Measure with the embedded fonts before drawing. A future brief that needs more
// than a page falls back to the normal flowing document without dropping text.
export function writeBusinessPage(page: Page, brief: BusinessBrief, position: number, count: number) {
  const { doc, ink, paper, fill, font, wrapped, beginPage } = page;
  const { left, right, bodyWidth } = paper;
  const top = paper.top - 3;
  const rail = 40, margin = 4, content = left + rail + margin;
  const width = right - content - 2;

  function measure(text: string, size: number, bold: boolean, maxWidth = width) {
    font(size, ink.navy, bold);
    const lines = wrapped(text, maxWidth);
    const leading = size * .45;
    return {
      height: lines.length * leading,
      write(x: number, y: number, color: Ink, url?: string) {
        font(size, color, bold);
        for (const line of lines) {
          const baseline = y + size * .345;
          if (url) {
            doc.textWithLink(line, x, baseline, { url });
            fill(color, x, baseline + .58, doc.getTextWidth(line), .13);
          } else doc.text(line, x, baseline);
          y += leading;
        }
      },
    };
  }

  const heading = measure(brief.title, 17, true, bodyWidth - 12);
  const scope = measure(brief.scope, 9.5, false, bodyWidth - 12);
  const titleHeight = 15 + heading.height + scope.height;
  const test = measure(brief.test, 10, true, width - 3);
  const testHeight = Math.max(19, test.height + 9);
  const available = paper.bottom - top - titleHeight - testHeight - 6;
  for (const size of [10.5, 10, 9.5, 9, 8.6]) {
    const rows = brief.rows.map(({ label, evidence }) => {
      const title = measure(evidence.title, size + 1.3, true);
      const reading = measure(evidence.reading, size, false);
      const limit = measure(evidence.limit, Math.max(8.2, size - 1), false);
      const meta = measure(evidence.period + ' · ' + evidence.scope, 8.25, false);
      const sources = evidence.sources.map((item, i) => ({
        url: item.url,
        name: measure((evidence.sources.length > 1 ? (i + 1) + '. ' : '') + item.publisher, 8.3, true, rail - margin * 2),
      }));
      const links = sources.reduce((sum, item) => sum + item.name.height + 1.7, 0);
      const height = Math.max(12 + links, title.height + reading.height + limit.height + meta.height + 5) + 6;
      return { label, title, reading, limit, meta, sources, height };
    });
    const spare = available - rows.reduce((sum, row) => sum + row.height, 0);
    if (spare < 0) continue;
    beginPage();
    fill(ink.navy, left, top, bodyWidth, titleHeight);
    fill(ink.teal, left, top, 1.4, titleHeight);
    font(8.5, ink.mint, true);
    doc.text('BUSINESS OPPORTUNITY', left + 6, top + 6);
    if (count > 1) doc.text(position + ' / ' + count, right - 6, top + 6, { align: 'right' });
    heading.write(left + 6, top + 8, ink.white);
    scope.write(left + 6, top + 9 + heading.height, ink.mint);
    let y = top + titleHeight + 3;
    for (const row of rows) {
      const height = row.height + spare / rows.length;
      fill(ink.cream, left, y, rail, height);
      fill(ink.rule, left, y, bodyWidth, .25);
      font(10.5, ink.darkTeal, true);
      doc.text(row.label, left + margin, y + 7);
      let linkY = y + 11;
      for (const link of row.sources) {
        link.name.write(left + margin, linkY, ink.teal, link.url);
        linkY += link.name.height + 1.7;
      }
      const titleY = y + 3.2;
      row.title.write(content, titleY, ink.navy);
      const bodyY = titleY + row.title.height + 1.1;
      row.reading.write(content, bodyY, ink.navy);
      row.limit.write(content, bodyY + row.reading.height + 1.2, ink.slate);
      row.meta.write(content, y + height - row.meta.height - 3, ink.darkTeal);
      y += height;
    }
    y += 3;
    fill(ink.mint, left, y, bodyWidth, testHeight);
    fill(ink.teal, left, y, 1.4, testHeight);
    font(10, ink.darkTeal, true);
    doc.text('First test', left + margin, y + 8);
    test.write(content, y + 4, ink.navy);
    return true;
  }
  return false;
}
