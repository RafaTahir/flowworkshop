import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';

const guideName = (borough?: AtlasBoroughId) => 'flow-nyc-' + (borough ? borough + '-' : '') + 'halal-investing-research';
export const investingResearchFilename = guideName() + '.txt';
export const investingResearchDownloadPath = '/nyc/investing/' + investingResearchFilename;

export function investingGuideFile(borough?: AtlasBoroughId) {
  const download = guideName(borough) + '.pdf';
  return { download, url: '/nyc/investing/' + download };
}

export const investingGuidePdf = investingGuideFile().url;

export const monthlyScreeningFiles = [
  { title: 'Monthly prices (PDF)', url: '/nyc/investing/monthly-prices.pdf', download: 'flow-nyc-monthly-screening-prices.pdf' },
  { title: 'Test a price (Excel)', url: '/nyc/investing/monthly-prices.xlsx', download: 'flow-nyc-monthly-screening-prices.xlsx' },
] as const;
