import { CITY_BUSINESS } from '../../data/cityBusiness.ts';
import type { GlobeCity, GlobeCityId } from '../../data/globeCities.ts';
import type { CityHubContent, CityLaunchPilot } from './cityHubTypes.ts';

/** Present the existing city research on the same photographic guide and download. */
export function directoryCityHub(city: GlobeCity & { id: GlobeCityId }, pilot: CityLaunchPilot): CityHubContent {
  const business = CITY_BUSINESS[city.id];
  return {
    id: city.id,
    name: city.name,
    heading: city.name + ' market-entry guide',
    description: pilot.introduction,
    boundary: business.summary,
    overview: business.facts.map(fact => ({
      title: fact.label,
      reading: fact.value + ' · ' + fact.detail,
      scope: fact.scope + ' guidance',
      period: 'Source checked ' + fact.checkedAt,
      limit: '',
      sources: [{ title: fact.sourceLabel, publisher: new URL(fact.sourceUrl).hostname, url: fact.sourceUrl }],
    })),
    industries: {
      heading: 'Explore sectors in ' + city.name,
      classification: 'Research themes',
      scope: 'Use these sectors to narrow your first customer interviews.',
      categories: city.industries.map(name => ({ name })),
    },
    priorities: [],
    research: {
      pilot,
      questions: city.launchChecklist,
      sources: city.sources.map(source => ({ title: source.label, publisher: source.scope, url: source.url })),
    },
    phases: [
      { day: 30, title: 'Find the first customers', action: city.launchChecklist[0], outcome: 'Record customer interviews, alternatives and prices.' },
      { day: 60, title: pilot.title, action: pilot.action, outcome: 'Record the costs and results of the first trial.' },
      { day: 90, title: 'Decide whether to expand', action: pilot.measure, outcome: 'Choose whether to expand, revise the offer or stop.' },
    ],
    links: [{ title: city.name + ' business research and launch steps', url: '/#/city/' + city.id + '/launch-path' }],
  };
}
