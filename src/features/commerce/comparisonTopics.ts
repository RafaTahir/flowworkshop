// Shared by the globe and the comparison page without loading the research data.
export const comparisonTopics = [
  { key: 'demand', label: 'Local demand', note: 'Each chart uses its own scale. Check the market, area and dates before comparing demand.' },
  { key: 'spending', label: 'Spending', note: 'Each chart uses its own scale. Check the units, currency and period before comparing spending.' },
  { key: 'competitors', label: 'Competitors', note: 'Review the offers, prices and sales channels in each market. Each chart has its own scale.' },
  { key: 'demographics', label: 'Demographics', note: 'Both charts use the same population scale and the UN definition of an urban centre.' },
  { key: 'regulations', label: 'Regulations', note: 'Each check covers the featured pilot. Confirm local rules with the authority and booking terms with the venue.' },
  { key: 'opportunity', label: 'Pilot ideas', note: 'Each pilot tests an assumption about the featured market. Use the sources to check the reasoning behind it.' },
] as const;

export type ComparisonTopic = typeof comparisonTopics[number]['key'];

const names = new Map<string, ComparisonTopic>(comparisonTopics.flatMap(({ key, label }) =>
  [[key, key], [label.toLowerCase(), key]] as [string, ComparisonTopic][]));
for (const [key, options] of Object.entries({
  demand: ['market demand', 'customer demand'],
  spending: ['customer spending', 'consumer spending', 'spend'],
  competitors: ['competition', 'local competitors', 'competitive landscape'],
  demographics: ['population', 'people'],
  regulations: ['rules', 'regulation', 'local rules', 'government regulations'],
  opportunity: ['pilot', 'pilot idea', 'pilot tests', 'pilots', 'opportunities'],
} satisfies Record<ComparisonTopic, string[]>)) {
  for (const text of options) names.set(text, key as ComparisonTopic);
}

export function comparisonSubject(words: string) {
  return names.get(words);
}
