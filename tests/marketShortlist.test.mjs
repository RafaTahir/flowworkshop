import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { MARKETS } from '../src/data/marketCatalog.ts';
import { createMarketShortlistSession, MARKET_SHORTLIST_KEY as KEY } from '../src/lib/marketShortlistSession.ts';

const envelope = countries => JSON.stringify({ version: 1, countries });
function storage(raw = null) {
  const data = new Map(raw === null ? [] : [[KEY, raw]]), writes = [], reads = [];
  return {
    data, writes, reads,
    getItem(key) { reads.push(key); return data.get(key) ?? null; },
    setItem(key, value) { writes.push([key, value]); data.set(key, value); },
  };
}
test('initial reads and repeated checks never save defaults or rewrite valid records', () => {
  for (const raw of [null, envelope([]), ' { "version": 1, "countries": ["vietnam", "singapore", "vietnam"] } ']) {
    const store = storage(raw), a = createMarketShortlistSession(() => store), b = createMarketShortlistSession(() => store);
    a.check(); b.check(); a.check();
    assert.equal(store.writes.length, 0);
    assert.equal(store.getItem(KEY), raw);
    assert.equal(a.snapshot().saved, raw !== null);
    if (raw === null) assert.deepEqual(a.snapshot().countries, ['singapore', 'thailand']);
    else if (raw.includes('vietnam')) assert.deepEqual(a.snapshot().countries, ['vietnam', 'singapore']);
    else assert.deepEqual(a.snapshot().countries, []);
    a.retry(); assert.equal(store.writes.length, 0, 'Retry without an edit must not save defaults');
  }
});
test('all existing SEA markets, empty selections and order survive the v1 envelope', () => {
  const store = storage(), s = createMarketShortlistSession(() => store);
  const countries = MARKETS.map(market => market.id).reverse();
  assert.equal(s.select(countries).saved, true);
  assert.deepEqual(JSON.parse(store.getItem(KEY)), { version: 1, countries });
  s.select([]); assert.equal(store.getItem(KEY), envelope([]));
  assert.deepEqual(createMarketShortlistSession(() => store).snapshot().countries, []);
  assert.ok(store.reads.every(key => key === KEY));
  assert.ok(store.writes.every(([key]) => key === KEY));
});
test('malformed, unsupported, mixed, unknown and oversized records remain byte-for-byte intact', () => {
  for (const raw of ['{broken', 'null', '[]', 'false', '{"version":2,"countries":["singapore"]}',
    '{"version":1,"countries":"singapore"}', '{"version":1,"countries":["singapore",1]}',
    '{"version":1,"countries":["unknown-market"]}', '{"version":1,"countries":[],"future":true}',
    'x'.repeat(1024 * 1024 + 1)]) {
    const store = storage(raw), s = createMarketShortlistSession(() => store);
    assert.equal(s.snapshot().status, 'unreadable');
    assert.equal(s.snapshot().original, raw);
    s.select(['malaysia']); s.retry(); s.check();
    assert.equal(store.getItem(KEY), raw); assert.equal(store.writes.length, 0);
    assert.deepEqual(JSON.parse(s.draftText()), { version: 1, countries: ['malaysia'] });
    assert.equal(s.snapshot().original, raw);
    assert.equal(s.replaceUnreadable().saved, true);
    assert.equal(store.getItem(KEY), envelope(['malaysia']));
  }
});
test('additions, removals, reordering and deleted records in other tabs block stale saves and retries', () => {
  for (const newer of [envelope(['thailand', 'malaysia']), envelope([]), envelope(['thailand', 'singapore']), null]) {
    const store = storage(envelope(['singapore', 'thailand']));
    const s = createMarketShortlistSession(() => store);
    if (newer === null) store.data.delete(KEY); else store.data.set(KEY, newer);
    assert.equal(s.select(['vietnam']).status, 'conflict');
    s.retry(); assert.equal(s.snapshot().status, 'conflict');
    assert.equal(store.getItem(KEY), newer); assert.equal(store.writes.length, 0);
    assert.deepEqual(s.snapshot().countries, ['vietnam']);
    assert.equal(s.snapshot().hasDraft, true);
    const loaded = s.loadLatest();
    assert.deepEqual(loaded.countries, newer === null ? ['singapore', 'thailand'] : JSON.parse(newer).countries);
    assert.equal(loaded.saved, newer !== null); assert.equal(loaded.hasDraft, false);
    assert.equal(store.writes.length, 0, 'Loading latest is read-only, even for a missing record');
  }
});
test('external checks never replace the displayed selection or incorrectly mark a draft saved', () => {
  const store = storage(envelope(['singapore'])), s = createMarketShortlistSession(() => store);
  store.data.set(KEY, envelope(['indonesia']));
  assert.equal(s.check().status, 'conflict');
  assert.deepEqual(s.snapshot().countries, ['singapore']);
  assert.equal(s.snapshot().saved, false); assert.equal(store.writes.length, 0);
  s.select(['malaysia']); s.check();
  assert.deepEqual(s.snapshot().countries, ['malaysia']);
  assert.equal(s.snapshot().saved, false);
});
test('failed writes retain the draft and retry rechecks the baseline before persisting', () => {
  const store = storage(envelope(['singapore'])), write = store.setItem;
  const s = createMarketShortlistSession(() => store);
  store.setItem = () => { throw Error('Quota exceeded'); };
  assert.equal(s.select(['indonesia']).status, 'unavailable');
  assert.equal(s.check().saved, false); assert.equal(s.snapshot().hasDraft, true);
  assert.deepEqual(JSON.parse(s.draftText()).countries, ['indonesia']);
  store.setItem = write;
  store.data.set(KEY, envelope(['vietnam']));
  assert.equal(s.retry().status, 'conflict'); assert.equal(store.getItem(KEY), envelope(['vietnam']));
  store.data.set(KEY, envelope(['singapore']));
  assert.equal(s.retry().saved, true); assert.equal(store.getItem(KEY), envelope(['indonesia']));
  assert.equal(s.snapshot().hasDraft, false);
});
test('storage acquisition/read failures preserve drafts and never overwrite an unread baseline on recovery', () => {
  for (const mode of ['missing', 'getter', 'read']) {
    const store = storage(envelope(['vietnam'])); let blocked = true;
    const s = createMarketShortlistSession(() => {
      if (!blocked) return store;
      if (mode === 'getter') throw Error('Access denied');
      if (mode === 'read') return { getItem: () => { throw Error('Access denied'); }, setItem: () => assert.fail() };
      return undefined;
    });
    assert.equal(s.select(['malaysia']).status, 'unavailable');
    assert.deepEqual(s.snapshot().countries, ['malaysia']);
    blocked = false;
    assert.equal(s.retry().status, 'conflict'); assert.equal(store.writes.length, 0);
    assert.deepEqual(s.loadLatest().countries, ['vietnam']);
  }
});
test('replacement rechecks changes after confirmation, and failed reload keeps the original plus draft', () => {
  const store = storage('{original'), s = createMarketShortlistSession(() => store);
  s.select(['malaysia']); store.data.set(KEY, '{changed while confirming');
  assert.equal(s.replaceUnreadable().status, 'conflict');
  assert.equal(store.writes.length, 0); assert.equal(s.snapshot().original, '{original');
  assert.equal(s.loadLatest().status, 'unreadable');
  assert.deepEqual(s.snapshot().countries, ['malaysia']);
  assert.equal(s.snapshot().hasDraft, true); assert.equal(s.snapshot().original, '{changed while confirming');
  const write = store.setItem; store.setItem = () => { throw Error('Quota'); };
  assert.equal(s.replaceUnreadable().status, 'unavailable');
  assert.equal(s.snapshot().original, '{changed while confirming');
  store.setItem = write;
  assert.equal(s.retry().status, 'unreadable', 'Retry must not bypass replacement confirmation');
  assert.equal(s.replaceUnreadable().saved, true);
});
test('no-op selection updaters do not save, and callbacks cannot mutate the retained selection', () => {
  const store = storage(), s = createMarketShortlistSession(() => store);
  s.select(previous => previous); s.select(['singapore', 'thailand']);
  assert.equal(store.writes.length, 0);
  assert.throws(() => s.select(previous => { previous.push('unknown'); return previous; }));
  assert.deepEqual(s.snapshot().countries, ['singapore', 'thailand']);
  const view = s.snapshot(); view.countries.push('malaysia');
  assert.deepEqual(s.snapshot().countries, ['singapore', 'thailand']);
});

// Deterministic hook harness: replay render initializers and mount effect setup /
// cleanup just as development StrictMode does. Storage is never real browser data.
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const bundle = await build({
  stdin: { contents: "export {useMarketShortlist} from './src/hooks/useMarketShortlist.ts'; export {default as Recovery} from './src/components/MarketShortlistRecovery.tsx';", resolveDir: root, loader: 'tsx' },
  bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic',
  plugins: [{ name: 'market-shortlist-fixtures', setup(builder) {
    builder.onResolve({ filter: /^react(?:\/jsx-runtime)?$/ }, args => ({ path: args.path, namespace: 'fixture' }));
    builder.onLoad({ filter: /.*/, namespace: 'fixture' }, args => ({ contents: args.path === 'react' ? 'export const {useState,useEffect,useCallback} = globalThis.__marketShortlistHooks;' : 'export const jsx=(type,props)=>({type,props}); export const jsxs=jsx; export const Fragment="fragment";' }));
    builder.onLoad({ filter: /\.css$/ }, () => ({ contents: '', loader: 'js' }));
  } }],
});
const oldWindow = globalThis.window;
after(() => { globalThis.window = oldWindow; delete globalThis.__marketShortlistHooks; });
function harness(store) {
  let slots = [], cursor = 0, dirty = false, output;
  const handlers = new Map(), confirmations = [];
  const fakeWindow = {
    localStorage: store,
    confirm: message => { confirmations.push(message); return false; },
    addEventListener(name, handler) { if (!handlers.has(name)) handlers.set(name, new Set()); handlers.get(name).add(handler); },
    removeEventListener(name, handler) { handlers.get(name)?.delete(handler); },
  };
  globalThis.window = fakeWindow;
  globalThis.__marketShortlistHooks = {
    useState(initial) {
      const index = cursor++;
      if (!slots[index]) slots[index] = { value: typeof initial === 'function' ? initial() : initial };
      return [slots[index].value, next => {
        // React may invoke updater functions twice. This detects side effects
        // accidentally moved into a React state updater.
        if (typeof next === 'function') { next(slots[index].value); next = next(slots[index].value); }
        if (!Object.is(next, slots[index].value)) { slots[index].value = next; dirty = true; }
      }];
    },
    useCallback(callback, deps) {
      const index = cursor++, previous = slots[index];
      if (!previous || deps.some((value, i) => !Object.is(value, previous.deps[i]))) slots[index] = { callback, deps };
      return slots[index].callback;
    },
    useEffect(callback, deps) {
      const index = cursor++, previous = slots[index];
      if (!previous || deps.some((value, i) => !Object.is(value, previous.deps[i]))) slots[index] = { callback, deps, cleanup: previous?.cleanup, pending: true };
    },
  };
  const module = { exports: {} };
  new Function('module', 'exports', bundle.outputFiles[0].text)(module, module.exports);
  const hook = module.exports.useMarketShortlist;
  function render() {
    let passes = 0;
    do {
      assert.ok(passes++ < 10, 'Effects must settle'); dirty = false; cursor = 0; output = hook();
      for (const effect of slots) if (effect?.pending) { effect.pending = false; effect.cleanup?.(); effect.cleanup = effect.callback(); }
    } while (dirty);
    return output;
  }
  function strictMount() {
    cursor = 0; hook(); slots = []; // Discarded development render: no effects.
    render();
    for (const effect of slots) if (effect?.callback && 'pending' in effect) effect.cleanup?.();
    for (const effect of slots) if (effect?.callback && 'pending' in effect) effect.cleanup = effect.callback();
    return render();
  }
  return {
    render, strictMount, handlers, fakeWindow, confirmations,
    emit(name, event) { for (const handler of handlers.get(name) ?? []) handler(event); },
    recovery() { cursor = slots.length; return module.exports.Recovery({ shortlist: render() }); },
    unmount() { for (const effect of slots) effect?.cleanup?.(); },
  };
}
function buttons(element, found = []) {
  if (!element || typeof element !== 'object') return found;
  if (element.type === 'button') found.push(element);
  for (const child of [element.props?.children].flat(Infinity)) buttons(child, found);
  return found;
}
test('StrictMode initializer/effect replay never writes and explicit functional selection writes only once', () => {
  for (const raw of [null, envelope(['vietnam']), '{broken']) {
    const store = storage(raw), h = harness(store);
    let state = h.strictMount(); assert.equal(store.writes.length, 0);
    for (const name of ['storage', 'focus', 'beforeunload']) assert.equal(h.handlers.get(name).size, 1);
    let calls = 0;
    state.setSelectedCountries(previous => { calls++; return [...previous, 'malaysia']; });
    state = h.render(); assert.equal(calls, 1);
    assert.equal(store.writes.length, raw === '{broken' ? 0 : 1);
    h.emit('focus', {}); h.render(); assert.equal(store.writes.length, raw === '{broken' ? 0 : 1);
    h.unmount(); for (const listeners of h.handlers.values()) assert.equal(listeners.size, 0);
  }
});
test('storage events including clear and focus expose conflict without overwriting drafts', () => {
  const store = storage(envelope(['singapore'])), h = harness(store);
  h.strictMount(); store.data.set(KEY, envelope(['vietnam']));
  h.emit('storage', { key: 'unrelated' }); assert.equal(h.render().status, 'saved');
  h.emit('storage', { key: KEY }); let state = h.render(); assert.equal(state.status, 'conflict');
  state.setSelectedCountries(['malaysia']); state = h.render();
  assert.equal(store.getItem(KEY), envelope(['vietnam'])); assert.deepEqual(state.selectedCountries, ['malaysia']);
  const event = { prevented: false, preventDefault() { this.prevented = true; } };
  h.emit('beforeunload', event); assert.equal(event.prevented, true);
  store.data.delete(KEY); h.emit('storage', { key: null }); assert.equal(h.render().status, 'conflict');
  state.loadLatest(); state = h.render(); assert.equal(state.shortlistSaved, false);
  assert.deepEqual(state.selectedCountries, ['singapore', 'thailand']); assert.equal(store.writes.length, 0);
  const cleanEvent = { prevented: false, preventDefault() { this.prevented = true; } };
  h.emit('beforeunload', cleanEvent); assert.equal(cleanEvent.prevented, false); h.unmount();
});
test('recovery cancel preserves original and draft; explicit confirmed replace and load are guarded', () => {
  const store = storage('{broken'), h = harness(store); h.strictMount();
  h.render().setSelectedCountries(['malaysia']);
  let actions = buttons(h.recovery());
  assert.ok(actions.some(button => button.props.children === 'Download original saved text'));
  actions.find(button => button.props.children === 'Replace unreadable saved copy').props.onClick();
  actions.find(button => button.props.children === 'Load latest saved copy').props.onClick();
  assert.equal(h.confirmations.length, 2); assert.equal(store.writes.length, 0);
  assert.deepEqual(h.render().selectedCountries, ['malaysia']);
  h.fakeWindow.confirm = () => { store.data.set(KEY, envelope(['vietnam'])); return true; };
  actions.find(button => button.props.children === 'Replace unreadable saved copy').props.onClick();
  assert.equal(h.render().status, 'conflict'); assert.equal(store.writes.length, 0);
  actions = buttons(h.recovery()); h.fakeWindow.confirm = () => true;
  actions.find(button => button.props.children === 'Load latest saved copy').props.onClick();
  assert.deepEqual(h.render().selectedCountries, ['vietnam']); assert.equal(store.writes.length, 0); h.unmount();
});

test('failed latest-copy reads keep the existing draft until a successful explicit load', () => {
  const store = storage(envelope(['singapore'])), s = createMarketShortlistSession(() => store);
  const read = store.getItem, write = store.setItem;
  store.setItem = () => { throw Error('Quota'); };
  s.select(['thailand']); store.getItem = () => { throw Error('Unavailable'); };
  assert.equal(s.loadLatest().status, 'unavailable');
  assert.deepEqual(s.snapshot().countries, ['thailand']); assert.equal(s.snapshot().hasDraft, true);
  store.getItem = read; store.setItem = write;
  assert.deepEqual(s.loadLatest().countries, ['singapore']); assert.equal(store.writes.length, 0);
});

test('recovery downloads the exact original and v1 draft without writes, and handles download failure', async () => {
  const raw = '{ broken original \n 🇸🇬';
  const store = storage(raw), h = harness(store); h.strictMount(); h.render().setSelectedCountries(['malaysia']);
  const originalDocument = globalThis.document, originalTimeout = globalThis.setTimeout;
  const originalCreate = URL.createObjectURL, originalRevoke = URL.revokeObjectURL;
  const blobs = [], links = [], revoked = [];
  try {
    URL.createObjectURL = blob => { blobs.push(blob); return `blob:test-${blobs.length}`; };
    URL.revokeObjectURL = url => revoked.push(url);
    globalThis.setTimeout = callback => { callback(); return 0; };
    globalThis.document = { createElement: () => { const link = { click() { links.push({ filename: this.download, url: this.href }); } }; return link; } };
    let actions = buttons(h.recovery());
    actions.find(button => button.props.children === 'Download original saved text').props.onClick();
    actions.find(button => button.props.children === 'Download current draft').props.onClick();
    assert.equal(await blobs[0].text(), raw);
    assert.deepEqual(JSON.parse(await blobs[1].text()), { version: 1, countries: ['malaysia'] });
    assert.deepEqual(links.map(link => link.filename), ['flow-sea-shortlist-original.txt', 'flow-sea-shortlist-draft.json']);
    assert.equal(revoked.length, 2); assert.equal(store.writes.length, 0); assert.equal(store.getItem(KEY), raw);
    URL.createObjectURL = () => { throw Error('Downloads unavailable'); };
    actions = buttons(h.recovery());
    actions.find(button => button.props.children === 'Download current draft').props.onClick();
    assert.match(JSON.stringify(h.recovery()), /Download could not start/);
    assert.equal(store.getItem(KEY), raw); assert.deepEqual(h.render().selectedCountries, ['malaysia']);
  } finally {
    globalThis.document = originalDocument; globalThis.setTimeout = originalTimeout;
    URL.createObjectURL = originalCreate; URL.revokeObjectURL = originalRevoke; h.unmount();
  }
});

test('confirming unreadable replacement saves once and removes the recovery warning', () => {
  const store = storage('{broken'), h = harness(store); h.strictMount();
  h.render().setSelectedCountries(['philippines']); h.fakeWindow.confirm = () => true;
  buttons(h.recovery()).find(button => button.props.children === 'Replace unreadable saved copy').props.onClick();
  assert.equal(store.getItem(KEY), envelope(['philippines'])); assert.equal(store.writes.length, 1);
  assert.equal(h.render().shortlistSaved, true); assert.equal(h.recovery(), null); h.unmount();
});
