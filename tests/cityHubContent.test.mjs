import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { releasedCities } from '../src/data/cityReleases.ts';
import { GLOBE_CITIES } from '../src/data/globeCities.ts';
import { CITY_BUSINESS } from '../src/data/cityBusiness.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { NYC_SECTOR_CODES, NYC_SECTOR_NAMES } from '../src/features/nyc/sectorNames.ts';
import { nycStarterChecklist } from '../src/features/entry/planMetadata.ts';

const evidenceFields = ['demand', 'competition', 'cost', 'rules'];

test('every globe city has a portable guide with local research and a 90-day plan', () => {
  assert.deepEqual(releasedCities, GLOBE_CITIES);
  assert.deepEqual(Object.keys(cityHubContent).sort(), GLOBE_CITIES.map(({ id }) => id).sort());
  assert.deepEqual(JSON.parse(JSON.stringify(cityHubContent)), cityHubContent);
  for (const [id, guide] of Object.entries(cityHubContent)) {
    assert.equal(guide.id, id);
    assert.match(guide.heading, /market-entry guide$/);
    assert.ok(guide.boundary.length > 0);
    assert.deepEqual(guide.phases.map(phase => phase.day), [30, 60, 90]);
    for (const { title, action, outcome } of guide.phases) assert.ok(title && action && outcome);
    if (guide.research) {
      const city = GLOBE_CITIES.find(city => city.id === id);
      assert.deepEqual(guide.research.questions, city.launchChecklist);
      assert.deepEqual(guide.industries.categories.map(item => item.name), city.industries);
      assert.deepEqual(guide.research.sources.map(item => item.url), city.sources.map(item => item.url));
      assert.equal(guide.overview.length, CITY_BUSINESS[id].facts.length);
    } else {
      assert.ok(guide.industries.directory?.url);
      assert.equal(new URL(guide.industries.source.url).protocol, 'https:');
    }
    assert.deepEqual(guide.priorities.map(priority => priority.id), [id === 'new-york' ? 'finance' : 'digital-services', 'retail', 'food-service'], id);
    const allEvidence = [...guide.overview, ...guide.priorities.flatMap(priority => {
      assert.ok(priority.scope && priority.test);
      for (const field of evidenceFields) assert.ok(priority[field].limit, id + ' ' + priority.id + ' ' + field);
      return evidenceFields.map(field => priority[field]);
    })];
    for (const item of allEvidence) {
      assert.ok(item.title && item.scope && item.period && item.reading);
      if (!guide.research) assert.ok(item.limit);
      assert.ok(item.sources.length > 0);
      for (const source of item.sources) assert.ok(source.publisher && source.title && new URL(source.url).protocol === 'https:');
    }
  }
});

test('every public city has an in-budget desktop and mobile poster and MP4', async () => {
  const manifest = JSON.parse(await readFile(new URL('../src/features/cities/cityPhotography.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(manifest).sort(), GLOBE_CITIES.map(city => city.id).sort());
  for (const { id } of releasedCities) {
    for (const [size, imageLimit, videoLimit] of [['mobile', 120, 750], ['desktop', 200, 1536]]) {
      const base = `../public/cities/flyovers/${id}-${size}`;
      const [poster, clip] = await Promise.all(['webp', 'mp4'].map(ext =>
        readFile(new URL(base + '.' + ext, import.meta.url))));
      assert.equal(poster.toString('ascii', 8, 12), 'WEBP', base);
      assert.equal(clip.toString('ascii', 4, 8), 'ftyp', base);
      assert.ok(poster.length <= imageLimit * 1024, base + ': poster size');
      assert.ok(clip.length <= videoLimit * 1024, base + ': clip size');
    }
  }
});

test('NYC lists all 20 official sector routes and keeps different measures separate', () => {
  const guide = cityHubContent['new-york'];
  assert.deepEqual(guide.industries.categories, NYC_SECTOR_CODES.map(code => ({ code, name: NYC_SECTOR_NAMES[code], url: '/nyc/industries/' + code })));
  const [finance, retail, food] = guide.priorities;
  assert.match(finance.demand.scope, /New York State.*500 adults/);
  assert.match(finance.demand.reading, /38%/);
  assert.match(finance.cost.reading, /US\$14\.99.*US\$20/);
  assert.match(finance.cost.reading, /US\$60.*US\$4\.99\/month.*US\$19\.99\/year.*US\$6\.99\/month.*US\$29\.99\/year/);
  assert.ok(finance.cost.sources.some(({ url }) => url === 'https://www.getpenny.org/'));
  assert.ok(finance.rules.sources.some(({ url }) => url === 'https://ag.ny.gov/investment-advisers-faq'));
  for (const [area, code, dollars, places] of [
    [retail, '4451', '1,226,459,541', '29,648'],
    [food, '7225', '7,779,505,323', '25,265'],
  ]) {
    assert.ok(area.demand.reading.includes('US$' + dollars));
    assert.ok(area.demand.reading.includes('NAICS ' + code));
    assert.match(area.demand.period, /June–August 2026.*preliminary/);
    assert.match(area.competition.scope, /Five NYC counties, private payroll establishments/);
    assert.ok(area.competition.reading.includes(places));
  }
  assert.match(guide.overview[1].reading, /209,352 procurement transactions.*\$35\.9B in contract value/);
  assert.match(guide.overview[1].limit, /actual payments/);
  for (const path of ['/nyc/industries', '/nyc/muslim-markets', '/nyc/city-buyers', '/nyc/investing', nycStarterChecklist.path]) {
    assert.ok(guide.links.some(({ url }) => url === path), path);
  }
});

test('Singapore distinguishes planning areas, retail wage coverage, and different food formats', () => {
  const guide = cityHubContent.singapore;
  assert.equal(guide.industries.categories.map(({ code }) => code).join(''), 'ABCDEFGHIJKLMNOPQRSTUV');
  assert.match(guide.industries.classification, /SSIC 2025/);
  const [digital, retail, food] = guide.priorities;
  assert.match(guide.overview[0].reading, /296,060 residents/);
  assert.match(guide.overview[1].scope, /Central Region.*index points/);
  assert.match(digital.demand.reading, /95\.1%.*SMEs.*2024/);
  assert.match(digital.competition.scope, /public procurement/);
  assert.match(retail.demand.reading, /2\.5%.*current prices.*5\.6%/);
  assert.match(retail.cost.reading, /S\$2,435 gross per month excluding overtime/);
  assert.match(retail.cost.period, /September 1, 2026 to August 31, 2027/);
  assert.match(food.competition.reading, /50,416 licensed retail food establishments/);
  assert.match(food.cost.reading, /S\$195 a year.*S\$32 a year/);
});

test('Kuala Lumpur confines local records to the Federal Territory and retains census limitations', () => {
  const guide = cityHubContent['kuala-lumpur'];
  assert.equal(guide.industries.categories.map(({ code }) => code).join(''), 'ABCDEFGHIJKLMNOPQRSTUV');
  assert.match(guide.industries.classification, /MSIC 2025/);
  assert.match(guide.industries.categories.find(({ code }) => code === 'G').name, /motor vehicle repair/);
  assert.match(guide.boundary, /Federal Territory.*Klang Valley/);
  const [digital, retail, food] = guide.priorities;
  for (const [priority, amount, count] of [[digital, '124,248 million', '7,092'], [retail, '141 per month', '61,201'], [food, '1,346 per month', '13,849']]) {
    assert.match(priority.demand.scope, /Federal Territory of Kuala Lumpur/);
    assert.match(priority.competition.scope, /Federal Territory of Kuala Lumpur/);
    assert.ok(priority.demand.reading.includes('RM' + amount));
    assert.ok(priority.competition.reading.includes(count));
    assert.match(priority.competition.period, /2022 Economic Census reference year/);
    assert.ok(priority.competition.sources.some(({ url }) => url.endsWith('#page=188')));
  }
  assert.match(retail.competition.limit, /includes wholesalers/);
  assert.match(food.demand.limit, /Accommodation is included/);
  assert.match(retail.cost.scope, /employer location.*MYR per month/);
  assert.match(food.rules.scope, /DBKL jurisdiction/);
});
