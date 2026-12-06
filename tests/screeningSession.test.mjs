import assert from 'node:assert/strict';
import test from 'node:test';
import { readPilotBorough, screeningPilotPath, screeningTallyFilename } from '../src/features/pilot/screeningPilotRoute.ts';
import { countAnswer, freshTally, screeningTallyText, undoAnswer } from '../src/features/pilot/screeningTally.ts';

const legacyKey = 'flow-nyc-screening-tally-v1';
const scopeKey = borough => legacyKey + ':' + borough;
const legacy = { counts: { free: 2, monthly: 1, neither: 0 }, last: 'free' };
const firstVote = choice => countAnswer(freshTally(), choice);

async function storageFixture(t, entries = []) {
  // Each test starts with its own in-memory pending writes.
  const session = await import('../src/features/pilot/screeningSession.ts?test=' + encodeURIComponent(t.name));
  const stored = new Map(entries);
  const faults = { access: false, write: false, remove: false };
  const storage = {
    getItem: key => stored.get(key) ?? null,
    setItem(key, value) {
      if (faults.write) throw new Error('Storage writes unavailable');
      stored.set(key, value);
    },
    removeItem(key) {
      if (faults.remove) throw new Error('Storage removals unavailable');
      stored.delete(key);
    },
  };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      get sessionStorage() {
        if (faults.access) throw new Error('Session storage unavailable');
        return storage;
      },
    },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else delete globalThis.window;
  });
  return { ...session, stored, faults };
}

test('a scoped start, save and reset preserve the original unscoped tally and the other boroughs', async t => {
  const queens = firstVote('monthly');
  const bronx = firstVote('neither');
  const { openTally, saveTally, stored } = await storageFixture(t, [
    [legacyKey, JSON.stringify(legacy)],
    [scopeKey('bronx'), JSON.stringify(bronx)],
  ]);

  assert.deepEqual(openTally(), { tally: legacy, storage: 'tab' });
  assert.deepEqual(openTally('queens'), { tally: freshTally(), storage: 'tab' });
  assert.deepEqual(saveTally(queens, 'queens'), { tally: queens, storage: 'tab' });
  assert.deepEqual(openTally('queens'), { tally: queens, storage: 'tab' });
  assert.deepEqual(openTally('bronx'), { tally: bronx, storage: 'tab' });
  assert.equal(stored.get(scopeKey('queens')), JSON.stringify(queens));

  assert.deepEqual(saveTally(freshTally(), 'queens'), { tally: freshTally(), storage: 'tab' });
  assert.equal(stored.has(scopeKey('queens')), false);
  assert.equal(stored.get(legacyKey), JSON.stringify(legacy));
  assert.equal(stored.get(scopeKey('bronx')), JSON.stringify(bronx));
});

test('corrupt scoped buckets stay isolated and recover after an explicit replacement', async t => {
  const bronx = firstVote('free');
  const { openTally, saveTally, stored } = await storageFixture(t, [
    [legacyKey, JSON.stringify(legacy)],
    [scopeKey('queens'), '{broken JSON'],
    [scopeKey('brooklyn'), JSON.stringify({ counts: { free: 0, monthly: 11, neither: 0 }, last: 'monthly' })],
    [scopeKey('bronx'), JSON.stringify(bronx)],
  ]);

  for (const borough of ['queens', 'brooklyn']) {
    assert.deepEqual(openTally(borough), { tally: freshTally(), storage: 'invalid' });
    assert.equal(stored.has(scopeKey(borough)), true);
  }
  assert.deepEqual(openTally(), { tally: legacy, storage: 'tab' });
  assert.deepEqual(openTally('bronx'), { tally: bronx, storage: 'tab' });

  assert.equal(saveTally(freshTally(), 'queens').storage, 'tab');
  assert.deepEqual(openTally('queens'), { tally: freshTally(), storage: 'tab' });
  assert.deepEqual(openTally('brooklyn'), { tally: freshTally(), storage: 'invalid' });
  const brooklyn = firstVote('neither');
  assert.equal(saveTally(brooklyn, 'brooklyn').storage, 'tab');
  assert.deepEqual(openTally('brooklyn'), { tally: brooklyn, storage: 'tab' });
});

test('legacy and language groups survive reopening and a scoped reset clears all groups there', async t => {
  const queens = firstVote('neither');
  const { openTally, saveTally, stored } = await storageFixture(t, [
    [legacyKey, JSON.stringify(legacy)],
    [scopeKey('queens'), JSON.stringify(queens)],
    [scopeKey('staten-island'), JSON.stringify(legacy)],
  ]);

  const mixed = countAnswer(countAnswer(openTally('staten-island').tally, 'neither', 'en'), 'free', 'bn');
  assert.equal(saveTally(mixed, 'staten-island').storage, 'tab');
  assert.deepEqual(JSON.parse(stored.get(scopeKey('staten-island'))), mixed);
  assert.deepEqual(openTally('staten-island'), { tally: mixed, storage: 'tab' });

  const undone = undoAnswer(openTally('staten-island').tally);
  assert.deepEqual(undone, {
    counts: { free: 2, monthly: 1, neither: 1 }, last: null, sampleCounts: { free: 0, monthly: 0, neither: 1 },
    languageCounts: { en: { free: 0, monthly: 0, neither: 1 } },
  });
  assert.deepEqual(saveTally(undone, 'staten-island'), { tally: undone, storage: 'tab' });
  assert.deepEqual(openTally('staten-island'), { tally: undone, storage: 'tab' });
  assert.equal(saveTally(freshTally(), 'staten-island').storage, 'tab');
  assert.equal(stored.has(scopeKey('staten-island')), false);
  assert.deepEqual(openTally('queens'), { tally: queens, storage: 'tab' });
  assert.equal(stored.get(legacyKey), JSON.stringify(legacy));
});

test('a blocked storage getter falls back to memory without overwriting a previously saved tally', async t => {
  const queens = firstVote('monthly');
  const { openTally, hasPendingTally, stored, faults } = await storageFixture(t, [[scopeKey('queens'), JSON.stringify(queens)]]);

  faults.access = true;
  assert.deepEqual(openTally('queens'), { tally: freshTally(), storage: 'memory' });
  assert.equal(hasPendingTally('queens'), false);
  faults.access = false;
  assert.deepEqual(openTally('queens'), { tally: queens, storage: 'tab' });
  assert.equal(stored.get(scopeKey('queens')), JSON.stringify(queens));
});

test('failed writes keep the latest in-memory tally for each scope until an explicit retry', async t => {
  const originalQueens = firstVote('free');
  const newQueens = countAnswer(countAnswer(originalQueens, 'monthly', 'bn'), 'neither', 'bn');
  const newBrooklyn = firstVote('neither');
  const { openTally, saveTally, hasPendingTally, stored, faults } = await storageFixture(t, [
    [legacyKey, JSON.stringify(legacy)],
    [scopeKey('queens'), JSON.stringify(originalQueens)],
  ]);

  faults.write = true;
  assert.equal(saveTally(countAnswer(originalQueens, 'monthly'), 'queens').storage, 'memory');
  assert.deepEqual(saveTally(newQueens, 'queens'), { tally: newQueens, storage: 'memory' });
  assert.deepEqual(saveTally(newBrooklyn, 'brooklyn'), { tally: newBrooklyn, storage: 'memory' });
  assert.equal(stored.get(scopeKey('queens')), JSON.stringify(originalQueens));
  assert.deepEqual(openTally('queens'), { tally: newQueens, storage: 'memory' });
  assert.deepEqual(openTally('brooklyn'), { tally: newBrooklyn, storage: 'memory' });
  assert.deepEqual(openTally(), { tally: legacy, storage: 'tab' });
  assert.equal(hasPendingTally('queens'), true);
  assert.equal(hasPendingTally('brooklyn'), true);
  assert.equal(hasPendingTally(), false);

  faults.write = false;
  const pendingQueens = openTally('queens');
  assert.deepEqual(pendingQueens, { tally: newQueens, storage: 'memory' });
  assert.equal(stored.get(scopeKey('queens')), JSON.stringify(originalQueens));
  assert.deepEqual(saveTally(pendingQueens.tally, 'queens'), { tally: newQueens, storage: 'tab' });
  assert.deepEqual(openTally('queens'), { tally: newQueens, storage: 'tab' });
  assert.equal(hasPendingTally('queens'), false);
  assert.equal(stored.get(scopeKey('queens')), JSON.stringify(newQueens));
  assert.equal(stored.has(scopeKey('brooklyn')), false);
  assert.deepEqual(openTally('brooklyn'), { tally: newBrooklyn, storage: 'memory' });
  assert.deepEqual(saveTally(openTally('brooklyn').tally, 'brooklyn'), { tally: newBrooklyn, storage: 'tab' });
  assert.equal(hasPendingTally('brooklyn'), false);
  assert.equal(stored.get(scopeKey('brooklyn')), JSON.stringify(newBrooklyn));
  assert.equal(stored.get(legacyKey), JSON.stringify(legacy));
});

test('a reset writes a persistent empty tally when removal is blocked', async t => {
  const queens = firstVote('free');
  const { openTally, saveTally, stored, faults } = await storageFixture(t, [
    [legacyKey, JSON.stringify(legacy)],
    [scopeKey('queens'), JSON.stringify(queens)],
  ]);

  faults.remove = true;
  assert.deepEqual(saveTally(freshTally(), 'queens'), { tally: freshTally(), storage: 'tab' });
  assert.equal(stored.get(scopeKey('queens')), JSON.stringify(freshTally()));
  assert.deepEqual(openTally('queens'), { tally: freshTally(), storage: 'tab' });
  assert.equal(stored.get(legacyKey), JSON.stringify(legacy));
});

test('an unsaved reset does not restore old votes on reopen and can be retried', async t => {
  const queens = firstVote('monthly');
  const { openTally, saveTally, hasPendingTally, stored, faults } = await storageFixture(t, [
    [legacyKey, JSON.stringify(legacy)],
    [scopeKey('queens'), JSON.stringify(queens)],
  ]);

  faults.remove = true;
  faults.write = true;
  assert.deepEqual(saveTally(freshTally(), 'queens'), { tally: freshTally(), storage: 'memory' });
  assert.equal(stored.get(scopeKey('queens')), JSON.stringify(queens));
  assert.deepEqual(openTally('queens'), { tally: freshTally(), storage: 'memory' });
  assert.deepEqual(openTally(), { tally: legacy, storage: 'tab' });
  assert.equal(hasPendingTally('queens'), true);

  faults.remove = false;
  const pendingReset = openTally('queens');
  assert.deepEqual(pendingReset, { tally: freshTally(), storage: 'memory' });
  assert.equal(stored.get(scopeKey('queens')), JSON.stringify(queens));
  assert.deepEqual(saveTally(pendingReset.tally, 'queens'), { tally: freshTally(), storage: 'tab' });
  assert.deepEqual(openTally('queens'), { tally: freshTally(), storage: 'tab' });
  assert.equal(hasPendingTally('queens'), false);
  assert.equal(stored.has(scopeKey('queens')), false);
  assert.equal(stored.get(legacyKey), JSON.stringify(legacy));
});

test('each supported pilot route exports the collection site and its own file name', () => {
  const base = '/nyc/investing/pilot';
  const tally = { counts: { free: 4, monthly: 5, neither: 1 }, last: 'monthly' };
  const locations = [
    ['bronx', 'Bronx'], ['brooklyn', 'Brooklyn'], ['manhattan', 'Manhattan'], ['queens', 'Queens'], ['staten-island', 'Staten Island'],
  ];
  for (const [id, name] of locations) {
    assert.equal(screeningPilotPath(id), base + '/' + id);
    assert.equal(readPilotBorough(base + '/' + id), id);
    assert.equal(screeningTallyFilename(id), 'flow-nyc-' + id + '-screening-test.txt');

    const text = screeningTallyText(tally, id);
    assert.equal(text.split('\n')[1], 'Collection location · ' + name);
    assert.match(text, /The location identifies where the interviews were held\. Participants may live elsewhere\./);
    assert.match(text, /^10 of 10 volunteer answers counted$/m);
    assert.match(text, /^\$5 monthly plan · 5$/m);
    assert.match(text, /No payment was collected/);
    assert.equal(text, screeningTallyText({ ...tally, last: 'free' }, id));
  }

  for (const invalidPath of [base, base + '/westchester', base + '/queens/extra', base + '/field-card.html']) {
    assert.equal(readPilotBorough(invalidPath), undefined);
  }
  assert.equal(screeningPilotPath(), base);
  assert.equal(screeningTallyFilename(), 'flow-nyc-screening-test.txt');
  const unscoped = screeningTallyText(tally);
  assert.equal(unscoped.split('\n')[1], 'Collection location · Borough unspecified');
  assert.match(unscoped, /^10 of 10 volunteer answers counted$/m);
  assert.ok(unscoped.includes('places of residence are unknown'));
  assert.doesNotMatch(unscoped, /interviews were held|Collection location · (Bronx|Brooklyn|Manhattan|Queens|Staten Island)/);
});
