import test from 'node:test';
import assert from 'node:assert/strict';
import { atlasLayerLabels } from '../src/features/nyc/atlasDownloads.ts';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { resolveAtlasSpeech } from '../src/features/nyc/boroughAtlasSpeech.ts';

const topics = Object.fromEntries(Object.entries(atlasLayerLabels).map(([key, label]) => [key, {label}]));
const resolve = text => resolveAtlasSpeech(text, topics);

test('summer meal site requests select the Schools layer and preserve an unspecified borough', () => {
  for (const text of ['schools', 'school menus', 'halal summer meals', 'summer meal locations',
    'how many 2026 summer halal meal sites were listed?', 'count summer halal meal sites']) {
    assert.deepEqual(resolve(text), {selection: {layer: 'schools'}}, text);
  }
  for (const { id, name } of boroughGeography) {
    assert.deepEqual(resolve(`How many summer halal meal sites are there in ${name}?`),
      {selection: {borough: id, layer: 'schools'}});
  }
});

test('meal counts, competing topics and multiple boroughs cannot silently become a site count', () => {
  for (const text of ['how many halal meals were served in Queens?', 'how many summer meals?',
    'do not show summer halal meal sites', 'summer meal sites in Queens or Brooklyn',
    'population or summer halal meal locations in Queens', '2025 summer halal meal locations']) {
    assert.equal(typeof resolve(text).message, 'string', text);
  }
});
