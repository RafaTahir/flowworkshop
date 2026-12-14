import { zipSync } from 'fflate';
import { releasedCities, type ReleasedCityId } from '../src/data/cityReleases.ts';
import { validateMarketRegion, type MarketRegion } from '../src/data/marketRegions.ts';
import { marketKitIndexPdf } from '../src/features/entry/marketKitIndexPdf.ts';

export interface MarketKitInputs {
  regionReport: (format: 'pdf' | 'xlsx') => Promise<Uint8Array>;
  cityFiles: (id: ReleasedCityId) => Promise<Record<string, Uint8Array>>;
}

// Only the public catalog supplies folder names and contents. No user state or
// paid comparison is required to prepare this archive during the Vite build.
export async function buildMarketKit(region: MarketRegion, inputs: MarketKitInputs) {
  validateMarketRegion(region.ids, region.name);
  const files: Record<string, Uint8Array> = {
    '00 Start here.pdf': marketKitIndexPdf(region),
    '01 Market brief.pdf': await inputs.regionReport('pdf'),
    '02 Market tracker.xlsx': await inputs.regionReport('xlsx'),
  };
  for (const id of region.ids) {
    const folder = releasedCities.find(city => city.id === id)!.name;
    const entries = await inputs.cityFiles(id);
    for (const [name, file] of Object.entries(entries)) {
      files[folder + '/' + name] = file;
    }
  }
  return zipSync(files, { level: 3 });
}
