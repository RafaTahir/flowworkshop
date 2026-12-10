export interface MarketFinding {
  title: string
  detail: string
  scope: string
  period: string
  sources: readonly { title: string; url: string }[]
}

export type CityMarketEvidence = Record<
  'demand' | 'competitors' | 'regulations' | 'demographics',
  readonly MarketFinding[]
>
