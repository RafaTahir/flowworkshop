import Stripe from 'stripe';
import { makeWorkbookCheckoutHandler } from '../server/workbookCheckout.ts';

export default {
  fetch: makeWorkbookCheckoutHandler({
    env: process.env,
    checkout: key => new Stripe(key, { maxNetworkRetries: 1, timeout: 6000 }).checkout.sessions,
    buildWorkbook: async (first, second) => {
      const { buildMarketWorkbook } = await import('../server/market-workbook.ts');
      return buildMarketWorkbook(first, second);
    },
  }),
};
