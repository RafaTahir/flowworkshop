import test from 'node:test';
import assert from 'node:assert/strict';
import { NYC_BOROUGHS, NYC_SECTORS, getNYCSectorBrief, getNYCAtlasBrief, formatNYCSectorBrief, formatNYCAtlasBrief } from '../src/features/nyc/index.ts';
import { NYC_MAP_BOROUGHS, NYC_MAP_FINANCE_VENUES, NYC_MAP_SCHOOLS } from '../src/features/nyc/mapGeometry.ts';

const officialSectors = ['11', '21', '22', '23', '31-33', '42', '44-45', '48-49', '51', '52', '53', '54', '55', '56', '61', '62', '71', '72', '81', '92'];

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
  assert.match(text, /https:\/\/data.ny.gov\/download\/77gx-ii52\/application\/pdf/);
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
  assert.ok(brief.religion.sources.find(source => source.id === 'prri-nyc').use === 'Reference');
  assert.match(brief.religion.comparison, /public-use survey file omits geography/);
  assert.match(brief.religion.congregations, /requires permission to redistribute/);
  assert.ok(brief.religion.sources.find(source => source.id === 'arda-2020-county-archive').use === 'Reference');
  const exportText = formatNYCAtlasBrief();
  assert.match(exportText, /wider New York metropolitan area/);
  assert.match(exportText, /Curtis High School/);
  assert.match(exportText, /prri\.org\/spotlight\/mapping-new-york/);
  assert.match(exportText, /usreligioncensus\.org\/faq/);
  assert.match(exportText, /Pew Research Center bears no responsibility/);
  assert.doesNotMatch(exportText, /Queens County.*6%/);
});

test('finance activity and documented Islamic finance programs retain distinct scopes and sources', () => {
  const atlas = getNYCAtlasBrief();
  assert.deepEqual(atlas.activity.map(row => row.finance.establishments), [421, 1709, 8312, 1404, 345]);
  assert.equal(atlas.activity.find(row => row.borough.fips === '36061').finance.jobs, 331195);
  assert.equal(atlas.activity.find(row => row.borough.fips === '36061').finance.annualWages, 150598516126);
  assert.deepEqual(atlas.financeEvents.map(event => event.boroughFips), ['36061', '36061', '36005']);
  for (const event of atlas.financeEvents) {
    assert.equal(event.format, 'In person');
    assert.match(event.date, /2026$/);
    assert.equal(event.source.use, 'Reference');
    if (event.pin) {
      const [x, y] = NYC_MAP_FINANCE_VENUES[event.pin];
      assert.ok(x > 0 && x < 540 && y > 0 && y < 460);
    } else {
      assert.match(event.venue, /borough-level record/);
    }
  }
  const exported = formatNYCAtlasBrief();
  assert.match(exported, /GENERAL FINANCE AND INSURANCE · NAICS 52 · Private employers · 2025 annual averages/);
  assert.match(exported, /IFN Investor Americas Forum · June 16, 2026 · In person/);
  assert.match(exported, /Baruch Islamic Finance Conference · September 17, 2026 · In person/);
  assert.match(exported, /MCN financial literacy workshop · May 17, 2026 · In person/);
  assert.match(exported, /https:\/\/baruch-mba\.com\/events/);
});

test('free general financial counseling has a sourced provider for every borough in the export', () => {
  const atlas = getNYCAtlasBrief();
  const exportText = formatNYCAtlasBrief();
  const eventSection = exportText.split('DOCUMENTED ISLAMIC FINANCE PROGRAMS')[1].split('FREE FINANCIAL COUNSELING')[0];
  const counselingSection = exportText.split('FREE FINANCIAL COUNSELING · GENERAL COMMUNITY SERVICES')[1].split('FOOD AND GROCERY')[0];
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
