import { africaEvidence } from './africa.ts'
import { eastAsiaEvidence } from './eastAsia.ts'
import { otherMarketEvidence } from './otherMarkets.ts'
import type { CityMarketEvidence } from './types.ts'

type GlobalCity = 'lagos' | 'nairobi' | 'cape-town' | 'mumbai' | 'shanghai' | 'seoul' | 'tokyo' | 'auckland' | 'dubai'

export const globalEvidence = {
  ...africaEvidence,
  ...eastAsiaEvidence,
  ...otherMarketEvidence,
} satisfies Record<GlobalCity, CityMarketEvidence>
