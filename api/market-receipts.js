import { cityFeed, withArchive } from '../server/marketFeeds/cityFeed.js';
import { receiptSample } from '../server/marketFeeds/receipts.js';

export default cityFeed(withArchive('receipts', async params => ({ series: await receiptSample(params) })), 86400);
