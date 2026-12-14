export const investingResearchFilename = 'flow-nyc-halal-investing-research.txt';
export const investingResearchDownloadPath = '/nyc/investing/' + investingResearchFilename;
export const investingGuidePdf = investingResearchDownloadPath.replace(/\.txt$/, '.pdf');

export const monthlyScreeningFiles = [
  { title: 'Monthly prices (PDF)', url: '/nyc/investing/monthly-prices.pdf', download: 'flow-nyc-monthly-screening-prices.pdf' },
  { title: 'Test a price (Excel)', url: '/nyc/investing/monthly-prices.xlsx', download: 'flow-nyc-monthly-screening-prices.xlsx' },
] as const;
