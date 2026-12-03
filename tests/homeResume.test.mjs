import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { build } from 'esbuild';

test('home can read public checklist progress without importing the NYC evidence or private workspace', async () => {
  const bundle = await build({
    entryPoints: ['src/features/entry/Home.tsx'], bundle: true, write: false, outdir: 'out',
    platform: 'browser', jsx: 'automatic', metafile: true, external: ['react', 'react/jsx-runtime', 'lucide-react'],
  });
  const modules = Object.keys(bundle.metafile.inputs).join('\n');
  assert.match(modules, /entry\/actionProgress\.ts/);
  assert.match(modules, /entry\/planBookmarks\.ts/);
  assert.doesNotMatch(modules, /features\/(client|comparison|resources)\/|features\/nyc\/(?!boroughAtlasRoute\.ts)|entry\/(selection|actionPlan|boroughInvestingPlan)\.ts/);
});

test('home tracking reads only public values and ignores private storage events', async t => {
  const bundle = await build({ entryPoints:['src/features/entry/actionProgress.ts'], bundle:true, write:false, format:'cjs', platform:'node', external:['react'] });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports);
  const privateKey = 'client-private-note';
  const entries = new Map([[privateKey, 'private sample'], ['flow-public-action-step-v1:["new-york","52","customers"]','1']]);
  const reads = [];
  let scans = 0;
  const storage = {
    get length() { scans++; return entries.size; },
    key: index => [...entries.keys()][index],
    getItem: key => { reads.push(key); return entries.get(key) ?? null; },
  };
  const events = new EventTarget();
  const original = globalThis.window;
  globalThis.window = Object.assign(events, { localStorage:storage });
  t.after(() => { if (original) globalThis.window = original; else delete globalThis.window; });
  const store = mod.exports.createPlanTracker();
  const unsubscribe = store.subscribe(() => {});
  assert.deepEqual(store.getSnapshot().plans[0].completed, ['customers']);
  const baseline = scans;
  events.dispatchEvent(Object.assign(new Event('storage'), { key: privateKey }));
  assert.equal(scans, baseline);
  assert.ok(!reads.includes(privateKey));
  unsubscribe();
});
