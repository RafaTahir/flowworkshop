import assert from 'node:assert/strict';
import test from 'node:test';
import { createPlannerState, parsePlannerState } from '../src/services/entryPlanner.ts';
import { entryResearchCities, entryResearchJson, spokenNotebookScope } from '../src/services/entryResearchScope.ts';

test('spoken notebook limits require an unambiguous choice', () => {
  for (const [words, id] of [
    ['  Jakarta  ', 'jakarta'], ['Please select only MANILA.', 'manila'],
    ['Jakarta only please!', 'jakarta'], ['both cities', 'both'], ['all', 'both'],
    ['Manila and Jakarta', 'both'], ['please include Jakarta and Manila.', 'both'],
  ]) assert.equal(spokenNotebookScope(words)?.id, id);
  for (const words of ['', 'neither', 'Manila or Jakarta', 'Not Manila', 'Jakarta except Manila',
    'only Lagos', 'both and Singapore', 'Jakarta, no, Manila', 'all cities except Jakarta'])
    assert.equal(spokenNotebookScope(words), null);
  assert.throws(() => entryResearchCities('unknown'), RangeError);
});

test('a single notebook selection isolates evidence, assessments, geography and prior profile details', () => {
  const state = createPlannerState();
  state.profile.businessDescription = 'Shared profile';
  for (const id of ['jakarta', 'manila']) Object.assign(state.evidence[id].costs, {
    note: id + ' PRIVATE', sourceUrl: 'https://example.org/' + id, profileContext: id + ' PREVIOUS',
  });
  const snapshot = structuredClone(state);
  for (const city of ['jakarta', 'manila']) {
    const excluded = city === 'jakarta' ? 'manila' : 'jakarta';
    const report = entryResearchJson(state, '2026-12-01', city);
    assert.deepEqual(Object.keys(report.geography), [city]);
    assert.deepEqual(Object.keys(report.workspace.evidence), [city]);
    assert.deepEqual(report.assessments.map(a => a.city.toLowerCase()), [city]);
    assert.equal(report.workspace.profile.businessDescription, 'Shared profile');
    assert.equal(JSON.stringify(report).toLowerCase().includes(excluded), false);
    const restored = parsePlannerState(report.workspace);
    assert.deepEqual(restored.evidence[city], state.evidence[city]);
    assert.deepEqual(restored.evidence[excluded], createPlannerState().evidence[excluded]);
  }
  assert.deepEqual(entryResearchJson(state, '2026-12-01', 'both').workspace, snapshot);
  assert.deepEqual(state, snapshot);
});
