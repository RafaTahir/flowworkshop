import type { ReleasedCityId } from '../../../data/cityReleases.ts'
import { americasLondonEvidence } from './americasLondon.ts'
import { globalEvidence } from './global.ts'
import { pacificEuropeEvidence } from './pacificEurope.ts'
import { pilotRules } from './pilotRules.ts'
import type { CityMarketEvidence } from './types.ts'

const cityEvidence: Record<ReleasedCityId, CityMarketEvidence> = {
  ...americasLondonEvidence,
  ...globalEvidence,
  ...pacificEuropeEvidence,
}

// Guides, comparison previews and downloads all read the same ordering.
for (const id of Object.keys(cityEvidence) as ReleasedCityId[]) {
  const market = cityEvidence[id]
  const first = pilotRules[id]
  // Where an existing check already covers this pilot, the focused wording
  // reuses its full source list. Show that check only once.
  const others = market.regulations.filter(item => item.sources !== first.sources)
  cityEvidence[id] = { ...market, regulations: [first, ...others] }
}

export const cityMarketEvidence: Readonly<Record<ReleasedCityId, CityMarketEvidence>> = cityEvidence

export const marketTopics = [
  { key: 'demand', label: 'Local demand' },
  { key: 'competitors', label: 'Competitors' },
  { key: 'regulations', label: 'Regulations' },
  { key: 'demographics', label: 'Demographics' },
] as const
