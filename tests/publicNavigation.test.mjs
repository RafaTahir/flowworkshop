import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { runInNewContext } from 'node:vm';

const bundle = await build({
  stdin: { contents: "export * from './src/lib/pageTitle'; export * from './src/features/client/workspaceConfig';", resolveDir: process.cwd() },
  bundle: true, platform: 'node', format: 'cjs', write: false, define: { 'import.meta.env': '{}' },
});
const module = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module, exports: module.exports, URL, atob });
const { pageTitle, readWorkspaceConfig, workspaceConfig } = module.exports;

test('browser titles distinguish public journeys and keep private link parameters out of tab history', () => {
  assert.equal(pageTitle('#/nyc/sources?topic=households'), 'New York research sources · Flow');
  assert.equal(pageTitle('#/entry/new-york?industry=52'), 'New York City action plan · Flow');
  assert.equal(pageTitle('#/markets/london'), 'Choose an industry in London · Flow');
  assert.equal(pageTitle('#/client?token_hash=private'), 'Private client workspace · Flow');
  assert.equal(pageTitle('#/city/london/launch-path'), 'London launch guide · Flow');
  assert.equal(pageTitle('#/vanished'), 'Flow — Market-entry plans');
  assert.equal(pageTitle('#/'), 'Flow — Market-entry plans');
});

test('public navigation enables client sign-in only for a configured browser-safe endpoint', () => {
  const local = 'http://127.0.0.1:54326';
  const https = 'https://example.supabase.co';
  const publishable = 'sb_publishable_example';
  assert.equal(workspaceConfig, null);
  assert.equal(readWorkspaceConfig(https, '', false), null);
  assert.equal(readWorkspaceConfig(https, 'sb_publishable_', false), null);
  assert.equal(readWorkspaceConfig(https, 'sb_secret_example', false), null);
  assert.equal(readWorkspaceConfig(local, publishable, false), null);
  assert.equal(readWorkspaceConfig('https://localhost', publishable, false), null);
  assert.equal(readWorkspaceConfig('https://user:pass@example.org', publishable, false), null);
  assert.equal(readWorkspaceConfig(https, publishable, false).url, https);
  assert.equal(readWorkspaceConfig(local, publishable, true).url, local);
  const legacy = role => 'test.' + Buffer.from(JSON.stringify({role})).toString('base64url') + '.signature';
  assert.equal(readWorkspaceConfig(https, legacy('anon'), false).url, https);
  assert.equal(readWorkspaceConfig(https, legacy('service_role'), false), null);
});
