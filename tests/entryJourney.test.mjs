import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { cityLaunchPilots } from '../src/features/cities/cityLaunchPilots.ts';

const bundled = await build({
  stdin: { contents: `export * from './src/features/entry/actionPlan'; export * from './src/features/entry/selection'; export * from './src/data/globeCities';`, resolveDir: process.cwd() },
  bundle: true, format: 'cjs', platform: 'node', write: false,
});
const mod = { exports: {} };
new Function('require', 'module', 'exports', bundled.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports);
const { buildActionPlan, formatActionPlan, GLOBE_CITIES, cityChoices, industryChoices, entryHref, matchChoices, readSavedBriefs, saveSelection } = mod.exports;

test('each city and industry can open a complete public brief without entering a profile', () => {
  for (const city of GLOBE_CITIES) {
    for (const choice of industryChoices(city)) {
      const plan = buildActionPlan(city, choice.id, choice.label);
      assert.deepEqual(plan.phases.map(item => item.day), [30, 60, 90]);
      assert.equal(plan.findings.length, 4);
      const text = formatActionPlan(plan);
      assert.ok(text.includes(city.name + ' / ' + choice.label));
      for (const finding of plan.findings) {
        assert.match(finding.url, /^https?:\/\//);
        assert.ok(text.includes(finding.action));
      }
    }
  }
});

test('city guide pilot actions and measures follow the day links into the all-industry checklist and export', () => {
  for (const [id, pilot] of Object.entries(cityLaunchPilots)) {
    const city = GLOBE_CITIES.find(item => item.id === id);
    const plan = buildActionPlan(city, 'all', 'All industries');
    const pilotTask = plan.phases.find(phase => phase.day === 60).steps.find(step => step.id === 'pilot');
    const resultsTask = plan.phases.find(phase => phase.day === 90).steps.find(step => step.id === 'results');
    assert.equal(pilotTask.title, 'Test one offer', id);
    assert.equal(resultsTask.title, 'Review the results', id);
    assert.ok(pilotTask.detail.startsWith(pilot.action), id);
    assert.match(pilotTask.detail, /Adapt this to your offer and set a success threshold/, id);
    assert.ok(resultsTask.detail.startsWith(pilot.measure), id);
    assert.match(resultsTask.detail, /Compare the results with your threshold/, id);

    const text = formatActionPlan(plan, ['pilot']);
    const byDay60 = text.slice(text.indexOf('DAY 60'), text.indexOf('DAY 90'));
    const byDay90 = text.slice(text.indexOf('DAY 90'), text.indexOf('MARKET EVIDENCE'));
    assert.ok(byDay60.includes('[x] Test one offer') && byDay60.includes(pilot.action), id);
    assert.ok(byDay90.includes('[ ] Review the results') && byDay90.includes(pilot.measure), id);

    const sector = industryChoices(city).find(choice => choice.id !== 'all');
    const industryText = formatActionPlan(buildActionPlan(city, sector.id, sector.label));
    assert.ok(!industryText.includes(pilot.action) && !industryText.includes(pilot.measure), id);
  }
});

test('New York finance brief exports its own evidence and distinguishes subgroup taxable purchases', () => {
  const city = GLOBE_CITIES.find(item => item.id === 'new-york');
  const finance = industryChoices(city).find(choice => choice.id === '52');
  const text = formatActionPlan(buildActionPlan(city, finance.id, finance.label));
  assert.match(text, /NAICS 52/);
  assert.match(text, /Bronx/);
  assert.match(text, /2025 annual average/);
  assert.match(text, /Taxable sales and purchases/i);
  assert.match(text, /SOURCES AND REUSE/);
  assert.ok(text.includes('https://flowworkshop.vercel.app/nyc/investing/launch-plans'));
  assert.doesNotMatch(text, /service_role|token_hash|client email/i);
});

test('the NYC starter plan gives public sellers a dated buyer lead on day 30 while preserving the retail finding', () => {
  const nyc = GLOBE_CITIES.find(city => city.id === 'new-york');
  const plan = buildActionPlan(nyc, 'all', 'All industries');
  const buyer = plan.phases[0].buyerEvidence;
  assert.equal(plan.phases[0].day, 30);
  assert.match(plan.findings[0].reading, /retail sales in 2022/);
  assert.match(buyer.reading, /119,174 of 209,352/);
  const download = formatActionPlan(plan);
  for (const value of [buyer.period, buyer.reading, buyer.gap, buyer.action, buyer.url, 'https://flowworkshop.vercel.app/nyc/city-buyers']) {
    assert.ok(download.slice(download.indexOf('DAY 30'), download.indexOf('DAY 60')).includes(value));
  }
  assert.equal(buildActionPlan(nyc, '52', 'Finance').phases[0].buyerEvidence, undefined);
  assert.equal(buildActionPlan(GLOBE_CITIES.find(city => city.id === 'london'), 'all', 'All industries').phases[0].buyerEvidence, undefined);
});

test('spoken values support aliases, uncertainty, and no match', () => {
  assert.deepEqual(matchChoices('NYC', cityChoices).map(row => row.id), ['new-york']);
  assert.equal(matchChoices('city London please', cityChoices)[0].id, 'london');
  const options = [{ id: '1', label: 'North Park' }, { id: '2', label: 'North Ridge' }];
  assert.equal(matchChoices('North', options).length, 2);
  assert.deepEqual(matchChoices('missing', options), []);
  assert.ok(entryHref('london', 'Retail & food').endsWith('Retail%20%26%20food'));
});

test('bookmarks add and remove one public selection without touching earlier user data', () => {
  const rows = new Map([['flow-market-plans-v1', 'prior user notes'], ['flow-public-action-plan-v1:damaged', '{']]);
  const storage = { get length() { return rows.size; }, key:i => [...rows.keys()][i], getItem:k => rows.get(k) ?? null, setItem:(k,v) => rows.set(k,v), removeItem:k => rows.delete(k) };
  const original = globalThis.window;
  globalThis.window = { localStorage: storage };
  try {
    const one = { cityId:'new-york', industry:'all' }, two = { cityId:'new-york', industry:'52' };
    saveSelection(one, true); saveSelection(two, true); saveSelection(one, true);
    assert.equal(readSavedBriefs().length, 2);
    saveSelection(two, false); assert.deepEqual(readSavedBriefs(), [one]);
    assert.equal(rows.get('flow-market-plans-v1'), 'prior user notes');
  } finally { globalThis.window = original; }
});

