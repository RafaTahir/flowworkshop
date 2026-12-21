import { cityFeed } from '../server/marketFeeds/cityFeed.js';
import { receiptSample } from '../server/marketFeeds/receipts.js';

export default cityFeed(async params => ({ series: await receiptSample(params) }), 86400);
