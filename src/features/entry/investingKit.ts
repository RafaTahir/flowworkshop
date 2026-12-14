import { zipSync } from 'fflate';
import { boroughInvestingDownloadPath } from './boroughInvestingRoute.ts';
import { explanationTallyFile, marketBriefFile, marketEvidenceFile, monthlyScreeningFiles, preferencesFile } from './investingBenchmarks.ts';
import { defaultAnnualBalance, investingFilters, type InvestingFilter } from './investingFilters.ts';
import { investingGuideFile } from './investingFiles.ts';
import { comparisonCardFile } from './screeningExample.ts';
import { paymentFiles } from './historicalPayments.ts';
import { atlasDownload, atlasWorkbookFile } from '../nyc/atlasDownloads.ts';
import { boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { dividendFile } from '../nyc/dividendReturns.ts';
import { fundCheckFile } from '../nyc/planAssets.ts';
import { screeningCardLanguages, screeningFieldCardFor } from '../pilot/screeningFieldCards.ts';
import { screeningTallyFile } from '../pilot/screeningPilotRoute.ts';
import { paidPilotExcel, paidPilotSheetPdf } from '../pilot/paidPilotGuide.ts';

const cardTitles = { en: 'English', ar: 'Arabic', bn: 'Bengali' };
export const annualCostsPath = '/nyc/investing/flow-nyc-investing-all-' + defaultAnnualBalance + '-annual-costs.xlsx';
export const kitIndexMember = '00 Your research kit.pdf';
export const kitIndexPath = (borough?: AtlasBoroughId) => '/nyc/investing/research-kit-guide-' + (borough ?? 'citywide') + '.pdf';
export const comparisonMember = (filter: Exclude<InvestingFilter, 'all'>) => '10 ' + investingFilters[filter] + ' comparison.pdf';
export const guideMember = '04 Competitors and launch checks.pdf';
export const feesMember = '07 Annual costs.xlsx';
export const paymentMembers = ['Dividend examples/Dividend calculations.pdf', 'Dividend examples/Change share counts.xlsx'] as const;

export function investingKitEntries(borough?: AtlasBoroughId) {
  const areas = boroughGeography.filter(row => !borough || row.id === borough);
  const label = borough ? areas[0].name : 'New York City';
  return [
    { name: kitIndexMember, path: kitIndexPath(borough) },
    { name: '01 Start here - ' + label + '.pdf', path: marketBriefFile(borough).url },
    { name: '02 Market data.xlsx', path: marketEvidenceFile.url },
    { name: '03 Customer preferences.pdf', path: preferencesFile(borough).url },
    { name: guideMember, path: investingGuideFile(borough).url },
    { name: '05 Borough atlas.pdf', path: atlasDownload.path.replace(/\.txt$/, '.pdf') },
    { name: '06 Compare boroughs.xlsx', path: atlasWorkbookFile('finance').path },
    { name: feesMember, path: annualCostsPath },
    { name: '08 Dividend returns - ' + label + '.pdf', path: dividendFile(borough).url },
    { name: '09 Fund check.pdf', path: fundCheckFile.url },
    ...paymentFiles().map((file, index) => ({ name: paymentMembers[index], path: file.url })),
    { name: 'Price choice/Monthly screening prices.pdf', path: monthlyScreeningFiles[0].url },
    { name: 'Price choice/Monthly screening prices.xlsx', path: monthlyScreeningFiles[1].url },
    ...areas.flatMap(row => ['.pdf', '.xlsx'].map(extension => ({
      name: 'Launch plans/' + row.name + extension,
      path: boroughInvestingDownloadPath(row.id).replace(/\.txt$/, extension),
    }))),
    ...screeningCardLanguages.map(language => ({
      name: 'Price choice/' + cardTitles[language] + ' - Free or 5 dollars.pdf',
      path: screeningFieldCardFor(borough, language).path.replace(/\.html$/, '.pdf'),
    })),
    { name: 'Price choice/Tally price choices.xlsx', path: screeningTallyFile(borough).url },
    { name: 'Explanation comparison/01 Summary first.pdf', path: comparisonCardFile(false).url },
    { name: 'Explanation comparison/02 Calculation first.pdf', path: comparisonCardFile(true).url },
    { name: 'Explanation comparison/03 Tally explanations.xlsx', path: explanationTallyFile(borough).url },
    { name: 'Paid pilot/01 Compare two groups.pdf', path: paidPilotSheetPdf(borough).url },
    { name: 'Paid pilot/02 Compare paid results.xlsx', path: paidPilotExcel(borough).url },
  ];
}

export async function buildInvestingKit(borough: AtlasBoroughId | undefined, read: (path: string) => Promise<Uint8Array>) {
  const files: Record<string, Uint8Array> = Object.create(null);
  for (const { name, path } of investingKitEntries(borough)) {
    const bytes = await read(path);
    if (!bytes?.length) throw new Error('Empty research file ' + path);
    files[name] = bytes;
  }
  // The original PDFs and Excel files are already compressed.
  return zipSync(files, { level: 0 });
}
