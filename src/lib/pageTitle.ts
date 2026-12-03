import { GLOBE_CITIES } from '../data/globeCities';
import { boroughPlanTitle, readPlanBorough } from '../features/entry/planBookmarks';
import { getNycResearchMetadata } from './nycResearchMetadata';

const pages: Record<string, string> = {
  '/markets': 'Choose a market',
  '/saved': 'Saved work',
  '/nyc/sources': 'New York research sources',
  '/nyc/compare': 'Compare New York industries',
  '/client': 'Private client workspace',
  '/globe': 'World market guide',
  '/decide': 'Compare shortlisted cities',
  '/plans': 'City plans and strategy',
  '/plan': 'Market plans',
  '/plan/notebook': 'Evidence notebook',
  '/research': 'Market research',
};
const citySections: Record<string, string> = {
  'market-context': 'market context',
  'launch-path': 'launch guide',
};

export function pageTitle(hash: string) {
  const researchPage = getNycResearchMetadata(hash);
  if (researchPage) return researchPage.title;
  const path = hash.replace(/^#/, '').split('?')[0].replace(/\/$/, '');
  let label = Object.prototype.hasOwnProperty.call(pages, path) ? pages[path] : '';
  if (!label) {
    const [, section, id, detail] = path.split('/');
    const city = GLOBE_CITIES.find(item => item.id === id);
    if (city && section === 'city') {
      const part = Object.prototype.hasOwnProperty.call(citySections, detail) ? citySections[detail] : 'guide';
      label = city.name + ' ' + part;
    } else if (city && section === 'entry') {
      const params = new URLSearchParams(hash.split('?')[1]);
      const borough = readPlanBorough(city.id, params.get('industry') ?? '', params.get('borough'));
      label = borough ? boroughPlanTitle(borough) : city.name + ' action plan';
    }
    else if (city && section === 'markets') label = 'Choose an industry in ' + city.name;
    else if (section === 'research') label = pages['/research'];
    else if (path === 'city-directory') label = pages['/globe'];
  }
  return label ? label + ' · Flow' : 'Flow — Market-entry plans';
}
