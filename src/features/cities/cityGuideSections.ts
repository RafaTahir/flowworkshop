import { cityHubSections } from './cityHubPresentation.ts';
import { cityHubContent } from './cityHubContent.ts';
import { businessAnchor } from './cityReportSections.ts';
import { businessLabel } from './businessCatalog.ts';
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
const businessAliases = {
  finance: ['investing', 'finance and investing', 'stock screening', 'shariah stock screening', 'sharia stock screening'],
  'digital-services': ['digital', 'digital tools'],
  retail: ['retail trade', 'retail opportunity'],
  'food-service': ['food', 'food services', 'foodservice'],
};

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
  { label: 'Screening prices', href: '#market-screening', aliases: [
    'stock screening prices', 'stock screening costs', 'halal screening prices', 'shariah screening prices',
    'monthly screening prices', 'screening costs',
  ] },
];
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
export function spokenGuideSection(answer: string, city?: ReleasedCityId) {
  const section = normalize(answer).replace(/^please /, '')
    .replace(/^(?:jump to|go to|show me|show|open|take me to|let me see|i want to see) /, '')
    .replace(/^the /, '').replace(/ please$/, '').replace(/ section$/, '');
  if (city === 'new-york') {
    if (['annual plans', 'annual screening prices', 'yearly screening prices', 'monthly vs yearly', 'annual subscription prices'].includes(section)) {
      return 'business-finance-costs';
    }
    if (['customer test', 'screening test', 'stock screening test', 'price test', 'one question test'].includes(section)) return screeningPilotPath();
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
        for (const topic of ['demand', 'competition', 'costs', 'rules']) {
          if (section === name + ' ' + topic || section === topic + ' for ' + name) return business.id + '-' + topic;
        }
      }
    }
  }
  return names.get(section) ?? null;
}
