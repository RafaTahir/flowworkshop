import test from 'node:test';
import assert from 'node:assert/strict';
import { baruchMusaffa, baruchScreeningPractice } from '../src/features/nyc/baruchScreeningPractice.ts';
import { boroughLayerNote, formatBoroughBrief } from '../src/features/nyc/boroughBrief.ts';
import { atlasLayers, atlasPath, boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { formatNYCAtlasBrief, getNYCAtlasBrief, NYC_SOURCES } from '../src/features/nyc/index.ts';
import { queensLanguageAccess } from '../src/features/nyc/queensLanguageAccess.ts';
import { summerHalalMealCount, summerHalalMeals } from '../src/features/nyc/summerHalalMeals.ts';

const origin = 'https://flowworkshop.vercel.app';

test('a trading talk and a separate invitation show outreach without adding an event pin or customer count', () => {
  const atlas = getNYCAtlasBrief();
  const { title, finding, sources } = baruchMusaffa;
  assert.match(finding, /November 10, 2024 recap/);
  assert.match(finding, /advertised another session at Baruch for April 28, 2026/);
  assert.match(finding, /cannot confirm it took place/);
  assert.match(finding, /Neither source reports attendance figures or paid signups/);
  assert.match(sources[0].url, /7261497790080389120/);
  assert.match(sources[1].url, /7452370608299974656/);
  assert.ok(atlas.financeEvents.every(event => !sources.some(source => source.url === event.source.url)));
  const city = formatNYCAtlasBrief();
  for (const field of [title, finding, ...sources.map(source => source.url)]) {
    assert.ok(city.includes(field));
    for (const row of atlas.activity) {
      const id = row.borough.id;
      assert.equal(formatBoroughBrief(id, 'finance').includes(field), id === 'manhattan');
    }
  }
});

test('each borough and layer exports a focused note with one buyer question and the matching public atlas link', () => {
  const entireAtlas = formatNYCAtlasBrief();
  const atlas = getNYCAtlasBrief();
  for (const borough of boroughGeography) {
    const row = atlas.activity.find(item => item.borough.id === borough.id);
    for (const layer of atlasLayers) {
      const brief = formatBoroughBrief(borough.id, layer);
      assert.ok(brief.startsWith(`FLOW / NYC BOROUGH FIELD NOTE\n${borough.name} · ${borough.county} (${borough.fips})\n`));
      assert.match(brief, /\nHOW TO READ IT\n[^\n]+/);
      assert.match(brief, /\nBUYER RESEARCH QUESTION\n[^\n]+\?\n\nSOURCES\n/);
      const [selectedEvidence, demographicContext] = brief.split('\nOPTIONAL DEMOGRAPHIC CONTEXT\n');
      assert.doesNotMatch(selectedEvidence, /thearda\.com/);
      assert.ok(demographicContext.startsWith(`2020 U.S. Religion Census · ${borough.county} · https://thearda.com/us-religion/census/congregational-membership?c=${borough.fips}&t=0&y=2020&y2=0\n`));
      assert.match(demographicContext, /Congregational adherents.*per 1,000 people in the county’s total population/);
      assert.ok(brief.endsWith(origin + atlasPath({ borough: borough.id, layer })));
      assert.equal(brief.includes(origin + '/nyc/investing/launch-plans/' + borough.id), layer === 'finance' || layer === 'affiliation');
      for (const local of boroughLayerNote(row, layer, atlas).localEvidence) {
        for (const detail of [local.period, local.finding, ...local.sources.map(item => item.url)]) {
          assert.ok(entireAtlas.includes(detail) && brief.includes(detail));
        }
      }
    }
  }
  assert.equal(formatNYCAtlasBrief(), entireAtlas);
  assert.throws(() => formatBoroughBrief('unrecognized', 'finance'), /Choose a borough and supported map layer/);
  assert.throws(() => formatBoroughBrief('queens', '__proto__'), /Choose a borough and supported map layer/);
});

test('each affiliation note compares the selected county to the same 2023 city estimate and cites the publisher', () => {
  for (const { id } of boroughGeography) {
    const note = formatBoroughBrief(id, 'affiliation');
    const comparison = id === 'brooklyn' || id === 'queens' ? 'above' : 'below';
    assert.ok(note.includes(comparison + ' the citywide estimate of 3%'));
    assert.match(note, /surveys from 2014 through 2023/);
    assert.ok(note.includes(NYC_SOURCES.prri.url));
    assert.ok(note.endsWith(atlasPath({ borough: id, layer: 'affiliation' })));
  }
});

test('only Queens affiliation adds the separate local survey and its sources to the field note', () => {
  const atlas = getNYCAtlasBrief();
  const { title, period, finding, sources, question } = queensLanguageAccess;
  for (const row of atlas.activity) for (const layer of atlasLayers) {
    const { id } = row.borough;
    const text = formatBoroughBrief(id, layer);
    const expected = id === 'queens' && layer === 'affiliation';
    assert.equal(boroughLayerNote(row, layer, atlas).localEvidence.includes(queensLanguageAccess), expected, id + '/' + layer);
    for (const field of [title, period, finding, ...sources.map(source => source.url)]) {
      assert.equal(text.includes(field), expected, id + '/' + layer + ' · ' + field);
    }
    assert.ok(!text.includes(question));
    if (expected) assert.ok(text.indexOf(title) > text.indexOf(NYC_SOURCES.prriMap.url));
  }
});

test('the Baruch manual belongs to Manhattan finance notes and the citywide pilot resources', () => {
  const atlas = getNYCAtlasBrief();
  const { title, period, finding, sources, question } = baruchScreeningPractice;
  for (const row of atlas.activity) for (const layer of atlasLayers) {
    const id = row.borough.id;
    const expected = id === 'manhattan' && layer === 'finance';
    const { localEvidence } = boroughLayerNote(row, layer, atlas);
    assert.equal(localEvidence.includes(baruchScreeningPractice), expected, id + '/' + layer);

    const text = formatBoroughBrief(id, layer);
    for (const field of [title, period, finding, ...sources.map(source => source.url)]) {
      assert.equal(text.split(field).length - 1, expected ? 1 : 0, id + '/' + layer + ' · ' + field);
    }
    assert.ok(!text.includes(question));
  }

  const manhattan = formatBoroughBrief('manhattan', 'finance');
  assert.match(manhattan, /2 documented programs in this atlas/);
  assert.match(manhattan, /Baruch Islamic Finance Conference/);
  assert.ok(manhattan.indexOf(title) > manhattan.indexOf('\nSOURCES\n'));
  const [programs, resources] = formatNYCAtlasBrief().split('LOCAL RESEARCH FOR AN INVESTING PILOT');
  assert.ok(!programs.includes(title) && resources.includes(title));
});

test('finance preserves the Queens organizer evidence, with separately scoped private employer figures', () => {
  const brief = formatBoroughBrief('queens', 'finance');
  assert.match(brief, /2 documented programs in this atlas/);
  assert.match(brief, /USBCCI Islamic home finance panel · May 3, 2025 · Organizer recap/);
  assert.match(brief, /102-05 Ditmars Boulevard/);
  assert.match(brief, /All covered private employers · 2025 annual averages\n1,404 establishments/);
  assert.match(brief, /https:\/\/data\.bls\.gov\/cew\/data\/api\/2025\/a\/area\/36081\.csv/);
  assert.ok(brief.includes(NYC_SOURCES.usbcci.url));
  assert.ok(brief.includes(NYC_SOURCES.usbcciVenue.url));
  assert.match(brief, /Investing workshop at Bilalian Night · September 23, 2023 · Organizer recap/);
  assert.match(brief, /Black Muslim heritage.*Amana Mutual Funds Trust.*Subscription demand requires separate evidence/);
  for (const source of [NYC_SOURCES.queensMuseumProgram, NYC_SOURCES.queensMuseumRecap, NYC_SOURCES.queensMuseumMap]) {
    assert.equal(brief.split(source.url).length, 2);
    assert.ok(!formatBoroughBrief('manhattan', 'finance').includes(source.url));
    assert.ok(!formatBoroughBrief('queens', 'affiliation').includes(source.url));
  }
  assert.doesNotMatch(brief, /Baruch Islamic Finance Conference|Habibi Tech Summit/);
  assert.match(formatBoroughBrief('staten-island', 'finance'), /Program coverage remains open in these atlas sources/);
});

test('household notes preserve Queens ACS measures, units and uncertainty', () => {
  const brief = formatBoroughBrief('queens', 'households');
  assert.match(brief, /2025 ACS 1-year estimates · U\.S\. Census Bureau · 90% margins of error/);
  assert.match(brief, /Median household income · \$88,018 ±\$2,537 · 2025 inflation-adjusted USD/);
  assert.match(brief, /Broadband · 94\.4% ±0\.7 percentage points \(approximate margin\)/);
  assert.match(brief, /815,778 ±8,616 households with broadband of 864,508 ±6,241 households/);
  assert.match(brief, /Cellular-only internet subscriptions · 18\.7% of all households ±0\.9 percentage points \(approximate 90% margin\) · 161,489 ±7,719 of 864,508 ±6,241 households/);
  assert.match(brief, /Connection quality, religion and investing behavior require separate evidence/);
  assert.ok(brief.includes(NYC_SOURCES.acsIncome.url));
  assert.ok(brief.includes(NYC_SOURCES.acsBroadband.url));
  assert.ok(brief.includes(NYC_SOURCES.acsSubscriptionDefinitions.url));
  assert.ok(brief.endsWith(origin + '/nyc/muslim-markets?borough=queens&layer=households'));
  assert.doesNotMatch(brief, /USBCCI|P\.S\. 182|110,554/);
});

test('the other four layers cite the selected listing or dated observation', () => {
  const counseling = formatBoroughBrief('queens', 'counseling');
  assert.match(counseling, /One free financial counseling listing · checked 2026-12-03\nUrban Upbound/);
  assert.match(counseling, /13-11 40th Avenue/);
  assert.ok(counseling.includes(NYC_SOURCES.urbanUpboundCounseling.url));
  assert.ok(counseling.includes(NYC_SOURCES.counseling.url));

  const school = formatBoroughBrief('queens', 'schools');
  assert.match(school, /One NYC Public Schools menu example · checked 2026-12-03\nP\.S\. 182 Samantha Smith/);
  assert.match(school, /published menu listed halal breakfast and lunch options/);
  assert.match(school, /https:\/\/www\.schools\.nyc\.gov\/schools\/Q182/);

  const restaurants = formatBoroughBrief('queens', 'restaurants');
  assert.match(restaurants, /NAICS 7225 · Private establishments · 2025 annual averages\n5,121 restaurant establishments/);
  assert.match(restaurants, /special food service establishments · NAICS 7223/);
  assert.match(restaurants, /grocery and convenience establishments · NAICS 4451/);
  assert.match(restaurants, /https:\/\/data\.bls\.gov\/cew\/data\/api\/2025\/a\/area\/36081\.csv/);
  assert.doesNotMatch(restaurants, /halal restaurant establishments|P\.S\. 182/);

  const population = formatBoroughBrief('queens', 'population');
  assert.match(population, /2,358,182 residents of all ages · estimated population on July 1, 2025/);
  assert.ok(population.includes(NYC_SOURCES.population.url));
  assert.doesNotMatch(population, /restaurant establishments|with broadband/);
});

test('school notes pair the selected summer roster count with its dates, limits and sources', () => {
  for (const { id } of boroughGeography) {
    const brief = formatBoroughBrief(id, 'schools');
    for (const line of [summerHalalMeals.period, summerHalalMealCount(id), summerHalalMeals.method, summerHalalMeals.limit]) {
      assert.ok(brief.includes(line), id + ' · ' + line);
    }
    for (const source of summerHalalMeals.sources) {
      assert.equal(brief.split(source.url).length - 1, 1, id + ' · ' + source.url);
    }
    assert.equal(brief.includes(summerHalalMeals.queensNote), id === 'queens');
    assert.match(brief, /One NYC Public Schools menu example.*\n.+\nThe published menu listed halal breakfast and lunch options/);
    assert.match(brief, /Citywide purchasing example\nJune 25, 2026.*contract extension request/);
    assert.ok(!formatBoroughBrief(id, 'restaurants').includes(summerHalalMeals.sources[0].url));
  }
});
