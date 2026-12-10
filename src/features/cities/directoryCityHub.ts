import { CITY_BUSINESS } from '../../data/cityBusiness.ts';
import type { GlobeCity, GlobeCityId } from '../../data/globeCities.ts';
import type { CityHubContent } from './cityHubTypes.ts';

/** Present the existing city research on the same photographic guide and download. */
export function directoryCityHub(city: GlobeCity & { id: GlobeCityId }): CityHubContent {
  const business = CITY_BUSINESS[city.id];
  return {
    id: city.id,
    name: city.name,
    heading: city.name + ' market-entry guide',
    description: city.tagline,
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
      questions: city.launchChecklist,
      sources: city.sources.map(source => ({ title: source.label, publisher: source.scope, url: source.url })),
    },
    phases: [
      { day: 30, title: 'Find the first customers', action: city.launchChecklist[0], outcome: 'Record customer interviews, alternatives and prices.' },
      { day: 60, title: 'Run one small pilot', action: business.launchSteps[0].detail, outcome: 'Test one offer and record how many customers buy.' },
      { day: 90, title: 'Decide whether to expand', action: 'Compare sales, costs and repeat orders with your pilot target.', outcome: 'Choose whether to expand, revise the offer or stop.' },
    ],
    links: [{ title: city.name + ' business research and launch steps', url: '/#/city/' + city.id + '/launch-path' }],
  };
}
