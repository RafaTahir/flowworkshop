import { comparisonTopics, type ComparisonTopic } from './comparisonResearch.ts';
import { marketWorkbookPricingPath, type MarketWorkbookPair } from './offer.ts';

export const topicOrder = comparisonTopics.map(item => item.key);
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

// A reviewed phrase must match in full. Never guess which subjects the reader meant.
export function spokenTopics(input: string): ComparisonTopic[] | null {
  const text = input.normalize('NFKC').toLowerCase().trim().replace(/[.!?]+$/, '')
    .replace(/\s+/g, ' ').replace(/^please /, '').replace(/^(?:choose|include|select|give me|show me) /, '')
    .replace(/^(?:only|just) /, '').replace(/ please$/, '');
  if (/^(?:everything|full report|all(?: (?:six|6))?(?: topics)?)$/.test(text)) return [...topicOrder];
  const matches = text.split(/\s*(?:,\s*(?:and\s+)?|&|\band\b)\s*/).map(part => names.get(part));
  return matches.includes(undefined) ? null : topicOrder.filter(key => matches.includes(key));
}

export function readIncludedTopics(params: URLSearchParams) {
  const requested = params.get('include')?.split(',');
  if (!requested || requested.length > topicOrder.length || params.getAll('include').length !== 1) return null;
  const subjects = topicOrder.filter(key => requested.includes(key));
  return subjects.length === requested.length ? subjects : null;
}

export function comparisonShareLink(origin: string, pair: MarketWorkbookPair, topic: ComparisonTopic, included: readonly ComparisonTopic[]) {
  const url = new URL(marketWorkbookPricingPath(pair), origin);
  url.searchParams.set('topic', topic);
  if (included.length && (included.length !== 1 || included[0] !== topic)) {
    url.searchParams.set('include', included.join(','));
    url.hash = 'comparison-downloads';
  }
  return url.href;
}

export function comparisonFilename(pair: MarketWorkbookPair, topics: readonly ComparisonTopic[], format: 'pdf' | 'xlsx' | 'zip') {
  const label = topics.length === topicOrder.length ? 'all-topics' : topics.join('-');
  return ['flow', pair.first, pair.second, label].join('-') + '.' + format;
}
