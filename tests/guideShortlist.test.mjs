import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { releasedCities } from '../src/data/cityReleases.ts';
import { useGuideShortlist } from '../src/hooks/useGuideShortlist.ts';
import { CITY_SHORTLIST_KEY, createShortlistSession } from '../src/lib/citySessions.ts';
import { readGuideShortlist, saveGuideCities, setGuideCity } from '../src/lib/guideShortlist.ts';

function store(raw = null) {
  return {
    raw, writes: 0,
    getItem(key) { assert.equal(key, CITY_SHORTLIST_KEY); return this.raw; },
    setItem(key, value) { assert.equal(key, CITY_SHORTLIST_KEY); this.writes++; this.raw = value; },
  };
}

test('saving a comparison appends only missing guides to the latest list in a single write', () => {
  const storage = store('["future","london"]');
  assert.deepEqual(readGuideShortlist(storage).ids, ['london']);
  storage.raw = '["future","london","tokyo"]';
  const ids = ['london', 'tokyo', 'paris', 'dubai'];
  assert.deepEqual(saveGuideCities(storage, ['paris', 'tokyo', 'dubai', 'paris']), { ids, issue: '' });
  assert.equal(storage.writes, 1);
  assert.deepEqual(JSON.parse(storage.raw), ['future', ...ids]);
  for (const selection of [[], ['dubai', 'paris'], ['paris', 'paris']]) {
    assert.deepEqual(saveGuideCities(storage, selection), { ids, issue: '' });
  }
  assert.equal(storage.writes, 1);
  assert.deepEqual(saveGuideCities(storage, ['berlin', 'london']).ids, [...ids, 'berlin']);
  assert.equal(storage.writes, 2);
});

test('a comparison cannot be partially saved on invalid input, quota, conflicting writes or either list limit', () => {
  const pair = ['london', 'tokyo'];
  const almostFull = JSON.stringify(['x'.repeat(1024 * 1024 - 14)]);
  for (const raw of ['["paris"]', '["paris",false]', JSON.stringify(Array(9999).fill('future')), almostFull]) {
    const storage = store(raw);
    const result = saveGuideCities(storage, raw === '["paris"]' ? ['london', 'unknown'] : pair);
    assert.ok(result.issue);
    assert.equal(storage.writes, 0);
    assert.equal(storage.raw, raw);
  }
  const quota = store();
  quota.setItem = (key, value) => {
    quota.writes++;
    quota.attempt = [key, JSON.parse(value)];
    throw Error('quota');
  };
  assert.ok(saveGuideCities(quota, pair).issue);
  assert.equal(quota.writes, 1);
  assert.deepEqual(quota.attempt, [CITY_SHORTLIST_KEY, pair]);
  assert.equal(quota.raw, null);
  const racing = store();
  let reads = 0;
  racing.getItem = () => ++reads === 2 ? (racing.raw = '["sydney"]') : racing.raw;
  const conflict = saveGuideCities(racing, pair);
  assert.match(conflict.issue, /changed/);
  assert.deepEqual(conflict.ids, ['sydney']);
  assert.equal(racing.writes, 0);
});

test('the two city views share entry and byte limits without truncating a usable original', () => {
  const limit = 1024 * 1024;
  const known = releasedCities.map(city => city.id);
  const full = [
    ['tokyo', ...Array(9999).fill('future')],
    ['tokyo', 'x'.repeat(limit - JSON.stringify(['tokyo', '']).length)],
  ];
  for (const entries of full) {
    const raw = JSON.stringify(entries);
    const storage = store(raw);
    const legacy = createShortlistSession(known);
    assert.deepEqual(legacy.read(storage), ['tokyo']);
    assert.deepEqual(readGuideShortlist(storage), { ids: ['tokyo'], issue: '' });
    const blocked = setGuideCity(storage, 'london', true);
    assert.ok(blocked.issue);
    assert.deepEqual(blocked.ids, ['tokyo']);
    assert.equal(legacy.save(['tokyo', 'london'], storage), 'unavailable');
    assert.equal(legacy.hasDraft(), true);
    assert.equal(storage.writes, 0);
    assert.equal(storage.raw, raw);
    assert.equal(setGuideCity(storage, 'tokyo', false).issue, '');
    assert.deepEqual(JSON.parse(storage.raw), entries.slice(1));
  }
  for (const entries of [...full.map(list => [...list, 'extra']), ['é'.repeat(limit / 2)]]) {
    const raw = JSON.stringify(entries);
    const storage = store(raw);
    const legacy = createShortlistSession(known);
    assert.ok(readGuideShortlist(storage).issue);
    assert.ok(setGuideCity(storage, 'paris', true).issue);
    assert.deepEqual(legacy.read(storage), []);
    assert.equal(legacy.status(), 'unreadable');
    assert.equal(legacy.hasDraft(), false);
    assert.equal(legacy.original(), raw);
    assert.equal(storage.writes, 0);
    assert.equal(legacy.replaceUnreadable(['paris'], storage), 'saved');
    assert.deepEqual(readGuideShortlist(storage), { ids: ['paris'], issue: '' });
  }
});

test('undo restores the former position and keeps later additions from other tabs', () => {
  const storage = store('["tokyo","london","dubai","paris","berlin"]');
  setGuideCity(storage, 'london', false);
  setGuideCity(storage, 'nairobi', true);
  assert.deepEqual(setGuideCity(storage, 'london', true, 'dubai').ids,
    ['tokyo', 'london', 'dubai', 'paris', 'berlin', 'nairobi']);
  setGuideCity(storage, 'tokyo', false);
  setGuideCity(storage, 'london', false);
  assert.deepEqual(setGuideCity(storage, 'tokyo', true, 'london').ids,
    ['dubai', 'paris', 'berlin', 'nairobi', 'tokyo']);
});

test('static city guides render without a browser or any saved state', () => {
  function Guide() {
    const { ids, issue, saveMany } = useGuideShortlist();
    assert.equal(typeof saveMany, 'function');
    return createElement('span', null, issue || ids.join(','));
  }
  assert.equal(renderToStaticMarkup(createElement(Guide)), '<span></span>');
});

test('guide reads are passive and explicit saves retain the original order and unsupported IDs', () => {
  const storage = store('["future","london","next","london"]');
  assert.deepEqual(readGuideShortlist(storage), { ids: ['london'], issue: '' });
  assert.ok(setGuideCity(storage, 'unknown', true).issue);
  assert.equal(storage.writes, 0);
  for (const { id } of releasedCities) assert.equal(setGuideCity(storage, id, true).issue, '');
  assert.equal(readGuideShortlist(storage).ids.length, releasedCities.length);
  const expected = ['future', 'next', ...releasedCities.map(city => city.id).filter(id => id !== 'london')];
  assert.ok(!setGuideCity(storage, 'london', false).ids.includes('london'));
  assert.deepEqual(JSON.parse(storage.raw), expected);
});

test('malformed, blocked, quota and silent failures cannot report a save', () => {
  for (const raw of ['', '{', 'null', '{}', '["london",1]', '["tokyo",{}]']) {
    const storage = store(raw);
    assert.ok(setGuideCity(storage, 'paris', true).issue);
    assert.equal(storage.writes, 0);
    assert.equal(storage.raw, raw);
  }
  for (const storage of [undefined, { getItem() { throw Error('blocked'); } }]) {
    assert.ok(readGuideShortlist(storage).issue);
    assert.ok(setGuideCity(storage, 'paris', true).issue);
  }
  for (const setItem of [() => {}, () => { throw Error('quota'); }]) {
    const storage = { ...store('["paris"]'), setItem };
    for (const result of [setGuideCity(storage, 'paris', false), setGuideCity(storage, 'london', true)]) {
      assert.ok(result.issue);
      assert.deepEqual(result.ids, ['paris']);
    }
  }
});

test('other tabs can add the same or a different city without reversing an action or losing changes', () => {
  const storage = store();
  assert.deepEqual(readGuideShortlist(storage), { ids: [], issue: '' });
  storage.raw = '["tokyo"]';
  assert.deepEqual(setGuideCity(storage, 'tokyo', true), { ids: ['tokyo'], issue: '' });
  assert.equal(storage.writes, 0);
  assert.deepEqual(setGuideCity(storage, 'london', true), { ids: ['tokyo', 'london'], issue: '' });
  for (const when of [2, 3]) {
    const racing = store('["london"]');
    let reads = 0;
    racing.getItem = () => ++reads === when ? (racing.raw = '["paris"]') : racing.raw;
    const result = setGuideCity(racing, 'london', false);
    assert.match(result.issue, /changed/);
    assert.deepEqual(result.ids, ['paris']);
    assert.equal(racing.writes, when === 2 ? 0 : 1);
  }
});
