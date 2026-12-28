// Manual refresh only, never part of a build. Review periods, sources and the
// diff before committing. Never include personal field tests or receipt proofs.
import { mkdir, writeFile } from 'node:fs/promises';
import { reports } from '../api/market-activity.js';
import { markets } from '../server/marketFeeds/cityFeed.js';

const directory = new URL('../src/features/cities/localMarkets/venueSamples/', import.meta.url);
const marketsToCheck = ['bangkok', 'lagos', 'nairobi', 'ho-chi-minh-city'];
const chosen = process.argv.slice(2);
if (!chosen.every(city => marketsToCheck.includes(city))) throw Error('Specify supported venue markets only');
await mkdir(directory, { recursive: true });
for (const city of chosen.length ? new Set(chosen) : marketsToCheck) {
  const now = Date.now();
  const { series, partial } = await reports({ city, now, places: markets.get(city), signal: AbortSignal.timeout(12000) });
  if (partial || !['footfall','spending'].every(kind => series.some(m => m.kind === kind))) throw Error('Incomplete ' + city);
  const snapshot = { city, checked: new Date(now).toISOString(), series };
  await writeFile(new URL(city + '.json', directory), JSON.stringify(snapshot, null, 2) + '\n');
  console.log(city, series.map(m => m.period).join(' / '));
}
