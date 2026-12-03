import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { build } from 'esbuild';

const result = await build({
  stdin: { contents: `export * from './src/features/entry/actionProgress'; export * from './src/features/entry/actionPlan'; export * from './src/features/entry/selection'; export * from './src/data/globeCities';`, resolveDir: process.cwd() },
  bundle: true, platform: 'node', format: 'cjs', write: false,
});
const mod = { exports: {} };
new Function('require', 'module', 'exports', result.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports);
const { createPlanTracker, GLOBE_CITIES, buildActionPlan, checklistStatus, formatActionPlan, industryChoices, saveSelection, actionStepIds } = mod.exports;
const finance = { cityId: 'new-york', industry: '52' };
const general = { cityId: 'new-york', industry: 'all' };

function setup(t) {
  const entries = new Map();
  const mode = { read: true, write: true };
  const events = new EventTarget();
  const storage = {
    get length() { if (!mode.read) throw new Error('Access denied'); return entries.size; },
    key: index => [...entries.keys()][index] ?? null,
    getItem: key => entries.get(key) ?? null,
    setItem(key, value) { if (!mode.write) throw new Error('Quota exceeded'); entries.set(key, value); },
    removeItem(key) { if (!mode.write) throw new Error('Access denied'); entries.delete(key); },
  };
  const original = globalThis.window;
  globalThis.window = Object.assign(events, { localStorage: storage });
  t.after(() => { if (original) globalThis.window = original; else delete globalThis.window; });
  return { entries, mode, events };
}

test('independent task writes, legacy bookmarks, deleted keys, and a clear stay in sync', t => {
  const { entries, events } = setup(t);
  entries.set('flow-market-plans-v1', 'existing notes');
  entries.set('flow-public-action-step-v1:[1,', '1');
  saveSelection(general, true);
  const first = createPlanTracker(), second = createPlanTracker();
  let updates = 0;
  const stop = second.subscribe(() => { updates++; });
  assert.equal(first.getSnapshot().plans[0].bookmarked, true);
  first.set(finance, 'customers', true);
  second.set(finance, 'pilot', true);
  events.dispatchEvent(new Event('storage'));
  assert.deepEqual(second.getSnapshot().plans.find(plan => plan.industry === '52').completed, ['customers', 'pilot']);
  second.set(finance, 'bookmark', true);
  first.set(finance, 'customers', false);
  events.dispatchEvent(new Event('storage'));
  const kept = second.getSnapshot().plans.find(plan => plan.industry === '52');
  assert.deepEqual(kept.completed, ['pilot']);
  assert.equal(kept.bookmarked, true);
  first.set(general, 'bookmark', false);
  events.dispatchEvent(new Event('storage'));
  assert.equal(second.getSnapshot().plans.length, 1);
  assert.equal(entries.get('flow-market-plans-v1'), 'existing notes');
  entries.clear();
  events.dispatchEvent(new Event('storage'));
  assert.deepEqual(second.getSnapshot().plans, []);
  assert.ok(updates >= 5);
  stop();
});

test('blocked reads and writes retain session progress and retry only the latest edit per field', t => {
  const { entries, mode, events } = setup(t);
  const store = createPlanTracker();
  const stop = store.subscribe(() => {});
  store.set(finance, 'pilot', true);
  mode.read = false;
  mode.write = false;
  store.set(finance, 'pilot', false);
  store.set(finance, 'decision', true);
  store.set(finance, 'bookmark', true);
  store.set(finance, 'bookmark', false);
  assert.equal(store.getSnapshot().readable, false);
  assert.equal(store.getSnapshot().pending, 3);
  assert.deepEqual(store.getSnapshot().plans[0].completed, ['decision']);
  store.retry();
  assert.equal(store.getSnapshot().pending, 3);
  mode.read = true;
  events.dispatchEvent(new Event('pageshow'));
  assert.equal(store.getSnapshot().readable, true);
  assert.equal(store.getSnapshot().pending, 3);
  mode.write = true;
  store.retry();
  assert.equal(store.getSnapshot().pending, 0);
  assert.equal(entries.size, 1);
  assert.deepEqual(createPlanTracker().getSnapshot().plans, store.getSnapshot().plans);
  stop();
});

test('every city and industry exports an actionable checklist with its own progress, evidence, and next task', () => {
  for (const city of GLOBE_CITIES) for (const choice of industryChoices(city)) {
    const plan = buildActionPlan(city, choice.id, choice.label);
    assert.deepEqual(plan.phases.flatMap(phase => phase.steps.map(step => step.id)), actionStepIds);
    const status = checklistStatus(plan.phases, ['alternatives', 'pilot']);
    assert.equal(status.next.id, 'customers');
    const text = formatActionPlan(plan, ['customers', 'alternatives']);
    assert.match(text, /2 of 6 tasks complete/);
    assert.ok(text.includes(status.overview));
    assert.ok(plan.phases.every(phase => text.includes('What you’ll create\n' + phase.deliverable)));
    assert.match(text, /Next action by day 60: Confirm the pilot requirements/);
    assert.match(text, /\[x\] Talk to potential customers/);
    assert.match(text, /\[ \] Test one offer/);
    assert.ok(plan.findings.every(finding => text.includes(finding.url)));
    assert.ok(plan.phases.every(phase => phase.steps.every(step => text.includes(step.detail))));
    assert.match(formatActionPlan(plan, actionStepIds), /All checklist tasks complete/);
  }
});

test('the download describes the duration and task count of the selected plan', () => {
  const city = GLOBE_CITIES.find(item => item.id === 'london');
  const full = buildActionPlan(city, 'all', 'All industries');
  const phase = { ...full.phases[0], day: 45, steps: [full.phases[0].steps[0]] };
  const plan = { ...full, phases: [phase] };
  const expected = 'Your download includes a 1-task checklist for the first 45 days, market evidence and source links.';
  assert.equal(checklistStatus(plan.phases, []).overview, expected);
  assert.ok(formatActionPlan(plan).includes(expected));
});
