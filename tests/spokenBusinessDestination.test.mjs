import assert from 'node:assert/strict';
import test from 'node:test';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';
import { businessAliases, businessLabel, cityBusinesses } from '../src/features/cities/businessCatalog.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { spokenGuideSection } from '../src/features/cities/cityGuideSections.ts';
import { spokenDestination } from '../src/features/commerce/spokenDestination.ts';

function review(words, city, label, href) {
  const destination = { city, label, href };
  assert.deepEqual(spokenDestination(words), destination, words);
  assert.deepEqual(spokenDestination(label), destination, label);
}

test('all 72 business guides and their four evidence sections round-trip through the voice confirmation', () => {
  const anchors = new Set();
  for (const { id, name } of releasedCities) {
    const businesses = cityBusinesses(id);
    assert.deepEqual(businesses, cityHubContent[id].priorities.map(priority => priority.id));
    for (const business of businesses) {
      const label = businessLabel(business);
      const href = cityHubPath(id) + '#business-' + business;
      anchors.add(href);
      review(name + ' ' + label, id, label + ' in ' + name, href);
      for (const alias of businessAliases[business]) {
        review(alias + ' in ' + name, id, label + ' in ' + name, href);
      }
      for (const topic of ['demand', 'competition', 'costs', 'rules']) {
        const section = topic + ' for ' + label;
        const target = href + '-' + topic;
        assert.equal(cityHubPath(id) + '#' + spokenGuideSection(section, id), target);
        review(section + ' in ' + name, id, label + ' ' + topic + ' in ' + name, target);
        assert.equal(spokenDestination(name + ' ' + label + ' ' + topic)?.href, target);
      }
    }
  }
  assert.equal(anchors.size, 72);
});

test('short city names and polite commands still require one exact business and location', () => {
  review('Could you show me retail costs in London, please?', 'london', 'Retail costs in London', '/cities/london#business-retail-costs');
  review('competition for retail in Toronto', 'toronto', 'Retail competition in Toronto', '/cities/toronto#business-retail-competition');
  review('Take me to the foodservice rules for K L', 'kuala-lumpur', 'Food service rules in Kuala Lumpur', '/cities/kuala-lumpur#business-food-service-rules');
  review('Open Mexico City digital tools', 'mexico-city', 'Digital services in Mexico City', '/cities/mexico-city#business-digital-services');
  review('SF demand for digital', 'san-francisco', 'Digital services demand in San Francisco', '/cities/san-francisco#business-digital-services-demand');
});

test('New York keeps annual billing, monthly prices, screening trials and investing research distinct', () => {
  for (const [words, label, href] of [
    ['NYC annual screening prices', 'Annual screening prices', '/cities/new-york#business-finance-costs'],
    ['Yearly screening prices for New York', 'Annual screening prices', '/cities/new-york#business-finance-costs'],
    ['New York screening test', 'Screening test', '/nyc/investing/pilot'],
    ['Show me the stock screening test in NYC', 'Screening test', '/nyc/investing/pilot'],
    ['NYC monthly screening prices', 'Screening prices', '/cities/new-york#market-screening'],
    ['NYC stock screening costs', 'Screening prices', '/cities/new-york#market-screening'],
    ['NYC Shariah stock screening', 'Finance', '/cities/new-york#business-finance'],
    ['NYC halal investing', 'Halal investing', '/nyc/investing'],
  ]) review(words, 'new-york', label + ' in New York City', href);
});

test('unsupported business, extra choices, negation and business file requests never open a guide', () => {
  for (const words of [
    'retail', 'food service rules', 'annual screening prices', 'screening test in Queens', 'finance in Toronto',
    'digital services in New York', 'NYC digital demand', 'Tokyo screening test', 'annual screening prices for London',
    'food service in Lisbon', 'retail and food service in NYC', 'London retail or finance', 'Paris or London retail',
    'competition for retail in Toronto and Sydney', 'retail costs and rules in London', 'compare retail in NYC vs Toronto',
    'do not open retail in London', 'not London retail', 'show me retail except London', 'open retail in London next',
    'download retail for London', 'London retail PDF', 'retail in Dubai as Excel', 'PDF for NYC annual screening prices',
    'workbook for New York screening test', 'ZIP of competition for retail in Toronto', 'download a food service guide in Paris',
  ]) assert.equal(spokenDestination(words), null, words);
});
