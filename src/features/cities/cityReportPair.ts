import { zipSync } from 'fflate';
import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { cityDataSections, cityReportDownloads, type CityReportSection } from './cityReportSections.ts';

async function readDownload(url: string, signature: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Could not load the full guide');
  const data = new Uint8Array(await response.arrayBuffer());
  if (String.fromCharCode(...data.subarray(0, signature.length)) !== signature) throw new Error('Invalid download');
  return data;
}

export async function buildCityReportPair(city: ReleasedCityId, sections: readonly CityReportSection[], signal: AbortSignal) {
  signal.throwIfAborted();
  if (!sections.length || sections.some(id => !cityDataSections.includes(id))) {
    throw new RangeError('Choose at least one valid report section.');
  }
  const { full, names, paths } = cityReportDownloads(city, sections);
  const pdf = full
    ? await readDownload(paths.pdf, '%PDF-', signal)
    : await (await import('./cityReportPdf.ts')).buildCityReportPdf(city, sections);
  signal.throwIfAborted();
  const workbook = full
    ? await readDownload(paths.xlsx, 'PK\x03\x04', signal)
    : await (await import('./cityDataWorkbook.ts')).buildCityDataWorkbook(city, sections);
  signal.throwIfAborted();
  return zipSync({
    [names.pdf]: pdf,
    [names.xlsx]: workbook,
  }, { level: 0 });
}
