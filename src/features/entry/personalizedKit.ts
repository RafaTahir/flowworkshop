import { unzipSync, zipSync } from 'fflate';
import { downloadFile } from '../../lib/downloadText.ts';
import { buildSelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import { textReportPdf } from '../../lib/textReportPdf.ts';
import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { investingKitFile } from './investingBenchmarks.ts';
import { investingDocument } from './investingCostReport.ts';
import { investingCostWorkbook } from './investingCostWorkbook.ts';
import { defaultAnnualBalance, investingFilters, type AnnualBalance, type InvestingFilter } from './investingFilters.ts';
import { feesMember, guideMember, investingKitEntries } from './investingKit.ts';

export async function personalizeKit(base: Uint8Array, borough: AtlasBoroughId | undefined, filter: InvestingFilter, balance: AnnualBalance) {
  // Keep only this borough's known research files. Never merge user progress or interview results into a public kit.
  const names = new Set(investingKitEntries(borough).map(file => file.name));
  const files = unzipSync(base, {
    filter: file => names.has(file.name) && file.originalSize < 8_000_000,
  });
  for (const name of names) {
    const header = name.endsWith('.pdf') ? '%PDF-' : 'PK';
    if (!files[name] || String.fromCharCode(...files[name].subarray(0, header.length)) !== header) {
      throw new Error('Invalid kit member ' + name);
    }
  }
  files[feesMember] = await buildSelectionWorkbook(investingCostWorkbook(filter, balance));
  if (balance !== defaultAnnualBalance) {
    files[guideMember] = await textReportPdf(investingDocument(undefined, balance));
  }
  if (filter !== 'all') {
    files['08 ' + investingFilters[filter] + ' comparison.pdf'] = await textReportPdf(investingDocument(filter, balance));
  }
  return zipSync(files, { level: 0 });
}

export async function downloadSelectedKit(borough: AtlasBoroughId | undefined, filter: InvestingFilter, balance: AnnualBalance, signal: AbortSignal) {
  const kit = investingKitFile(borough);
  const response = await fetch(kit.url, { signal });
  if (!response.ok) throw new Error('Research kit unavailable');
  const bytes = await personalizeKit(new Uint8Array(await response.arrayBuffer()), borough, filter, balance);
  if (signal.aborted) return;
  const filename = kit.download.replace(/\.zip$/, '-' + filter + '-' + balance + '.zip');
  downloadFile(filename, new Blob([bytes.slice().buffer], { type: 'application/zip' }));
}
