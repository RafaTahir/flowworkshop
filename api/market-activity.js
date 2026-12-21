import { cityFeed, withArchive } from '../server/marketFeeds/cityFeed.js';
import { feeds as west } from '../server/marketFeeds/west.js';
import { feeds as east } from '../server/marketFeeds/east.js';
import { feeds as emerging } from '../server/marketFeeds/emerging.js';
import { bangkok } from '../server/marketFeeds/bangkok.js';
import { lagos } from '../server/marketFeeds/lagos.js';
import { nairobi } from '../server/marketFeeds/nairobi.js';
import { saigon } from '../server/marketFeeds/saigon.js';

export const feeds = new Map(Object.entries({
  ...west, ...east, ...emerging, bangkok, lagos, nairobi, 'ho-chi-minh-city': saigon,
}));
const validText = value => typeof value === 'string' && value.length > 0 && value.length <= 700;
const link = url => validText(url) && url.startsWith('https://') && URL.canParse(url);
const kinds = ['footfall', 'spending', 'competition', 'transit', 'presence', 'payments'];

export function validMetric(item, places) {
  return kinds.includes(item?.kind) && [item.title, item.period, item.source, item.note, item.unit].every(validText)
    && link(item.url) && (!item.mirrorUrl || link(item.mirrorUrl)) && (!item.licenseUrl || link(item.licenseUrl))
    && (item.mirrorLabel === undefined || (validText(item.mirrorLabel) && link(item.mirrorUrl)))
    && Array.isArray(item.rows) && item.rows.length > 0 && item.rows.length <= 20 && item.rows.every(row =>
      validText(row?.name) && typeof row.value === 'number' && Number.isFinite(row.value) && row.value >= 0
      && (row.area === undefined || places.some(([area]) => area === row.area)) && (row.detail === undefined || validText(row.detail)));
}

export async function reports(params) {
  const load = feeds.get(params.city);
  if (!load) return { series: [] };
  const metrics = await load(params);
  const series = metrics.filter(metric => validMetric(metric, params.places));
  if (!series.length) throw Error('No usable public data');
  return { series, partial: metrics.length !== series.length };
}

export default cityFeed(withArchive('activity', reports), city => city === 'seoul' ? 900 : 21600);
