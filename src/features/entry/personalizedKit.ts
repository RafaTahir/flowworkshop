import { unzipSync, zipSync } from 'fflate';
import { downloadFile } from '../../lib/downloadText.ts';
import { buildSelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import { textReportPdf } from '../../lib/textReportPdf.ts';
import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { investingKitFile } from './investingBenchmarks.ts';
import { investingDocument } from './investingCostReport.ts';
import { investingCostWorkbook } from './investingCostWorkbook.ts';
import { defaultAnnualBalance, type AnnualBalance, type InvestingFilter } from './investingFilters.ts';
import { comparisonMember, feesMember, guideMember, investingKitEntries, kitIndexMember, paymentMembers } from './investingKit.ts';
import { investingKitIndexPdf } from './investingKitIndexPdf.ts';
import { defaultShares, type ExampleShares } from './historicalPayments.ts';

export async function personalizeKit(base: Uint8Array, borough: AtlasBoroughId | undefined, filter: InvestingFilter, balance: AnnualBalance, shares: ExampleShares = defaultShares) {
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
  files[kitIndexMember] = investingKitIndexPdf(borough, filter, balance, shares);
  files[feesMember] = await buildSelectionWorkbook(investingCostWorkbook(filter, balance));
  if (shares !== defaultShares) {
    const [{ historicalPaymentsPdf }, { historicalPaymentsWorkbook }] = await Promise.all([
      import('./historicalPaymentsPdf.ts'), import('./historicalPaymentsWorkbook.ts'),
    ]);
    files[paymentMembers[0]] = historicalPaymentsPdf(shares);
    files[paymentMembers[1]] = await buildSelectionWorkbook(historicalPaymentsWorkbook(shares));
  }
  if (balance !== defaultAnnualBalance || shares !== defaultShares) {
    files[guideMember] = await textReportPdf(investingDocument(undefined, balance, shares, borough));
  }
  if (filter !== 'all') {
    files[comparisonMember(filter)] = await textReportPdf(investingDocument(filter, balance, shares, borough));
  }
  return zipSync(files, { level: 0 });
}

export async function downloadSelectedKit(borough: AtlasBoroughId | undefined, filter: InvestingFilter, balance: AnnualBalance, signal: AbortSignal, shares: ExampleShares = defaultShares) {
  const kit = investingKitFile(borough);
  const response = await fetch(kit.url, { signal });
  if (!response.ok) throw new Error('Research kit unavailable');
  const bytes = await personalizeKit(new Uint8Array(await response.arrayBuffer()), borough, filter, balance, shares);
  if (signal.aborted) return;
  const quantity = shares === defaultShares ? '' : '-' + shares + '-shares';
  const filename = kit.download.replace(/\.zip$/, '-' + filter + '-' + balance + quantity + '.zip');
  downloadFile(filename, new Blob([bytes.slice().buffer], { type: 'application/zip' }));
}
