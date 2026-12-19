import { cityHubBriefFilename, cityHubBriefPath, cityHubPlanPath, isReleasedCity, releasedCities, type ReleasedCityId } from '../../data/cityReleases.ts';
import { homeInvestingPlanLink } from '../entry/boroughInvestingRoute.ts';
import { nycStarterChecklist } from '../entry/planMetadata.ts';
import { cityMarketEvidence, marketTopics } from './evidence/index.ts';
import { marketSignals } from './marketSignals/index.ts';
import { reachSources } from './marketSignals/customerReach.ts';
import { localSources } from './localMarkets/data.ts';
import { householdBudgets } from './marketSignals/householdBudgets.ts';
import { atlasMeasures, atlasSources } from './cityAtlasModel.ts';
import { screeningBenchmark } from './marketSignals/newYorkInvesting.ts';
import { cityHubContent } from './cityHubContent.ts';
import type { CityHubContent, CityHubLink, CityHubPriority } from './cityHubTypes.ts';

export const cityHubSections = [
  { id: 'city-local-market', title: 'The local market', nav: 'Local market' },
  { id: 'city-industry-priorities', title: 'Business opportunities', nav: 'Opportunities' },
  { id: 'city-launch-checklist', title: 'Your first 90 days', nav: '90-day plan' },
  { id: 'city-market-context', title: 'Market context', nav: 'Market context' },
  { id: 'city-industry-coverage', title: 'Industry coverage', nav: 'Industries' },
  { id: 'city-research-sources', title: 'Research sources', nav: 'Sources' },
] as const;

export const cityFlyoverMobile = '(max-width: 720px)';
export const cityHubMainId = 'city-hub-main';

export function cityFlyoverMedia(cityId: ReleasedCityId) {
  const prefix = '/cities/flyovers/' + cityId;
  return {
    mobilePoster: prefix + '-mobile.webp',
    desktopPoster: prefix + '-desktop.webp',
    mobileVideo: prefix + '-mobile.mp4',
    desktopVideo: prefix + '-desktop.mp4',
  };
}

export { cityHubPlanPath };

export function cityHubGuide(cityId: string) {
  if (!isReleasedCity(cityId)) return null;
  const guide = cityHubContent[cityId];
  const download = { title: 'Download city guide', url: cityHubBriefPath(cityId), filename: cityHubBriefFilename(cityId) };
  const plan = {
    title: cityId === 'new-york' ? 'Open the New York market-entry plan' : 'Open the 90-day market-entry plan',
    url: cityHubPlanPath(cityId),
  };
  const investing = cityId === 'new-york' ? homeInvestingPlanLink : null;
  const starter = cityId === 'new-york' ? nycStarterChecklist : null;
  const nextLinks: CityHubLink[] = [{ title: 'Saved work', url: '/#/saved' }];
  const city = releasedCities.find(item => item.id === cityId);
  if (city?.countryId) nextLinks.unshift({ title: 'Open the Southeast Asia entry planner', url: '/#/plan' });
  if (cityId === 'new-york') nextLinks.unshift({ title: 'New York planning overview', url: '/#/nyc' });
  nextLinks.push({ title: 'Flyover credits', url: '/cities/flyovers/credits.txt' });
  return {
    guide,
    market: cityMarketEvidence[cityId],
    download,
    plan,
    media: cityFlyoverMedia(cityId),
    investing,
    starter,
    related: [...new Map([...guide.links, ...nextLinks]
      .filter(link => link.url !== investing?.url && link.url !== starter?.path)
      .map(link => [link.url, link])).values()],
  };
}

export function cityHubPriorityEvidence(priority: CityHubPriority) {
  return [
    { label: 'Demand', evidence: priority.demand },
    { label: 'Competition', evidence: priority.competition },
    { label: 'Costs', evidence: priority.cost },
    { label: 'Rules', evidence: priority.rules },
  ];
}

export function cityHubSources(guide: CityHubContent) {
  const market = cityMarketEvidence[guide.id];
  const { demand, spending, competition, rivals } = marketSignals[guide.id];
  const sources = [
    ...[...localSources(guide.id), ...reachSources, householdBudgets[guide.id].source].map(item => ({
      ...item, publisher: new URL(item.url).hostname.replace(/^www\./, ''),
    })),
    ...atlasMeasures.flatMap(({ key, label }) => atlasSources(guide.id, key).links.map(link => ({
      title: label + ' · ' + link.label, url: link.url, publisher: new URL(link.url).hostname.replace(/^www\./, ''),
    }))),
    ...[...demand.sources, ...spending.sources, ...competition.sources, ...(guide.id === 'new-york' ? screeningBenchmark.sources : []), ...rivals.map(rival => rival.source)].map(source => ({
      ...source, publisher: new URL(source.url).hostname.replace(/^www\./, ''),
    })),
    ...marketTopics.flatMap(({ key }) => market[key].flatMap(item =>
      item.sources.map(source => ({ ...source, publisher: new URL(source.url).hostname.replace(/^www\./, '') })),
    )),
    ...guide.overview.flatMap(item => item.sources),
    ...(guide.industries.source ? [guide.industries.source] : []),
    ...(guide.research?.sources ?? []),
    ...guide.priorities.flatMap(priority => cityHubPriorityEvidence(priority).flatMap(item => item.evidence.sources)),
  ];
  return [...new Map(sources.map(source => [source.url, source])).values()];
}
