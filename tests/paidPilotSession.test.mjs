import assert from 'node:assert/strict';
import test from 'node:test';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { paidPilotRoute, readPaidPilotBorough } from '../src/features/pilot/paidPilotGuide.ts';
import { blankPaidPilotResults, serializePaidPilotResults } from '../src/features/pilot/paidPilotResults.ts';

const legacyKey = 'flow-nyc-paid-pilot-results-v1';
const boroughKey = borough => `${legacyKey}:${borough}`;
const resultsFor = (qualified, paid) => ({ A: { qualified, paid }, B: {} });

async function storageFixture(t, entries = []) {
  // Give each test its own pending edits as well as its own storage.
  const session = await import('../src/features/pilot/paidPilotSession.ts?test=' + encodeURIComponent(t.name));
  const records = new Map(entries);
  const blocked = { access: false, write: false, remove: false };
  const storage = {
    getItem: key => records.get(key) ?? null,
    setItem(key, value) {
      if (blocked.write) throw new Error('Storage writes unavailable');
      records.set(key, value);
    },
    removeItem(key) {
      if (blocked.remove) throw new Error('Storage removals unavailable');
      records.delete(key);
    },
  };
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      get sessionStorage() {
        if (blocked.access) throw new Error('Session storage unavailable');
        return storage;
      },
    },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'window', previous);
    else delete globalThis.window;
  });
  return { ...session, records, blocked };
}

test('each location route uses its own key and preserves the original unassigned record', async t => {
  const legacy = '{"version":1,"cohorts":{"A":{"qualified":40,"paid":8},"B":{}}}';
  const bronx = serializePaidPilotResults(resultsFor(20, 4));
  const original = [[legacyKey, legacy], [boroughKey('bronx'), bronx]];
  const { openPaidPilotSession: open, savePaidPilotSession: save, records } = await storageFixture(t, original);

  assert.equal(open(readPaidPilotBorough(paidPilotRoute().path)).key, legacyKey);
  assert.deepEqual(open().results, resultsFor(40, 8));
  for (const { id } of boroughGeography) {
    const session = open(readPaidPilotBorough(paidPilotRoute(id).path));
    assert.equal(session.key, boroughKey(id));
    assert.deepEqual(session.results, id === 'bronx' ? resultsFor(20, 4) : blankPaidPilotResults());
  }

  const queens = resultsFor(10, 0);
  const saved = save(open('queens'), queens);
  assert.equal(saved.storage, 'tab');
  assert.deepEqual(open('queens').results, queens);
  assert.deepEqual(records, new Map([...original, [boroughKey('queens'), serializePaidPilotResults(queens)]]));
  assert.equal(save(saved, blankPaidPilotResults(), true).storage, 'tab');
  assert.deepEqual(open('queens').results, blankPaidPilotResults());
  assert.deepEqual(records, new Map(original));
});

test('failed writes retain independent pending edits and retry only the selected location', async t => {
  const legacy = serializePaidPilotResults(resultsFor(40, 8));
  const oldQueens = serializePaidPilotResults(resultsFor(10, 2));
  const { openPaidPilotSession: open, savePaidPilotSession: save, records, blocked } = await storageFixture(t, [
    [legacyKey, legacy], [boroughKey('queens'), oldQueens],
  ]);
  blocked.write = true;
  const queens = resultsFor(12, 2);
  const brooklyn = resultsFor(8, 0);
  assert.equal(save(open('queens'), queens).storage, 'memory');
  assert.equal(save(open('brooklyn'), brooklyn).storage, 'memory');
  assert.deepEqual(open('queens').results, queens);
  assert.deepEqual(open('brooklyn').results, brooklyn);
  assert.deepEqual(open().results, resultsFor(40, 8));
  assert.equal(records.get(boroughKey('queens')), oldQueens);
  assert.equal(records.has(boroughKey('brooklyn')), false);

  blocked.write = false;
  const pendingQueens = open('queens');
  assert.equal(save(pendingQueens, pendingQueens.results).storage, 'tab');
  assert.equal(records.get(boroughKey('queens')), serializePaidPilotResults(queens));
  const pendingBrooklyn = open('brooklyn');
  assert.equal(pendingBrooklyn.storage, 'memory');
  assert.deepEqual(pendingBrooklyn.results, brooklyn);
  assert.equal(records.has(boroughKey('brooklyn')), false);
  assert.equal(save(pendingBrooklyn, pendingBrooklyn.results).storage, 'tab');
  assert.equal(records.get(boroughKey('brooklyn')), serializePaidPilotResults(brooklyn));
  assert.equal(records.get(legacyKey), legacy);
});

test('reset retries can clear protected corruption in just one location', async t => {
  const damaged = '{invalid JSON';
  const other = serializePaidPilotResults(resultsFor(5, 0));
  const { openPaidPilotSession: open, savePaidPilotSession: save, records, blocked } = await storageFixture(t, [
    [legacyKey, other], [boroughKey('bronx'), other], [boroughKey('queens'), damaged],
  ]);
  const initial = open('queens');
  assert.equal(initial.storage, 'protected');
  assert.deepEqual(initial.results, blankPaidPilotResults());
  const temporary = save(initial, resultsFor(11, 1));
  assert.equal(temporary.storage, 'protected');
  assert.deepEqual(open('queens').results, temporary.results);
  assert.equal(records.get(boroughKey('queens')), damaged);

  blocked.remove = true;
  assert.equal(save(temporary, blankPaidPilotResults(), true).storage, 'memory');
  assert.equal(records.get(boroughKey('queens')), damaged);
  const pendingReset = open('queens');
  assert.deepEqual(pendingReset.results, blankPaidPilotResults());
  blocked.remove = false;
  assert.equal(save(pendingReset, pendingReset.results).storage, 'tab');
  assert.equal(open('queens').storage, 'tab');
  assert.deepEqual(records, new Map([[legacyKey, other], [boroughKey('bronx'), other]]));
});

test('a change or deletion after opening a record blocks overwrite, including after storage recovers', async t => {
  const previous = serializePaidPilotResults(resultsFor(10, 1));
  const replacement = serializePaidPilotResults(resultsFor(20, 2));
  const { openPaidPilotSession: open, savePaidPilotSession: save, records, blocked } = await storageFixture(t, [
    [boroughKey('queens'), previous], [boroughKey('brooklyn'), previous], [boroughKey('bronx'), previous],
  ]);
  const queens = open('queens');
  const brooklyn = open('brooklyn');
  blocked.access = true;
  const bronx = open('bronx');
  assert.equal(bronx.storage, 'memory');
  assert.deepEqual(bronx.results, blankPaidPilotResults());
  const edit = resultsFor(3, 1);
  assert.equal(save(bronx, edit).storage, 'memory');

  records.set(boroughKey('queens'), replacement);
  records.delete(boroughKey('brooklyn'));
  blocked.access = false;
  for (const session of [queens, brooklyn, open('bronx')]) {
    assert.equal(save(session, edit).storage, 'protected');
  }
  assert.deepEqual(records, new Map([[boroughKey('queens'), replacement], [boroughKey('bronx'), previous]]));
  for (const borough of ['queens', 'brooklyn', 'bronx']) {
    assert.deepEqual(open(borough).results, edit);
  }
  assert.equal(save(open('queens'), blankPaidPilotResults(), true).storage, 'tab');
  assert.deepEqual(records, new Map([[boroughKey('bronx'), previous]]));
  assert.equal(open('brooklyn').storage, 'protected');
  assert.equal(open('bronx').storage, 'protected');
});
