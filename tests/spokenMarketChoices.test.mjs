import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './src/features/entry/selection'; export * from './src/data/globeCities'; export { industryVoiceChoice } from './src/features/nyc/industryVoice';", resolveDir: process.cwd() }, bundle: true, platform: 'node', format: 'cjs', write: false });
const mod = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports);
const { cityChoices, resolveSpokenChoice, resolveNycIndustryChoice, industryChoices, GLOBE_CITIES } = mod.exports;
const industries = industryChoices(GLOBE_CITIES.find(city => city.id === 'new-york'));

test('NYC industry evidence accepts everyday no-employee measures, alone or with one named sector', () => {
  const { industryVoiceChoice } = mod.exports;
  for (const phrase of ['businesses without employees', 'businesses without paid employees', 'self-employed',
    'show me businesses with no paid employees', 'non-employers please', 'nonemployers']) {
    assert.deepEqual(industryVoiceChoice(phrase), { measure: 'nonemployers' }, phrase);
  }
  assert.deepEqual(industryVoiceChoice('self employed in finance'), { measure: 'nonemployers', sector: '52' });
  assert.deepEqual(industryVoiceChoice('businesses without employees for retail'), { measure: 'nonemployers', sector: '44-45' });
  assert.deepEqual(industryVoiceChoice('change in jobs for finance'), { measure: 'jobsTrend', sector: '52' });
  for (const phrase of ['not self-employed', 'businesses without employees or payroll employers', 'self employed in finance or retail']) {
    assert.equal(industryVoiceChoice(phrase), null, phrase);
  }
});

function check(phrase, choices, certain, expectedIds) {
  const result = resolveSpokenChoice(phrase, choices);
  assert.deepEqual({ certain: result.certain, ids: result.choices.map(choice => choice.id) }, { certain, ids: expectedIds }, phrase);
}

test('complete city names, conversational framing, aliases and city-country pairs resolve directly', () => {
  for (const city of cityChoices) check('I would like to explore ' + city.label + ' please', cityChoices, true, [city.id]);
  for (const [phrase, city] of [
    ['NYC please', 'new-york'], ['n. y. c.', 'new-york'], ['New York', 'new-york'],
    ['the city of New York', 'new-york'], ["I'm interested in São Paulo", 'sao-paulo'],
    ['Can we go with SF, USA?', 'san-francisco'], ['London UK please', 'london'],
    ['Show me the KL market', 'kuala-lumpur'], ['Saigon please', 'ho-chi-minh-city'],
  ]) check(phrase, cityChoices, true, [city]);
});

test('unlisted cities and negations do not route to cities with overlapping words', () => {
  for (const phrase of ['New Orleans', 'New Delhi', 'San Antonio', 'Kansas City', 'Mexico Beach', 'Not London', 'London Ontario', 'Los Angeles', 'I want New Jersey please', '']) {
    check(phrase, cityChoices, false, []);
  }
  check('York', cityChoices, false, ['new-york']);
  check('USA', cityChoices, false, ['new-york', 'san-francisco']);
  check('London or Paris', cityChoices, false, ['london', 'paris']);
  check('London or New Orleans', cityChoices, false, ['london']);
});

test('spoken sector aliases, NAICS numbers, and grouped sectors use only available NYC choices', () => {
  for (const option of industries) check(option.label, industries, true, [option.id]);
  for (const [phrase, code] of [
    ['I want the banking industry', '52'], ['NAICS code fifty-two', '52'], ['NAICS five two', '52'],
    ['52 please', '52'], ['NAICS 32', '31-33'], ['NAICS code 31–33', '31-33'],
    ['44', '44-45'], ['forty nine', '48-49'], ['healthcare', '62'], ['all sectors please', 'all'],
  ]) check(phrase, industries, true, [code]);
  check('NAICS 5221', industries, false, ['52']);
  check('NAICS 99', industries, false, []);
  check('Finance or Retail', industries, false, ['44-45', '52']);
  assert.equal(resolveSpokenChoice('services', industries).certain, false);
  assert.ok(resolveSpokenChoice('services', industries).choices.length > 1);
  check('NAICS 52', cityChoices, false, []);
});

test('business activities select an NYC sector while broad or mixed answers offer choices', () => {
  for (const phrase of ['halal investing app', 'a Shariah-compliant investing app', 'Sharia-compliant investing app', 'stock screening']) {
    check(phrase, industries, true, ['52']);
  }
  check('a grocery store', industries, true, ['44-45']);
  check('halal catering', industries, true, ['72']);
  check('halal', industries, false, ['44-45', '52', '72']);
  check('grocery store or halal catering', industries, false, ['44-45', '72']);
  check('not a halal investing app', industries, false, []);
  check('halal investing app', cityChoices, false, []);
});

test('imperfect NYC transcripts suggest recognizable activities without opening a plan', () => {
  for (const [transcript, ids] of [
    ['hello investing up', ['52']], ['we operate grocery stores', ['44-45']],
    ['hello investing up or retail', ['44-45', '52']], ['custom construction work', ['23']],
    ['not investing', []], ["don't suggest retail", []], ['anything but finance', []],
    ['reinvesting yesterday', []], ['hello new york', []], ['an app', []],
  ]) {
    const result = resolveNycIndustryChoice(transcript, industries);
    assert.equal(result.certain, false, transcript);
    assert.deepEqual(result.choices.map(choice => choice.id), ids, transcript);
  }
  for (const term of ['Finance and Insurance', 'NAICS code 52', 'no preference']) {
    assert.deepEqual(resolveNycIndustryChoice(term, industries), resolveSpokenChoice(term, industries));
  }
});
