import { createRequire } from 'node:module';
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
const validPoint = point => Array.isArray(point) && point.length === 2 &&
  Number.isFinite(point[0]) && Math.abs(point[0]) <= 90 && Number.isFinite(point[1]) && Math.abs(point[1]) <= 180;
const kinds = ['footfall', 'spending', 'competition', 'transit', 'presence', 'payments'];

// A monthly comparison must have the same number of complete columns for
// every location and end at the displayed total. Missing months stay null.
function validMonths(item) {
  if (item.firstMonth === undefined) return item.rows.every(row => row.history === undefined);
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(item.firstMonth)) return false;
  const length = item.rows[0].history?.length;
  if (!(length >= 2 && length <= 24)) return false;
  const last = new Date(item.firstMonth + '-01T00:00:00Z');
  last.setUTCMonth(last.getUTCMonth() + length - 1);
  if (item.period !== last.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })) return false;
  return item.rows.every(row => Array.isArray(row.history) && row.history.length === length &&
    row.history.at(-1) === row.value && row.history.every(n => n === null || (Number.isSafeInteger(n) && n >= 0)));
}

export function validMetric(item, places) {
  return kinds.includes(item?.kind) && [item.title, item.period, item.source, item.note, item.unit].every(validText)
    && link(item.url) && (!item.mirrorUrl || link(item.mirrorUrl)) && (!item.licenseUrl || link(item.licenseUrl))
    && (item.mirrorLabel === undefined || (validText(item.mirrorLabel) && link(item.mirrorUrl)))
    && Array.isArray(item.rows) && item.rows.length > 0 && item.rows.length <= 20 && item.rows.every(row =>
      validText(row?.name) && typeof row.value === 'number' && Number.isFinite(row.value) && row.value >= 0
      && (row.point === undefined || validPoint(row.point))
      && (row.area === undefined || places.some(([area]) => area === row.area)) && (row.detail === undefined || validText(row.detail))) && validMonths(item);
}

export async function reports(params) {
  const load = feeds.get(params.city);
  if (!load) return { series: [] };
  const metrics = await load(params);
  const series = metrics.filter(metric => validMetric(metric, params.places));
  if (!series.length) throw Error('No usable public data');
  return { series, partial: metrics.length !== series.length };
}

// A slow match publisher should not remove an already verified result or
// replace any other chart. Reuse the same editions the phone shows on load.
const require = createRequire(import.meta.url);
const fixtures = new Map([
  ['bangkok', [require('../src/features/cities/localMarkets/venueSamples/bangkok.json'), 'Port FC home crowd', 90]],
  ['nairobi', [require('../src/features/cities/localMarkets/venueSamples/nairobi.json'), 'Football ticket sales', 120]],
]);

export async function venueReports(params) {
  const report = await reports(params);
  const fixture = fixtures.get(params.city);
  if (!fixture) return report;
  const [sample, title, days] = fixture;
  if (sample.city !== params.city) return report;
  const match = sample.series.find(item => item.title === title);
  if (!validMetric(match, params.places) || !(params.now >= Date.parse(sample.checked))) return report;
  // Expire from the oldest match/report date, even when a copy is refreshed.
  const date = match.period.replace(/^Reported /, '').split(' – ')[0];
  const age = params.now - Date.parse(date);
  if (!(age >= 0 && age < days * 86400000)) return report;
  const incoming = report.series.find(item => item.title === title);
  // A lagging roundup can still be within its age limit. Do not roll a
  // verified Bangkok attendance report back to an earlier match.
  if (incoming && (params.city !== 'bangkok' ||
    !(Date.parse(incoming.period.replace(/^Reported /, '')) < Date.parse(date)))) return report;
  const saved = { ...match, period: 'Saved · ' + match.period,
    note: 'No new match report could be verified. ' + match.note };
  return { ...report, archived: true, series: [saved, ...report.series.filter(item => item !== incoming)] };
}

export default cityFeed(withArchive('activity', venueReports), city => city === 'seoul' ? 900 : 21600);
