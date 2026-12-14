import { cityHubSections } from './cityHubPresentation.ts';
import { cityAtlasSection } from './cityAtlasModel.ts';
import { marketTopics } from './evidence/index.ts';
import { marketSignalSections } from './marketSignals/index.ts';

export const cityGuideTop = 'city-guide-top';
export const cityGuideTabs = [cityHubSections[0], cityAtlasSection, ...cityHubSections.slice(1)];
export const researchJumps = [
  ...marketSignalSections.map(({ id, label }) => ({ id, label: id === 'market-opportunity' ? 'Pilot idea' : label })),
  ...marketTopics.filter(({ key }) => key === 'regulations' || key === 'demographics')
    .map(({ key, label }) => ({ id: 'city-market-' + key, label })),
];
export const guideJumps = [
  ...cityGuideTabs.map(({ id, nav }) => ({ id, label: nav })),
  { id: cityGuideTop, label: 'Back to top' },
];

const names = new Map<string, string>();
function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().trim().replace(/[.!?]+$/, '').replace(/[-‐‑–]/g, ' ').replace(/\s+/g, ' ');
}

for (const item of [...guideJumps, ...researchJumps, ...marketSignalSections]) names.set(normalize(item.label), item.id);
for (const section of cityGuideTabs) names.set(normalize(section.title), section.id);
for (const [id, alternatives] of Object.entries({
  'market-demand': ['local demand', 'customer demand', 'market demand'],
  'market-spending': ['customer spending', 'consumer spending', 'spend'],
  'market-competition': ['competitors', 'local competitors', 'competitive landscape'],
  'market-opportunity': ['pilot', 'opportunity to test', 'market opportunity'],
  'city-market-regulations': ['rules', 'local regulations', 'government regulations'],
  'city-market-demographics': ['local demographics', 'customer demographics'],
  'city-data': ['atlas', 'population', 'city numbers'],
  'city-launch-checklist': ['plan', 'ninety day plan', 'first 90 days', '90 days', 'launch plan', 'checklist'],
  'city-industry-coverage': ['industry list'],
  'city-research-sources': ['references', 'citations'],
  [cityGuideTop]: ['top', 'top of the page'],
})) {
  for (const alternative of alternatives) names.set(alternative, id);
}

// A navigation request must identify exactly one destination. Never take a partial match.
export function spokenGuideSection(answer: string) {
  const section = normalize(answer).replace(/^please /, '')
    .replace(/^(?:jump to|go to|show me|show|open|take me to|let me see|i want to see) /, '')
    .replace(/^the /, '').replace(/ please$/, '').replace(/ section$/, '');
  return names.get(section) ?? null;
}
