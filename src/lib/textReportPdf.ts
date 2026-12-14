import type { ReportChapter } from './reportPdf.ts';

export type TextReport = {
  title: string;
  subtitle: string;
  description?: string;
  compactHeader?: boolean;
  lines: string | readonly string[];
  headings?: readonly (string | RegExp)[];
  contents?: readonly ReportChapter[];
  chart?: { title: string; unit: string; scaleMax?: number; points: readonly { label: string; value: number }[] };
  table?: { title: string; columns: string[]; rows: string[][]; widths?: number[] };
};

export function reportPdfFilename(name: string): string {
  return name.replace(/\.(?:pdf|txt|html|xlsx)$/i, '') + '.pdf';
}

export async function textReportPdf(input: TextReport): Promise<Uint8Array> {
  const { createReportPdf } = await import('./reportPdf.ts');
  const { lines, headings = [], table, chart } = input;
  const report = createReportPdf(input);
  if (input.contents) report.contents(input.contents);
  if (table) {
    report.section(table.title);
    report.table(table.columns, table.rows, table.widths);
  }

  if (chart) report.barChart(chart);

  const sourceLines = typeof lines === 'string' ? lines.split(/\r?\n/) : lines;
  for (const raw of sourceLines) {
    const line = raw.trim();
    if (!line) continue;
    if (input.contents?.some(entry => line === entry.title)) {
      report.section(line, undefined, 18);
      continue;
    }
    if (headings.some(heading => typeof heading === 'string' ? heading === line : heading.test(line))) {
      report.heading(line, input.contents ? 13 : 0);
      continue;
    }
    const source = /^(.*?)\s*(https?:\/\/\S+)$/.exec(line);
    if (source) {
      const [, prefix, url] = source;
      report.links([{ title: prefix.trim().replace(/\s*[·—-]$/, '') || url, url }], false);
      continue;
    }
    report.paragraph(line);
  }
  return report.finish();
}

export async function downloadReportPdf(filename: string, report: TextReport): Promise<void> {
  const { downloadFile } = await import('./downloadText.ts');
  const bytes = new Uint8Array(await textReportPdf(report));
  downloadFile(reportPdfFilename(filename), new Blob([bytes], { type: 'application/pdf' }));
}
