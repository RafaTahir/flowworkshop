import { createReportPdf } from '../../lib/reportPdf.ts';
import type { AtlasBoroughId } from './boroughAtlasRoute.ts';
import { dividendAreas, dividendCity, dividendNotes, dividendShare, dividendSources, dividendSummary } from './dividendReturns.ts';

export function dividendPdf(borough?: AtlasBoroughId): Uint8Array {
  const selected = dividendAreas.find(area => area.id === borough);
  const city = { ...dividendCity, sourceRow: 'Sum' };
  const rows = selected
    ? [selected, ...dividendAreas.filter(area => area !== selected), city]
    : [city, ...dividendAreas];
  const pdf = createReportPdf({
    title: dividendNotes.title,
    subtitle: rows[0].name + ' · Investing research',
    description: dividendSummary(borough),
    compactHeader: true,
  });

  pdf.barChart({
    title: 'Share by borough and citywide',
    unit: dividendNotes.period,
    scaleMax: 100,
    valueSuffix: '%',
    points: rows.map(row => ({ label: row.name, value: Number.parseFloat(dividendShare(row)) })),
  });
  pdf.table(['Area', 'With dividends', 'All returns', 'Share', 'IRS row'],
    rows.map(row => [
      row === selected ? row.name + ' · selected' : row.name,
      row.dividends.toLocaleString('en-US'), row.returns.toLocaleString('en-US'), dividendShare(row),
      row.sourceRow,
    ]), [30, 22, 20, 13, 15]);
  pdf.caption(dividendNotes.method);
  pdf.caption(dividendNotes.scope);
  pdf.heading('Try this with volunteers');
  pdf.paragraph(dividendNotes.test);
  pdf.pairedLinks(dividendSources, 'Sources');
  return pdf.finish();
}
