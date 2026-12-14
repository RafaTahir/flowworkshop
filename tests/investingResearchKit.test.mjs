import assert from 'node:assert/strict';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { buildInvestingKit, investingKitEntries } from '../scripts/investing-kit.ts';
import { boroughInvestingDownloadPath, boroughInvestingPlansPath } from '../src/features/entry/boroughInvestingRoute.ts';
import { explanationTallyFile, investingKitFile, marketBriefFile, preferencesFile } from '../src/features/entry/investingBenchmarks.ts';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { screeningCardLanguages, screeningFieldCardFor } from '../src/features/pilot/screeningFieldCards.ts';
import { screeningTallyFile } from '../src/features/pilot/screeningPilotRoute.ts';

const boroughs = boroughGeography.map(({ id }) => id);
const scopes = [undefined, ...boroughs];
const planPdf = id => boroughInvestingDownloadPath(id).replace(/\.txt$/, '.pdf');

test('citywide and borough kits have distinct URLs and include only the requested local material', () => {
  const urls = new Set();
  for (const scope of scopes) {
    const file = investingKitFile(scope);
    assert.equal(file.download, 'flow-nyc-' + (scope ?? 'citywide') + '-investing-kit.zip');
    assert.match(file.url, /^\/(?!\/)[^?#\\]+\.zip$/);
    urls.add(file.url);
    const paths = investingKitEntries(scope).map(entry => entry.path);
    assert.equal(new Set(paths).size, paths.length);
    const plans = paths.filter(path => path.startsWith(boroughInvestingPlansPath + '/'));
    assert.deepEqual(plans.sort(), (scope ? [scope] : boroughs).map(planPdf).sort());
    for (const resource of [marketBriefFile, preferencesFile, explanationTallyFile, screeningTallyFile]) {
      const variants = scopes.map(id => resource(id).url);
      assert.deepEqual(paths.filter(path => variants.includes(path)), [resource(scope).url]);
    }
  }
  assert.equal(urls.size, 6);
});

test('each exercise has its own cards and matching tally, including all three price-test languages', () => {
  for (const scope of scopes) {
    const entries = investingKitEntries(scope);
    const inFolder = folder => entries.filter(item => item.name.startsWith(folder + '/')).map(item => item.path);
    assert.deepEqual(inFolder('Price choice').sort(), [
      ...screeningCardLanguages.map(language => screeningFieldCardFor(scope, language).path.replace(/\.html$/, '.pdf')),
      screeningTallyFile(scope).url,
    ].sort());
    assert.deepEqual(inFolder('Explanation comparison'), [
      '/nyc/investing/examples/flow-screening-explanations-summary-first.pdf',
      '/nyc/investing/examples/flow-screening-explanations-calculation-first.pdf',
      explanationTallyFile(scope).url,
    ]);
  }
});

test('every kit keeps readable, safe ZIP paths and the original PDF and Excel bytes', async () => {
  for (const scope of scopes) {
    const entries = investingKitEntries(scope);
    const names = entries.map(entry => entry.name);
    assert.equal(new Set(names.map(name => name.toLowerCase())).size, names.length);
    const files = new Map(entries.map(({ name, path }, index) => {
      assert.match(path, /^\/(?!\/)[^?#\\]+\.(pdf|xlsx)$/);
      assert.doesNotMatch(path, /\/\.{1,2}\//);
      assert.doesNotMatch(name, /[\\:*?"<>|\p{Cc}]/u);
      for (const part of name.split('/')) assert.match(part, /^[^.\s](?:.*[^.\s])?$/);
      const filename = name.split('/').at(-1);
      assert.match(filename, /\p{L}{3,}[^/]*\.(pdf|xlsx)$/u);
      assert.equal(filename.split('.').at(-1), path.split('.').at(-1), name);
      const header = path.endsWith('.pdf') ? [37, 80, 68, 70, 45] : [80, 75, 3, 4];
      return [path, Uint8Array.of(...header, index, 0, 255, 128, 13, 10)];
    }));
    const archive = unzipSync(await buildInvestingKit(scope, async path => files.get(path)?.slice()));
    assert.deepEqual(Object.keys(archive).sort(), names.sort());
    for (const { name, path } of entries) assert.deepEqual(archive[name], files.get(path), name);
  }
});

test('a failed source read rejects the kit instead of returning a partial ZIP', async () => {
  await assert.rejects(buildInvestingKit(undefined, async () => new Uint8Array()), /Empty research file/);
  const missing = explanationTallyFile('queens').url;
  await assert.rejects(buildInvestingKit('queens', async path => {
    if (path === missing) throw new Error('Source unavailable');
    return path.endsWith('.pdf') ? Uint8Array.of(37, 80, 68, 70, 45) : Uint8Array.of(80, 75, 3, 4);
  }));
});
