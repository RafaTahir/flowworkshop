import Stripe from 'stripe';
import { makeWorkbookCheckoutHandler } from './workbookCheckout.ts';
import { nodeWorkbookHandler } from './workbookNode.ts';

export default nodeWorkbookHandler(makeWorkbookCheckoutHandler({
  env: process.env,
  checkout: key => new Stripe(key, { maxNetworkRetries: 1, timeout: 6000 }).checkout.sessions,
  buildWorkbook: async (first, second) => {
    const { buildMarketWorkbook } = await import('./market-workbook.ts');
    return buildMarketWorkbook(first, second);
  },
}));
