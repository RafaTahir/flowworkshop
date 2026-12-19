import { cityHubSections } from './cityHubPresentation.ts';
import { cityHubContent } from './cityHubContent.ts';
import { businessAnchor, householdNames, householdSection, mapNames, mapSection, reachNames, reachSection } from './cityReportSections.ts';
import { businessAliases, businessLabel, businessTopics, screeningChoices } from './businessCatalog.ts';
import { screeningPilotPath } from '../pilot/screeningPilotRoute.ts';
import { cityAtlasSection } from './cityAtlasModel.ts';
import { marketTopics } from './evidence/index.ts';
import { marketSignalSections } from './marketSignals/index.ts';
import { atlasBasePath, atlasPath, boroughGeography } from '../nyc/boroughAtlasRoute.ts';
import type { ReleasedCityId } from '../../data/cityReleases.ts';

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

export function businessJumps(city: ReleasedCityId) {
  return cityHubContent[city].priorities.map(({ id, title }) => ({
    id: businessAnchor(id), label: businessLabel(id), title, aliases: [businessLabel(id), ...businessAliases[id]],
  }));
}
const boroughMaps = new Map<string, string>();
for (const row of boroughGeography) {
  const borough = row.name.toLowerCase();
  for (const phrase of [borough, borough + ' map', 'map of ' + borough, 'borough map for ' + borough, 'muslim markets in ' + borough]) {
    boroughMaps.set(phrase, atlasPath({ borough: row.id, layer: 'finance' }));
  }
}
export const newYorkShortcuts = [
  { label: 'Halal investing', href: '/nyc/investing#fi-demand', aliases: [
    'halal investing research', 'islamic investing', 'shariah investing', 'sharia investing',
    'shariah compliant investing', 'sharia compliant investing',
  ] },
  { label: 'Borough map', href: atlasBasePath, aliases: [
    'boroughs', 'map of the boroughs', 'muslim markets', 'muslim market map', 'muslim markets by borough',
  ] },
  { ...screeningChoices.prices, href: '#market-screening' },
];
function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().trim().replace(/[.!?]+$/, '').replace(/[-‐‑–]/g, ' ').replace(/\s+/g, ' ');
}

for (const item of [...guideJumps, ...researchJumps, ...marketSignalSections]) names.set(normalize(item.label), item.id);
for (const section of cityGuideTabs) names.set(normalize(section.title), section.id);
for (const [id, alternatives] of Object.entries({
  'market-demand': ['local demand', 'customer demand', 'market demand'],
  [reachSection.id]: reachNames,
  [mapSection.id]: mapNames,
  'market-spending': ['customer spending', 'consumer spending', 'spend'],
  [householdSection.id]: householdNames,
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
export function spokenGuideSection(answer: string, city?: ReleasedCityId) {
  const section = normalize(answer).replace(/^please /, '')
    .replace(/^(?:jump to|go to|show me|show|open|take me to|let me see|i want to see) /, '')
    .replace(/^the /, '').replace(/ please$/, '').replace(/ section$/, '');
  if (city === 'new-york') {
    if (section === normalize(screeningChoices.annual.label) || screeningChoices.annual.aliases.includes(section)) {
      return 'business-finance-costs';
    }
    if (section === normalize(screeningChoices.test.label) || screeningChoices.test.aliases.includes(section)) return screeningPilotPath();
    const page = newYorkShortcuts.find(link => normalize(link.label) === section || link.aliases.includes(section));
    if (page) return page.href.startsWith('#') ? page.href.slice(1) : page.href;
    const map = boroughMaps.get(section);
    if (map) return map;
  }
  if (city) {
    for (const business of businessJumps(city)) {
      if (normalize(business.title) === section) return business.id;
      for (const alias of business.aliases) {
        const name = normalize(alias);
        if (section === name) return business.id;
        for (const topic of businessTopics) {
          if (section === name + ' ' + topic || section === topic + ' for ' + name) return business.id + '-' + topic;
        }
      }
    }
  }
  return names.get(section) ?? null;
}
