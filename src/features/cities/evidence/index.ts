import type { ReleasedCityId } from '../../../data/cityReleases.ts'
import { americasLondonEvidence } from './americasLondon.ts'
import { globalEvidence } from './global.ts'
import { pacificEuropeEvidence } from './pacificEurope.ts'
import type { CityMarketEvidence } from './types.ts'

export const cityMarketEvidence: Readonly<Record<ReleasedCityId, CityMarketEvidence>> = {
  ...americasLondonEvidence,
  ...globalEvidence,
  ...pacificEuropeEvidence,
}

export const marketTopics = [
  { key: 'demand', label: 'Local demand' },
  { key: 'competitors', label: 'Competitors' },
  { key: 'regulations', label: 'Regulations' },
  { key: 'demographics', label: 'Demographics' },
] as const
