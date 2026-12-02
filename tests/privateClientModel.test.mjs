import test from 'node:test';
import assert from 'node:assert/strict';
import { readAccessLink, readWorkspace, workspaceText } from '../src/features/client/workspaceModel.ts';

const decision = {
  id: 'pilot-gate', title: 'Pilot gate', phase: 'Review', question: 'Run the test?',
  context: 'Synthetic research context.', gate: 'Verify the pilot criteria.', choices: ['Proceed', 'Hold'],
  sources: [{ title: 'Reference', url: 'https://example.test/research', scope: 'Synthetic scope.' }],
};

const fixture = () => ({
  id: 'sandbox', title: 'Sample strategy', summary: 'Synthetic test workspace.', revision: 2,
  updated_at: '2026-12-03T10:00:00Z', decisions: [decision], progress: { 'pilot-gate': { status: 'complete', outcome: 'Proceed' } },
});

test('invite links require one recognized token and type and reject other routes', () => {
  const token = 'a'.repeat(56);
  assert.deepEqual(readAccessLink(`#/client?token_hash=${token}&type=invite`), { tokenHash: token, type: 'invite' });
  assert.equal(readAccessLink('#/markets'), null);
  assert.throws(() => readAccessLink(`#/client?token_hash=${token}&type=invite&type=email`), /incomplete/);
  assert.throws(() => readAccessLink(`#/client?token_hash=${token}&type=recovery`), /incomplete/);
});

test('private strategy rejects executable and credential-bearing source links', () => {
  for (const url of ['javascript:void(0)', 'https://reader:password@example.test/']) {
    const source = { ...decision.sources[0], url };
    assert.throws(() => readWorkspace({ ...fixture(), decisions: [{ ...decision, sources: [source] }] }), /source URL/);
  }
});

test('the exported strategy carries saved revision, outcome, gate and source scope', () => {
  const exported = workspaceText(readWorkspace(fixture()));
  assert.match(exported, /Saved version 2/);
  assert.match(exported, /Decision gate: Verify the pilot criteria\./);
  assert.match(exported, /Status: Complete\nOutcome: Proceed/);
  assert.match(exported, /Reference · Synthetic scope\.\nhttps:\/\/example\.test\/research/);
});
