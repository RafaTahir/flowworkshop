import assert from 'node:assert/strict';
import test from 'node:test';
import { jsPDF } from 'jspdf';
import { CITIES, FACTORS, createPlannerState, getProfileContext } from '../src/services/entryPlanner.ts';
import { entryGeography } from '../src/services/entryResearchScope.ts';
import { buildEntryResearchPdf } from '../src/services/entryResearchPdf.ts';

const today = '2026-12-15';
const observedOn = '2026-11-18';

async function readReport(state, scope) {
  const lines = [];
  jsPDF.API.events.push(['preProcessText', function (event) {
    const index = this.internal.getCurrentPageInfo().pageNumber - 1;
    (lines[index] ??= []).push(...event.text);
  }]);
  let bytes;
  try { bytes = await buildEntryResearchPdf(state, today, scope); }
  finally { jsPDF.API.events.pop(); }
  const raw = Buffer.from(bytes).toString('latin1');
  assert.match(raw, /^%PDF-/);
  assert.equal((raw.match(/\/Type \/Page\b/g) ?? []).length, lines.length);
  const pages = lines.map(page => page.join(' ').replace(/\s+/g, ' '));
  return { raw, pages, text: pages.join(' ') };
}

function complete() {
  const state = createPlannerState();
  state.profile = {
    segment: 'sme', phase: 'validating', industry: 'food-beverage', runwayMonths: 0,
    businessDescription: 'Kedai kopi\nTư vấn về giấy phép.',
  };
  for (const city of CITIES) {
    for (const factor of FACTORS) {
      state.evidence[city.id][factor.id] = {
        rating: city.id === 'jakarta' ? 4 : 1,
        note: 'My private ' + city.name + ' research on ' + factor.id + '.',
        observedOn, sourceUrl: 'https://example.org/' + city.id + '/' + factor.id,
        profileContext: getProfileContext(state.profile),
      };
    }
  }
  return state;
}

test('empty notebook covers both exact study areas on one page and keeps unknown scores distinct from zero', async () => {
  const { text, raw, pages } = await readReport(createPlannerState());
  assert.equal(pages.length, 1);
  assert.ok(text.includes(today));
  assert.match(text, /Documentation coverage.*scale to 5.*0 Jakarta 0 Manila/);
  assert.doesNotMatch(text, /\d+\/100/);
  assert.match(text, /Unknown.*20 characters.*365 days.*weighted average.*self-reported/);
  for (const city of CITIES) {
    assert.ok(text.includes(entryGeography[city.id] + ' 0 of 5 Unknown'));
    for (const source of city.sources) assert.ok(raw.includes('/URI (' + source.url + ')'));
  }
  for (const { label, weight } of FACTORS) assert.ok(text.includes(label + ' ' + weight + '% Unknown Unknown'));
});

test('single-city reports print the shared profile, ratings, dates and only the chosen notes and links', async () => {
  for (const city of CITIES) {
    const state = complete();
    const other = CITIES.find(item => item !== city);
    state.evidence[other.id].demand.note = 'Other city only · 私人记录';
    const { text, raw, pages } = await readReport(state, city.id);
    assert.equal(pages.length, 2);
    assert.ok(text.includes(city.name + ' research notebook'));
    assert.ok(text.includes(entryGeography[city.id]));
    assert.match(text, /SME Validating Food & beverage 0 months Kedai kopi Tư vấn về giấy phép\./);
    assert.doesNotMatch(text, new RegExp(other.name + '|Other city only', 'i'));
    assert.ok(!raw.includes('example.org/' + other.id));
    for (const source of other.sources) assert.ok(!raw.includes(source.url));
    for (const { id, weight } of FACTORS) {
      const item = state.evidence[city.id][id];
      assert.ok(pages[0].includes(weight + '% ' + item.rating + '/5 · Documented'));
      assert.ok(pages[1].includes(item.note));
      assert.ok(raw.includes('/URI (' + item.sourceUrl + ')'));
    }
    assert.equal(text.split('Observed ' + observedOn).length - 1, 5);
  }
});

test('the two-city comparison includes a real zero score and flags the first weak preparation step', async () => {
  const { pages } = await readReport(complete(), 'both');
  assert.equal(pages.length, 3);
  assert.ok(pages[0].includes(entryGeography.jakarta + ' 5 of 5 75/100'));
  assert.ok(pages[0].includes(entryGeography.manila + ' 5 of 5 0/100'));
  assert.match(pages[1], /Jakarta evidence/);
  assert.ok(pages[2].includes('Manila evidence Next step · ' + FACTORS[0].action));
});

test('stale and incomplete records show the actual gaps and exclude unsafe links and credentials', async () => {
  const state = complete();
  const records = state.evidence.jakarta;
  records.demand.sourceUrl = 'javascript:alert(1)';
  records.competition.sourceUrl = 'https://user:private-secret@example.org/secret';
  records.regulation.observedOn = '2024-01-01';
  records.costs.observedOn = '2027-01-01';
  records.talent.profileContext = 'previous business';
  const { text, raw } = await readReport(state, 'jakarta');
  assert.doesNotMatch(text + raw, /private-secret|javascript:|example\.org\/secret|previous business|75\/100/);
  assert.ok(text.includes(entryGeography.jakarta + ' 5 of 5 Unknown'));
  assert.match(text, /valid HTTPS source link without embedded credentials/);
  assert.match(text, /2024-01-01.*older than 365 days.*2027-01-01.*in the future.*Business profile changed/);
  assert.ok(raw.includes('/URI (' + records.talent.sourceUrl + ')'));
});

test('long saved notes flow onto additional pages without making note text clickable', async () => {
  const state = createPlannerState();
  state.profile.businessDescription = 'W'.repeat(1100) + '\nLast profile line';
  state.evidence.manila.demand.note = 'R'.repeat(1800) + '\nLast evidence line https://example.org/note';
  const { raw, text, pages } = await readReport(state, 'manila');
  assert.ok(pages.length > 1);
  assert.match(text, /Last profile line.*Last evidence line/);
  // Running page headers may interrupt either note.
  assert.equal(text.match(/W{2,}/g).join('').length, 1100);
  assert.equal(text.match(/R{2,}/g).join('').length, 1800);
  assert.doesNotMatch(raw, /example\.org\/note/);
});

test('unsupported scopes, dates and scripts cannot silently export a misleading notebook', async () => {
  for (const scope of ['', 'unknown', null]) await assert.rejects(buildEntryResearchPdf(complete(), today, scope), RangeError);
  await assert.rejects(buildEntryResearchPdf(complete(), '2026-02-31'), RangeError);
  for (const field of ['profile', 'evidence']) {
    const state = createPlannerState();
    const note = 'Private notebook · 私人记录';
    if (field === 'profile') state.profile.businessDescription = note;
    else state.evidence.manila.talent.note = note;
    await assert.rejects(buildEntryResearchPdf(state, today, 'manila'), error => {
      assert.equal(error.name, 'ReportLanguageError');
      assert.doesNotMatch(error.message, /Private notebook|私人记录/);
      return true;
    });
  }
});
