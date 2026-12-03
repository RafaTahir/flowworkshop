import test from 'node:test';
import assert from 'node:assert/strict';
import { NYC_BOROUGHS, NYC_SECTORS, NYC_SOURCES, getNYCSectorBrief, getNYCAtlasBrief, formatNYCSectorBrief, formatNYCAtlasBrief } from '../src/features/nyc/index.ts';
import { NYC_MAP_BOROUGHS, NYC_MAP_FINANCE_VENUES, NYC_MAP_SCHOOLS } from '../src/features/nyc/mapGeometry.ts';
import { summerHalalMeals } from '../src/features/nyc/summerHalalMeals.ts';

const officialSectors = ['11', '21', '22', '23', '31-33', '42', '44-45', '48-49', '51', '52', '53', '54', '55', '56', '61', '62', '71', '72', '81', '92'];

test('the atlas reports the published 2026 summer halal meal footprint by distinct listed address', () => {
  assert.deepEqual(summerHalalMeals.counts, { bronx: 6, brooklyn: 8, manhattan: 6, queens: 8, 'staten-island': 2 });
  assert.equal(summerHalalMeals.total, 30);
  assert.match(summerHalalMeals.method, /distinct addresses.*grouped by the borough/);
  assert.match(summerHalalMeals.limit, /historical service locations.*Meal uptake, order sizes and participants’ religious affiliation/);
  const atlas = getNYCAtlasBrief();
  const notes = formatNYCAtlasBrief();
  const summer = notes.split('SUMMER HALAL MEAL LOCATIONS\n')[1].split('\nAFFILIATION RESEARCH')[0];
  assert.ok(summer.includes('June 29–September 4, 2026 · General summer meal program window'));
  assert.ok(summer.includes('30 listed summer halal meal locations citywide'));
  for (const { id, name } of atlas.boroughs) assert.ok(summer.includes(`${name} · ${summerHalalMeals.counts[id]} listed summer halal meal locations`));
  assert.ok(summer.includes('One Queens location was listed only through August 21, 2026.'));
  for (const url of [
    'https://pwsblobprd.schools.nyc/prd-pws/docs/default-source/school-menus/summer2024halal.pdf#page=1',
    'https://www.schools.nyc.gov/school-life/summer-101',
  ]) {
    assert.ok(atlas.sources.some(source => source.url === url));
    assert.equal(notes.split(url).length - 1, 1);
  }
  assert.ok(atlas.opportunities.find(opportunity => opportunity.title === 'School and institutional meals').body.includes(summerHalalMeals.supplierCheck));
  assert.equal(Object.keys(NYC_MAP_SCHOOLS).length, 5);
});

test('all 20 NYC sectors have separate research and linked official evidence', () => {
  assert.deepEqual(NYC_SECTORS.map(sector => sector.code), officialSectors);
  assert.equal(new Set(NYC_SECTORS.map(sector => sector.pilot)).size, 20);
  assert.ok(NYC_SECTORS.some(sector => sector.code === '92'));
  assert.equal(getNYCSectorBrief('unknown'), null);
  for (const sector of NYC_SECTORS) {
    const brief = getNYCSectorBrief(sector.code);
    assert.equal(brief.rows.length, 5);
    assert.equal(brief.taxableSales.period, 'June–August 2026');
    assert.equal(brief.taxableSales.unit, 'USD');
    assert.ok(brief.taxableSales.amount > 0);
    assert.match(brief.taxableSales.code, /^\d{4}$/);
    for (const section of ['demand', 'competition', 'regulation', 'audience']) {
      assert.ok(brief[section].text.length > 35);
      assert.ok(brief[section].sources.length > 0);
    }
    assert.ok(brief.sources.every(source => source.url.startsWith('https://')));
  }
});

test('agriculture brief and download sum five published USDA county farm counts for 2022', () => {
  const brief = getNYCSectorBrief('11');
  const notes = formatNYCSectorBrief('11');
  const published = [
    ['36005', 'Bronx', 'Bronx', 1], ['36047', 'Kings', 'Brooklyn', 15], ['36061', 'New York', 'Manhattan', 12],
    ['36081', 'Queens', 'Queens', 19], ['36085', 'Richmond', 'Staten Island', 5],
  ];
  assert.match(brief.marketReading, /2022 Census of Agriculture counted 52 farms across New York City/);
  assert.match(brief.marketReading, /covers all farm types.*ask growers how many cases of each variety they can deliver each week/);
  assert.ok(notes.includes(brief.marketReading));
  assert.match(notes, /sold at least \$1,000 of agricultural products in the census year, or normally would have sold that much/);
  for (const [fips, county, borough, count] of published) {
    const url = 'https://data.nass.usda.gov/sites/default/files/publications/agcensus/2022/Online_Resources/County_Profiles/New_York/cp' + fips + '.pdf#page=1';
    const source = brief.sources.find(source => source.url === url);
    assert.ok(source?.title.startsWith(county + ' County'));
    assert.ok(brief.marketReading.includes(borough + ' ' + count));
    assert.ok(notes.includes(url));
    if (fips === '36005') assert.match(source.scope, /withheld the market value of products sold, marked \(D\)/);
  }
  assert.doesNotMatch(formatNYCSectorBrief('42'), /Census of Agriculture counted|cp36005\.pdf/);
});

test('borough records preserve the NYC sourcing cohort and suppression independent of counts', () => {
  const wholesale = getNYCSectorBrief('42');
  const bronx = wholesale.rows.find(row => row.borough.fips === '36005');
  assert.equal(bronx.establishments, 579);
  assert.equal(bronx.jobs, null);
  assert.equal(bronx.annualWages, null);
  assert.equal(bronx.status, 'partly withheld');
  assert.equal(wholesale.totals.jobs, null);
  assert.ok(wholesale.totals.establishments > 579);
  assert.equal(wholesale.cohort, 'Private employers');

  const mining = getNYCSectorBrief('21');
  const staten = mining.rows.find(row => row.borough.fips === '36085');
  assert.deepEqual([staten.establishments, staten.jobs, staten.status], [null, null, 'no row']);
  assert.equal(mining.totals.establishments, null);

  const publicAdministration = getNYCSectorBrief('92');
  assert.equal(publicAdministration.cohort, 'Federal, state and local government');
  assert.ok(publicAdministration.rows.every(row => row.establishments > 0));
  assert.equal(publicAdministration.totals.jobs, null);
});

test('NYC industry exports carry period, units, form of activity, borough values and source rights', () => {
  const text = formatNYCSectorBrief('72');
  assert.match(text, /NAICS 7225/);
  assert.match(text, /June–August 2026 · \$7,779,505,323 USD · preliminary/);
  assert.match(text, /Manhattan \(36061\) · 10,318 establishments/);
  assert.match(text, /2025 annual averages/);
  assert.match(text, /https:\/\/data.bls.gov\/cew\/data\/api\/2025\/a\/area\/36061.csv/);
  assert.match(text, /https:\/\/data\.ny\.gov\/dataset\/OPEN-NY-Terms-Of-Use\/77gx-ii52/);
});

test('borough atlas keeps public meal evidence and licensed geography apart from affiliation sources', () => {
  const brief = getNYCAtlasBrief();
  assert.equal(brief.activity.length, 5);
  assert.equal(brief.boroughs.reduce((sum, borough) => sum + borough.population, 0), 8584629);
  assert.deepEqual(brief.activity.map(row => row.borough.fips), NYC_BOROUGHS.map(row => row.fips));
  for (const item of brief.activity) {
    assert.ok(item.grocery > 0 && item.restaurants > 0 && item.cateringGroup > 0);
    assert.ok(item.school.url.endsWith(item.school.id));
    assert.ok(NYC_MAP_BOROUGHS[item.borough.fips].path.startsWith('M'));
    const [x, y] = NYC_MAP_SCHOOLS[item.school.id];
    assert.ok(x > 0 && x < 540 && y > 0 && y < 460);
  }
  assert.match(brief.religion.reuse, /reserves its rights/);
  assert.match(brief.religion.cityFinding, /3% of New York City adults.*2023/);
  assert.match(brief.religion.queensFinding, /Queens County adults in the same model was 6%/);
  assert.ok(brief.religion.sources.find(source => source.id === 'prri-nyc').use === 'Reference');
  assert.match(brief.religion.comparison, /public-use survey file omits geography/);
  assert.match(brief.religion.congregations, /requires permission to redistribute/);
  assert.ok(brief.religion.sources.find(source => source.id === 'arda-2020-county-archive').use === 'Reference');
  const exportText = formatNYCAtlasBrief();
  assert.ok(exportText.includes(`${brief.religion.cityFinding}\n${brief.religion.queensFinding}`));
  assert.ok(exportText.includes('https://datawrapper.dwcdn.net/MvP8j/1/'));
  assert.equal(exportText.split(brief.religion.queensFinding).length, 2);
  assert.match(exportText, /wider New York metropolitan area/);
  assert.match(exportText, /Curtis High School/);
  assert.match(exportText, /prri\.org\/spotlight\/mapping-new-york/);
  assert.match(exportText, /usreligioncensus\.org\/faq/);
  assert.match(exportText, /Pew Research Center bears no responsibility/);
  for (const { borough, religionReport } of brief.activity) {
    const reportUrl = new URL(religionReport.url);
    assert.equal(reportUrl.origin, 'https://thearda.com');
    assert.equal(reportUrl.pathname, '/us-religion/census/congregational-membership');
    assert.equal(reportUrl.searchParams.get('c'), borough.fips);
    assert.equal(reportUrl.searchParams.get('y'), '2020');
    assert.ok(religionReport.title.includes(borough.county));
    assert.equal(religionReport.use, 'Reference');
    assert.match(religionReport.scope, /children.*per 1,000 people.*total population.*adult self-identification/);
    assert.ok(exportText.includes(religionReport.url));
  }
});

test('finance activity and documented Islamic finance programs retain distinct scopes and sources', () => {
  const atlas = getNYCAtlasBrief();
  assert.deepEqual(atlas.activity.map(row => row.finance.establishments), [421, 1709, 8312, 1404, 345]);
  assert.equal(atlas.activity.find(row => row.borough.fips === '36061').finance.jobs, 331195);
  assert.equal(atlas.activity.find(row => row.borough.fips === '36061').finance.annualWages, 150598516126);
  assert.deepEqual(atlas.financeEvents.map(event => event.boroughFips), ['36061', '36061', '36005', '36081', '36047', '36081']);
  for (const event of atlas.financeEvents) {
    assert.equal(event.format, 'In person');
    assert.equal(event.evidenceType, 'Organizer recap');
    assert.equal(event.source.use, 'Reference');
    if (event.pin) {
      const [x, y] = NYC_MAP_FINANCE_VENUES[event.pin];
      assert.ok(x > 0 && x < 540 && y > 0 && y < 460);
    }
  }
  const queens = atlas.financeEvents.find(event => event.id === 'usbcci');
  assert.equal(queens.pin, null);
  assert.equal(queens.date, 'May 3, 2025');
  assert.match(queens.venue, /Marriott, 102-05 Ditmars Boulevard, East Elmhurst/);
  const exported = formatNYCAtlasBrief();
  assert.ok(exported.indexOf('DOCUMENTED ISLAMIC FINANCE PROGRAMS') < exported.indexOf('GENERAL FINANCE AND INSURANCE'));
  assert.match(exported, /Bronx \(36005\) · 1 documented example\nBrooklyn \(36047\) · 1 documented example\nManhattan \(36061\) · 2 documented examples\nQueens \(36081\) · 2 documented examples\nStaten Island \(36085\) · 0 documented examples/);
  const museum = atlas.financeEvents.find(event => event.id === 'queens-museum-bilalian-night');
  assert.equal(museum.boroughFips, '36081');
  assert.deepEqual(NYC_MAP_FINANCE_VENUES[museum.pin], [370.9, 189.4]);
  assert.ok(atlas.sources.includes(NYC_SOURCES.queensMuseumMap));
  assert.match(exported, /Investing workshop at Bilalian Night · September 23, 2023 · In person · Queens · Queens Museum, New York City Building, Flushing Meadows Corona Park, Queens, NY 11368\nOrganizer recap · The program on Black Muslim heritage/);
  assert.ok(exported.includes(museum.scope + '\n' + NYC_SOURCES.queensMuseumRecap.url + '\n' + NYC_SOURCES.queensMuseumProgram.url));
  const brooklyn = atlas.financeEvents.find(event => event.boroughFips === '36047');
  assert.equal(brooklyn.pin, null);
  assert.equal(brooklyn.venue, 'Industry City, Brooklyn');
  assert.equal(brooklyn.source.publisher, 'AI Sustainable Development Group');
  assert.equal(brooklyn.source.url, 'https://www.aisdg.com/initiatives/habibi-tech');
  assert.ok(atlas.sources.includes(brooklyn.source));
  assert.match(exported, /Housing finance at the Habibi Tech Summit · August 30, 2025 · In person · Brooklyn · Industry City, Brooklyn\nOrganizer recap · /);
  assert.ok(exported.includes(brooklyn.scope + '\n' + brooklyn.source.url));
  assert.match(exported, /GENERAL FINANCE AND INSURANCE · NAICS 52 · Private employers · 2025 annual averages/);
  assert.match(exported, /IFN Investor Americas Forum · June 16, 2026 · In person/);
  assert.match(exported, /Baruch Islamic Finance Conference · September 17, 2026 · In person/);
  assert.match(exported, /MCN financial literacy workshop · May 17, 2026 · In person/);
  assert.match(exported, /https:\/\/baruch-mba\.com\/events/);
  assert.match(exported, /USBCCI Islamic home finance panel · May 3, 2025 · In person · Queens · New York LaGuardia Airport Marriott, 102-05 Ditmars Boulevard, East Elmhurst\nOrganizer recap · .*Demand for an investing subscription requires direct testing\.\nhttps:\/\/usbcci\.org\/usbcci-real-estate-expo-2025-draws-record-crowd-celebrated-as-major-success-in-new-york\//);
});

test('free general financial counseling has a sourced provider for every borough in the export', () => {
  const atlas = getNYCAtlasBrief();
  const exportText = formatNYCAtlasBrief();
  const eventSection = exportText.split('DOCUMENTED ISLAMIC FINANCE PROGRAMS')[1].split('FREE FINANCIAL COUNSELING')[0];
  const counselingSection = exportText.split('FREE FINANCIAL COUNSELING · GENERAL COMMUNITY SERVICES')[1].split('HOUSEHOLD CONTEXT')[0];
  assert.ok(counselingSection.includes('people age 18 or older who live or work in NYC'));
  assert.ok(counselingSection.includes('https://access.nyc.gov/programs/nyc-financial-empowerment-centers/'));
  assert.deepEqual(atlas.activity.map(({ counseling }) => counseling.address), [
    '69 East 167th Street, Bronx, NY 10452',
    '1368 Fulton Street, Brooklyn, NY 11216',
    '37 Avenue B, New York, NY 10009',
    '13-11 40th Avenue, Long Island City, NY 11101',
    '60 Bay Street, Suite 900, Staten Island, NY 10301',
  ]);
  for (const { borough, counseling } of atlas.activity) {
    assert.ok(counselingSection.includes(`${borough.name} (${borough.fips}) · ${counseling.venue}`));
    assert.ok(counselingSection.includes(counseling.address));
    assert.ok(counselingSection.includes(counseling.offering));
    assert.ok(counseling.sources.length > 0);
    assert.ok(counseling.sources.every(source => source.use === 'Reference' && counselingSection.includes(source.url)));
    assert.ok(atlas.financeEvents.every(event => event.title !== counseling.venue));
    assert.ok(!eventSection.includes(counseling.venue));
  }
});

test('2025 ACS household context matches the county files and preserves uncertainty in both exports', () => {
  const atlas = getNYCAtlasBrief();
  const finance = getNYCSectorBrief('52');
  const rows = atlas.activity.map(({ households }) => households);
  assert.deepEqual(finance.households, rows);
  const published = [
    ['0500000US36005', 'Bronx County', 48029, 2373, 551255, 3829, 504342, 5668, '91.5', '0.8'],
    ['0500000US36047', 'Kings County', 84688, 2398, 994702, 6980, 919277, 9597, '92.4', '0.7'],
    ['0500000US36061', 'New York County', 115464, 4195, 827511, 9477, 786770, 9946, '95.1', '0.5'],
    ['0500000US36081', 'Queens County', 88018, 2537, 864508, 6241, 815778, 8616, '94.4', '0.7'],
    ['0500000US36085', 'Richmond County', 96050, 7522, 174613, 2594, 162622, 3502, '93.1', '1.5'],
  ];
  assert.deepEqual(rows.map(row => [
    row.geoid, row.borough.county,
    row.medianIncome.estimate, row.medianIncome.marginOfError,
    row.totalHouseholds.estimate, row.totalHouseholds.marginOfError,
    row.broadbandHouseholds.estimate, row.broadbandHouseholds.marginOfError,
    row.broadbandPercent.estimate.toFixed(1), row.broadbandPercent.marginOfError.toFixed(1),
  ]), published);

  for (const sources of [atlas.sources, finance.sources]) {
    assert.match(sources.find(source => source.id === 'acs-2025-b19013').url, /\/acsdt1y2025-b19013\.dat$/);
    assert.match(sources.find(source => source.id === 'acs-2025-b28002').url, /\/acsdt1y2025-b28002\.dat$/);
    assert.match(sources.find(source => source.id === 'acs-2025-rights').scope, /CC0/);
  }

  for (const exported of [formatNYCAtlasBrief(), formatNYCSectorBrief('52')]) {
    assert.match(exported, /HOUSEHOLD CONTEXT · U\.S\. Census Bureau · 2025 ACS 1-year estimates/);
    assert.match(exported, /2025 inflation-adjusted USD/);
    assert.match(exported, /90% margins of error/);
    assert.match(exported, /Brooklyn · Kings County · 0500000US36047 · \$84,688 ±\$2,398 median income/);
    assert.match(exported, /919,277 ±9,597 with broadband of 994,702 ±6,980 total households · 92\.4% ±0\.7 percentage points/);
    assert.match(exported, /ACS margins of error for derived estimates/);
  }
});

test('cellular-only internet subscription estimates and margins use all households in each county', () => {
  const atlas = getNYCAtlasBrief();
  const finance = getNYCSectorBrief('52');
  const rows = atlas.activity.map(({ households }) => households);
  // ACS B28002_E001/M001 and E006/M006 in county GEO_ID order.
  const published = [
    ['0500000US36005', 551255, 3829, 110554, 6592, '20.055', '1.188'],
    ['0500000US36047', 994702, 6980, 140651, 7921, '14.140', '0.790'],
    ['0500000US36061', 827511, 9477, 120342, 8300, '14.543', '0.989'],
    ['0500000US36081', 864508, 6241, 161489, 7719, '18.680', '0.883'],
    ['0500000US36085', 174613, 2594, 28323, 3447, '16.220', '1.959'],
  ];
  assert.deepEqual(rows.map(row => [
    row.geoid,
    row.totalHouseholds.estimate, row.totalHouseholds.marginOfError,
    row.cellularOnlyHouseholds.estimate, row.cellularOnlyHouseholds.marginOfError,
    row.cellularOnlyPercent.estimate.toFixed(3), row.cellularOnlyPercent.marginOfError.toFixed(3),
  ]), published);

  for (const sources of [atlas.sources, finance.sources]) {
    assert.match(sources.find(source => source.id === 'acs-2025-b28002').scope, /B28002_E001\/M001.*B28002_E006\/M006/);
    assert.equal(sources.find(source => source.id === 'acs-2025-b28002-variables').url, 'https://api.census.gov/data/2025/acs/acs1/groups/B28002.html');
  }
  for (const exported of [formatNYCAtlasBrief(), formatNYCSectorBrief('52')]) {
    assert.equal(exported.match(/^Cellular-only internet subscriptions · /gm)?.length, 5);
    assert.match(exported, /^Cellular-only internet subscriptions · 18\.7% of all households ±0\.9 percentage points \(approximate 90% margin\) · 161,489 ±7,719 of 864,508 ±6,241 households$/m);
    assert.match(exported, /Households can still use other devices or free internet/);
  }
});
