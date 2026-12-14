import { boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';

export const paidPilotPath = '/nyc/investing/paid-pilots';
export const paidPilotResultFilename = 'flow-paid-pilot-comparison.txt';
export const paidPilotWorksheetFilename = 'flow-paid-pilot-worksheet.txt';
export const paidPilotWorksheetPath = paidPilotPath + '/' + paidPilotWorksheetFilename;

export function paidPilotRoute(borough?: AtlasBoroughId) {
  if (!borough) {
    return {
      path: paidPilotPath,
      resultFilename: paidPilotResultFilename,
      worksheetFilename: paidPilotWorksheetFilename,
      worksheetPath: paidPilotWorksheetPath,
    };
  }
  const path = paidPilotPath + '/' + borough;
  const worksheetFilename = `flow-nyc-${borough}-paid-pilot-worksheet.txt`;
  return {
    path,
    resultFilename: `flow-nyc-${borough}-paid-pilot-comparison.txt`,
    worksheetFilename,
    worksheetPath: path + '/' + worksheetFilename,
  };
}

export function paidPilotExcel(borough?: AtlasBoroughId) {
  const { path, worksheetFilename } = paidPilotRoute(borough);
  const download = worksheetFilename.replace(/\.txt$/, '.xlsx');
  return { title: 'Download blank Excel workbook', url: path + '/' + download, download };
}

export function paidPilotSheetPdf(borough?: AtlasBoroughId) {
  const { worksheetFilename, worksheetPath } = paidPilotRoute(borough);
  return { title: 'Download blank worksheet PDF', url: worksheetPath.replace(/\.txt$/, '.pdf'), download: worksheetFilename.replace(/\.txt$/, '.pdf') };
}

export function readPaidPilotBorough(pathname: string): AtlasBoroughId | undefined {
  return boroughGeography.find(({ id }) => pathname === paidPilotPath + '/' + id)?.id;
}

export function paidPilotCollectionNote(borough?: AtlasBoroughId) {
  return borough
    ? 'Use results collected in this borough. Participants may live anywhere.'
    : 'Collection location stays unassigned.';
}

export const paidPilotPaymentSource = {
  title: 'Stripe · What a paid invoice records',
  url: 'https://docs.stripe.com/invoicing/overview#paid-invoices',
};
export const paidPilotPaymentNote = 'Check that money changed hands. Stripe can mark a free trial or a credit-covered invoice as paid. For an offline payment, confirm receipt before counting the subscriber.';

export const paidPilotChannelFinding = {
  title: 'Which two channels should you test?',
  period: 'March 4–25, 2024 · 500 NYC residents aged 21–75 · Online quota survey',
  finding: 'In a Charles Schwab survey conducted by Logica Research, 32% cited a professional adviser, 31% YouTube and 29% family among the sources they were most likely to consider for financial advice. The published results provide no Muslim subgroup or subscription purchases.',
  question: 'Try the same sample screening report and price through two opt-in channels, such as a workshop and an educational video. Compare first payments and acquisition costs for each.',
  sources: [{
    title: 'Charles Schwab · New York survey results and sampling method, p. 2',
    url: 'https://content.schwab.com/web/retail/public/about-schwab/charles-schwab-mws-2024-fact-sheet_new-york.pdf#page=2',
  }],
};
