import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { createBriefPrintSession } from '../src/lib/briefPrint.ts';

test('repeated preparation and restoration preserve mixed states and new disclosures', () => {
  const session = createBriefPrintSession();
  const sections = [{ open: false }, { open: true }];
  session.prepare(sections);
  assert.deepEqual(sections.map(s => s.open), [true, true]);
  sections[0].open = false;
  sections.push({ open: false });
  session.prepare(sections);
  session.restore();
  assert.deepEqual(sections.map(s => s.open), [false, true, false]);
  sections[0].open = true;
  session.restore(); // Late afterprint must not overwrite the restored reading view.
  assert.equal(sections[0].open, true);
  session.prepare(sections);
  session.restore();
  assert.deepEqual(sections.map(s => s.open), [true, true, false]);
});

// Synthetic React hooks and window events, no browser, network or print dialog.
const bundle = await build({
  entryPoints: ['src/components/DecisionBrief.tsx'], bundle: true, platform: 'node',
  format: 'cjs', jsx: 'automatic', write: false, loader: { '.css': 'empty' }, external: ['react/jsx-runtime'],
  plugins: [{ name: 'print-fixtures', setup(builder) {
    builder.onResolve({ filter: /^react$|^lucide-react$/ }, args => ({ path: args.path, namespace: 'fixture' }));
    builder.onLoad({ filter: /.*/, namespace: 'fixture' }, args => ({ contents: args.path === 'react'
      ? 'export const { useState, useRef, useCallback, useEffect } = globalThis.__briefPrintHooks;'
      : 'export const ArrowDown="svg", ArrowUpRight="svg", AlertCircle="svg", FileText="svg", Printer="svg", ShieldCheck="svg";' }));
  } }],
});
const { emptyDecisionPlan } = await import('../src/lib/decisionPlan.ts');
const { GLOBE_CITIES } = await import('../src/data/globeCities.ts');
const require = createRequire(import.meta.url);
function fixture(print) {
  const slots = [], cleanups = [], listeners = new Map();
  let cursor = 0, mounted = true, tree;
  const sections = [{ open: false }, { open: true }];
  let focused = false;
  const oldWindow = globalThis.window;
  globalThis.window = {
    print,
    addEventListener: (name, fn) => listeners.set(name, fn),
    removeEventListener: (name, fn) => { if (listeners.get(name) === fn) listeners.delete(name); },
  };
  globalThis.__briefPrintHooks = {
    useRef(value) { const i = cursor++; return slots[i] ??= { current: value }; },
    useState(value) {
      const i = cursor++; slots[i] ??= { value };
      return [slots[i].value, next => { assert.ok(mounted, 'No state write after unmount'); slots[i].value = next; }];
    },
    useCallback(fn) { cursor++; return fn; },
    useEffect(fn) { const i = cursor++; if (!slots[i]) { slots[i] = true; cleanups.push(fn()); } },
  };
  const module = { exports: {} };
  new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(require, module, module.exports);
  const Component = module.exports.default;
  function nodes(node = tree) {
    if (!node || typeof node !== 'object') return [];
    return [node, ...[node.props?.children].flat(Infinity).flatMap(child => nodes(child ?? null))];
  }
  function render() {
    cursor = 0;
    tree = Component({ plan: emptyDecisionPlan(), cities: [GLOBE_CITIES[0]] });
    tree.ref.current = { querySelectorAll: () => sections };
    const printNode = nodes().find(n => n.type === 'button' && n.ref);
    printNode.ref.current = { focus: () => { focused = true; } };
  }
  render();
  return {
    sections, listeners,
    clickPrint() { nodes().find(n => n.type === 'button' && n.ref).props.onClick(); render(); },
    returnToReading() { nodes().find(n => n.type === 'button' && n.props.children === 'Return to reading view').props.onClick(); render(); },
    event(name) { listeners.get(name)?.(); render(); },
    prepared: () => nodes().some(n => n.props?.className === 'brief-print-recovery'),
    error: () => nodes().find(n => n.props?.className === 'brief-print-error')?.props.children,
    focused: () => focused,
    unmount() { mounted = false; cleanups.forEach(fn => fn()); },
    dispose() { globalThis.window = oldWindow; delete globalThis.__briefPrintHooks; },
  };
}

test('silent unsupported printing remains recoverable, including repeated clicks and late afterprint', () => {
  let calls = 0;
  const f = fixture(() => { calls++; });
  try {
    f.clickPrint(); f.clickPrint();
    assert.equal(calls, 2);
    assert.equal(f.prepared(), true);
    assert.deepEqual(f.sections.map(s => s.open), [true, true]);
    f.returnToReading();
    assert.equal(f.prepared(), false);
    assert.equal(f.focused(), true);
    assert.deepEqual(f.sections.map(s => s.open), [false, true]);
    f.sections[0].open = true;
    f.event('afterprint');
    assert.equal(f.sections[0].open, true);
    f.clickPrint(); f.returnToReading();
    assert.deepEqual(f.sections.map(s => s.open), [true, true]);
    f.unmount();
  } finally { f.dispose(); }
});

test('native beforeprint/afterprint restore both completion and cancellation state', () => {
  const f = fixture(() => {});
  try {
    f.event('beforeprint'); f.event('beforeprint');
    assert.equal(f.prepared(), true);
    f.event('afterprint');
    assert.equal(f.prepared(), false);
    assert.deepEqual(f.sections.map(s => s.open), [false, true]);
    f.unmount();
    assert.equal(f.listeners.size, 0);
  } finally { f.dispose(); }
});

test('synchronous print events, thrown printing, and unmount do not leave expanded disclosures', () => {
  for (const behavior of ['events', 'throw', 'silent']) {
    const f = fixture(() => {
      if (behavior === 'throw') throw new Error('Unavailable');
      if (behavior === 'events') { f.listeners.get('beforeprint')(); f.listeners.get('afterprint')(); }
    });
    try {
      f.clickPrint();
      assert.equal(f.prepared(), behavior === 'silent');
      if (behavior === 'throw') assert.match(f.error(), /may be unavailable/);
      f.unmount();
      assert.deepEqual(f.sections.map(s => s.open), [false, true]);
      assert.equal(f.listeners.size, 0);
    } finally { f.dispose(); }
  }
});
