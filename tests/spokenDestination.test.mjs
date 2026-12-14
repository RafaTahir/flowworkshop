import assert from 'node:assert/strict';
import test from 'node:test';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';
import { spokenDestination } from '../src/features/commerce/spokenDestination.ts';
import { comparisonTopics } from '../src/features/commerce/comparisonTopics.ts';
import { guideFromComparison } from '../src/features/commerce/comparisonLinks.ts';
import { marketWorkbookPricingPath } from '../src/features/commerce/offer.ts';
import { boroughGeography, atlasPath } from '../src/features/nyc/boroughAtlasRoute.ts';
import { cityDataSections, cityReportSections, readCityReportRequest } from '../src/features/cities/cityReportSections.ts';

test('every city can open each nonempty report selection by reviewed voice without a download URL', () => {
  for (const city of releasedCities) {
    for (let mask = 1; mask < 2 ** cityDataSections.length; mask++) {
      const picks = cityReportSections.filter((_, i) => mask & (1 << i));
      const subjects = picks.map(item => item.label).join(' and ');
      const words = 'Excel ' + subjects + ' for ' + city.name;
      const request = spokenDestination(words);
      assert.equal(request?.city, city.id, words);
      const url = new URL(request.href, 'https://example.org');
      assert.equal(url.pathname, cityHubPath(city.id));
      assert.deepEqual(readCityReportRequest(url.hash), { format: 'excel', sections: picks.map(item => item.id) });
      assert.ok(request.label.length <= 180);
      assert.deepEqual(spokenDestination(request.label), request, words);
      assert.deepEqual(spokenDestination(city.name + ' ' + subjects + ' as an Excel workbook'), request, words);
    }
  }
});

test('files, report presets and multiple topics open a preview and preserve the confirmed choice', () => {
  for (const [words, href, label] of [
    ['PDF for NYC', '/cities/new-york#city-report-pdf', 'PDF for New York City'],
    ['Download an Excel workbook for Lagos', '/cities/lagos#city-report-excel', 'Excel for Lagos'],
    ['London pilot kit', '/cities/london#city-report-competition-opportunity', 'Pilot kit in London'],
    ['Demand and spending in Dubai', '/cities/dubai#city-report-demand-spending', 'Demand and spending in Dubai'],
    ['PDF and Excel for KL', '/cities/kuala-lumpur#city-report-zip', 'PDF and Excel for Kuala Lumpur'],
    ['Excel and PDF spending for Tokyo', '/cities/tokyo#city-report-zip-spending', 'PDF and Excel spending for Tokyo'],
    ['Demand, customer spending, and competitors in Paris, please.', '/cities/paris#city-report-demand-spending-competition', 'Market brief in Paris'],
    ['PDF local demand for Sydney', '/cities/sydney#city-report-pdf-demand', 'PDF demand for Sydney'],
    ['Download a PDF of demand and spending in Dubai', '/cities/dubai#city-report-pdf-demand-spending', 'PDF demand and spending for Dubai'],
    ['Demand and spending in London as a PDF', '/cities/london#city-report-pdf-demand-spending', 'PDF demand and spending for London'],
    ['Tokyo spending as an Excel workbook', '/cities/tokyo#city-report-excel-spending', 'Excel spending for Tokyo'],
    ['Mexico City atlas in Excel', '/cities/mexico-city#city-report-excel-atlas', 'Excel city atlas for Mexico City'],
    ['Give me an Excel spreadsheet of the pilot kit for SF', '/cities/san-francisco#city-report-excel-competition-opportunity', 'Excel pilot kit for San Francisco'],
    ['Please prepare demand, spending and competitors in São Paulo as PDF and Excel.', '/cities/sao-paulo#city-report-zip-demand-spending-competition', 'PDF and Excel market brief for São Paulo'],
    ['Can you download the KL market brief as a ZIP?', '/cities/kuala-lumpur#city-report-zip-demand-spending-competition', 'PDF and Excel market brief for Kuala Lumpur'],
    ['Download New York City as a PDF', '/cities/new-york#city-report-pdf', 'PDF for New York City'],
  ]) {
    const action = spokenDestination(words);
    assert.equal(action?.href, href, words);
    assert.equal(action.label, label);
    assert.deepEqual(spokenDestination(label), action);
  }
  for (const words of ['Excel', 'PDF for NYC and LA', 'Demand and unknown in London', 'PDF except demand for London',
    'PDF in Lagos or Dubai', 'PDF and charts for Paris', 'Demand and spending in Berlin vs Paris', 'Not a PDF for NYC'])
    assert.equal(spokenDestination(words), null, words);
  for (const hash of ['#city-report-pdf-', '#city-report-zip-pdf', '#city-report-excel-demand-demand', '#city-report-excel-private'])
    assert.equal(readCityReportRequest(hash), null);
});

test('a named plan opens the same checklist as the city guide, with no automatic download', () => {
  for (const city of releasedCities) {
    for (const words of ['Ninety day plan for ' + city.name, city.name + ' launch plan', 'Open the market entry plan for ' + city.name]) {
      const action = spokenDestination(words);
      assert.equal(action?.href, '/#/entry/' + city.id, words);
      assert.deepEqual(spokenDestination(action.label), action);
    }
  }
});

test('a specific NYC request distinguishes local research, a borough launch plan and a market map', () => {
  for (const { name, id } of boroughGeography) {
    for (const [words, href] of [
      ['Halal investing in ' + name, '/nyc/investing?borough=' + id],
      ['Shariah-compliant investing research for ' + name, '/nyc/investing?borough=' + id],
      [name + ' Islamic investing launch plan', '/nyc/investing/launch-plans/' + id],
      ['Muslim markets in ' + name, atlasPath({ borough: id, layer: 'finance' })],
    ]) {
      const action = spokenDestination(words);
      assert.equal(action?.href, href, words);
      assert.deepEqual(spokenDestination(action.label), action);
    }
  }
  assert.equal(spokenDestination('Show me halal investing in the Bronx')?.href, '/nyc/investing?borough=bronx');
  assert.equal(spokenDestination('NYC halal investing')?.href, '/nyc/investing');
  assert.equal(spokenDestination('Halal investing launch plan for NYC')?.href, '/nyc/investing/launch-plans');
  assert.equal(spokenDestination('Muslim markets in NYC')?.href, '/nyc/muslim-markets');
  for (const words of ['Halal investing', 'London halal investing', 'Queens or Brooklyn halal investing',
    'Map of Staten Island', 'Muslim markets in Paris', 'Queens', 'Not a plan for Toronto', 'Plan for London and Paris',
    'Halal investing in the Bronx and Queens', 'Dubai or Queens halal investing launch plan']) {
    assert.equal(spokenDestination(words), null, words);
  }
});

test('globe shortcuts preserve the city and subject after review', () => {
  for (const [words, city] of [
    ['Could you take me to the Big Apple?', 'new-york'], ['Please show me the SF guide', 'san-francisco'],
    ['the city guide for Bombay', 'mumbai'], ['Show me Ciudad de México', 'mexico-city'],
    ['open market research for Saigon', 'ho-chi-minh-city'], ['H.C.M.C.', 'ho-chi-minh-city'],
    ['C D M X', 'mexico-city'], ['Ho Chi Minh', 'ho-chi-minh-city'],
  ]) assert.equal(spokenDestination(words)?.href, cityHubPath(city), words);
  for (const { name, id } of releasedCities) {
    for (const { label, key } of comparisonTopics) {
      const choice = spokenDestination('Show me ' + label + ' in ' + name);
      assert.equal(choice?.href, guideFromComparison(id, key));
      assert.deepEqual(spokenDestination(choice.label), choice);
    }
  }
});

test('every ordered pair opens the chosen free comparison with just the city IDs and optional topic', () => {
  for (const a of releasedCities) for (const b of releasedCities) {
    if (a.id === b.id) continue;
    const path = marketWorkbookPricingPath({ first: a.id, second: b.id });
    const choice = spokenDestination('Compare ' + a.name + ' and ' + b.name + ', please.');
    assert.deepEqual(choice, { city: a.id, label: a.name + ' vs ' + b.name, href: path });
    assert.deepEqual(spokenDestination(choice.label), choice);
    for (const { key, label } of comparisonTopics) {
      const subject = spokenDestination('Compare ' + label + ' in ' + a.name + ' with ' + b.name);
      assert.equal(subject?.href, path + '&topic=' + key);
      assert.deepEqual(spokenDestination(subject.label), subject);
    }
  }
  assert.equal(spokenDestination('SF versus Tokyo')?.label, 'San Francisco vs Tokyo');
  assert.equal(spokenDestination('Compare spending in NYC and KL')?.label, 'Spending in New York City vs Kuala Lumpur');
  assert.equal(spokenDestination('Competition between NYC & KL')?.label, 'Competitors in New York City vs Kuala Lumpur');
  assert.equal(spokenDestination('Compare population in KL to NYC')?.label, 'Demographics in Kuala Lumpur vs New York City');
});

test('ambiguous, repeated, unsupported and incomplete instructions fall back to the directory', () => {
  for (const answer of [
    'London or Paris', 'London and Paris', 'Not Paris', 'Never open London', 'Compare KL and Kuala Lumpur',
    'Compare Paris and London or Dubai', 'Compare NYC', 'Compare NYC with', 'Compare demand and spending in NYC and SF',
    'Compare Springfield and London', 'NYC versus KL versus Mumbai', 'Spending between London', 'cost in London vs Paris',
    'Compare NYC & Paris & Dubai', 'London?email=personal', 'Compare London and Paris then Tokyo', '',
    'Not a PDF of spending in Dubai', 'Never download Tokyo as a PDF', 'Tokyo except demand as Excel',
    'Demand and missing in Tokyo as a PDF', 'Download a PDF of spending in London and Paris',
    'Tokyo or Osaka spending as Excel', 'Compare demand in NYC and KL as a PDF', 'PDF spending in Tokyo as Excel',
    'Download a PDF of demand', 'Spending as Excel', 'Demand in London as a PDF or Excel',
    'Halal investing in Queens as PDF', 'Demand and spending in London as a PDF then Paris',
  ]) assert.equal(spokenDestination(answer), null, answer);
});
