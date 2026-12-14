import { zipSync } from 'fflate';
import { boroughInvestingDownloadPath } from '../src/features/entry/boroughInvestingRoute.ts';
import { explanationTallyFile, marketBriefFile, marketEvidenceFile, preferencesFile } from '../src/features/entry/investingBenchmarks.ts';
import { investingResearchDownloadPath } from '../src/features/entry/investingResearchData.ts';
import { comparisonCardFile } from '../src/features/entry/screeningExample.ts';
import { atlasDownload, atlasWorkbookFile } from '../src/features/nyc/atlasDownloads.ts';
import { boroughGeography, type AtlasBoroughId } from '../src/features/nyc/boroughAtlasRoute.ts';
import { screeningCardLanguages, screeningFieldCardFor } from '../src/features/pilot/screeningFieldCards.ts';
import { screeningTallyFile } from '../src/features/pilot/screeningPilotRoute.ts';

const cardTitles = { en: 'English', ar: 'Arabic', bn: 'Bengali' };

export function investingKitEntries(borough?: AtlasBoroughId) {
  const areas = boroughGeography.filter(row => !borough || row.id === borough);
  const label = borough ? areas[0].name : 'New York City';
  return [
    { name: '01 Start here - ' + label + '.pdf', path: marketBriefFile(borough).url },
    { name: '02 Market data.xlsx', path: marketEvidenceFile.url },
    { name: '03 Customer preferences.pdf', path: preferencesFile(borough).url },
    { name: '04 Competitors and launch checks.pdf', path: investingResearchDownloadPath.replace(/\.txt$/, '.pdf') },
    { name: '05 Borough atlas.pdf', path: atlasDownload.path.replace(/\.txt$/, '.pdf') },
    { name: '06 Compare boroughs.xlsx', path: atlasWorkbookFile('finance').path },
    ...areas.map(row => ({
      name: 'Launch plans/' + row.name + '.pdf',
      path: boroughInvestingDownloadPath(row.id).replace(/\.txt$/, '.pdf'),
    })),
    ...screeningCardLanguages.map(language => ({
      name: 'Price choice/' + cardTitles[language] + ' - Free or 5 dollars.pdf',
      path: screeningFieldCardFor(borough, language).path.replace(/\.html$/, '.pdf'),
    })),
    { name: 'Price choice/Tally price choices.xlsx', path: screeningTallyFile(borough).url },
    { name: 'Explanation comparison/01 Summary first.pdf', path: comparisonCardFile(false).url },
    { name: 'Explanation comparison/02 Calculation first.pdf', path: comparisonCardFile(true).url },
    { name: 'Explanation comparison/03 Tally explanations.xlsx', path: explanationTallyFile(borough).url },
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
