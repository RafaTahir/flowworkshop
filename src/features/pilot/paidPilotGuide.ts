export const paidPilotPath = '/nyc/investing/paid-pilots';
export const paidPilotResultFilename = 'flow-paid-pilot-comparison.txt';
export const paidPilotWorksheetFilename = 'flow-paid-pilot-worksheet.txt';
export const paidPilotWorksheetPath = paidPilotPath + '/' + paidPilotWorksheetFilename;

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
