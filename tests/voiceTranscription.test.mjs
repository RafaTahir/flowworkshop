import test from 'node:test';
import assert from 'node:assert/strict';
import { makeVoiceHandler, validWave } from '../supabase/functions/flow-voice/handler.ts';
import { spokenDate, spokenDigitSuggestion, spokenNumber } from '../src/features/voice/spokenValues.ts';

test('spoken amounts and named dates support ordinary dictation and preserve explicit zero', () => {
  assert.equal(spokenNumber('one hundred and twenty five point zero five dollars'), '125.05');
  assert.equal(spokenNumber('zero'), '0');
  assert.equal(spokenNumber('negative three percent'), '-3');
  assert.equal(spokenNumber('one five'), null);
  assert.equal(spokenDate('the twenty first of November twenty twenty-six'), '2026-11-21');
  assert.equal(spokenDate('December third two thousand twenty six'), '2026-12-03');
  assert.equal(spokenDate('2026-02-31'), null);
  assert.equal(spokenDate('April thirty first twenty twenty six'), null);
});

test('whole-word digit homophones offer a suggestion separate from strict number parsing', () => {
  for (const [input, digit] of [['for', '4'], ['  FORE.  ', '4'], ['To!', '2'], ['too', '2'], ['Won?', '1'], ['\tATE\n', '8']]) {
    assert.equal(spokenDigitSuggestion(input), digit);
    assert.equal(spokenNumber(input), null);
  }
});

test('digit suggestions exclude valid numbers, longer speech, repeated punctuation and lookalikes', () => {
  for (const [input, number] of [['4', '4'], ['four.', '4'], ['one', '1'], ['two', '2'], ['eight', '8'], ['twenty four', '24']]) {
    assert.equal(spokenDigitSuggestion(input), null);
    assert.equal(spokenNumber(input), number);
  }
  for (const input of ['for now', 'for dollars', 'the one that won', 'too many', 'ate breakfast', 'hello', '', 'for..', 'won?!', 'too!!', 'for,', 'for .', 'fοr', 'ｔｏ', 'f0r']) {
    assert.equal(spokenDigitSuggestion(input), null, input);
  }
  assert.equal(spokenNumber('twenty for'), null);
  assert.equal(spokenNumber('too dollars'), null);
});

const origin = 'https://example.test';
function fixture(samples = 16000) {
  const bytes = Buffer.alloc(44 + samples * 2);
  bytes.write('RIFF'); bytes.writeUInt32LE(bytes.length - 8, 4); bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(16000, 24); bytes.writeUInt32LE(32000, 28); bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34); bytes.write('data', 36); bytes.writeUInt32LE(bytes.length - 44, 40);
  return bytes;
}
function request(bytes = fixture(), headers = {}) {
  return new Request('https://voice.test/', { method: 'POST', headers: { Origin: origin,
    'Content-Type': 'audio/wav', 'X-Flow-Consent': 'voice-v1', ...headers }, body: bytes });
}
function setup(overrides = {}) {
  return makeVoiceHandler({ origins: [origin], providerKey: 'fixture', quotaKey: 'fixture-salt',
    reserve: async () => true, send: async () => { throw new Error('Unexpected upstream request'); }, ...overrides });
}

test('only complete PCM WAV with up to 30 seconds passes format checks', () => {
  assert.ok(validWave(fixture(30 * 16000)));
  assert.equal(validWave(fixture(30 * 16000 + 1)), false);
  const invalid = fixture(); invalid.writeUInt16LE(2, 22);
  assert.equal(validWave(invalid), false);
  assert.equal(validWave(fixture().subarray(0, 300)), false);
});
test('voice handler checks site, per-answer consent, format and quota before transcription', async () => {
  const handler = setup();
  assert.equal((await handler(request(fixture(), { Origin: 'https://unknown.test' }))).status, 403);
  assert.equal((await handler(request(fixture(), { 'X-Flow-Consent': '' }))).status, 400);
  assert.equal((await handler(request(fixture(), { 'Content-Type': 'text/plain' }))).status, 415);
  assert.equal((await handler(request(fixture(30 * 16000 + 1)))).status, 400);
  assert.equal((await setup({ reserve: async () => false })(request())).status, 429);
});
test('transcription opts out of provider retention and returns a non-cacheable transcript', async () => {
  const handler = setup({
    reserve: async hash => { assert.match(hash, /^[0-9a-f]{64}$/); return true; },
    send: async (url, init) => {
      assert.equal(new URL(url).searchParams.get('mip_opt_out'), 'true');
      assert.ok(validWave(init.body));
      return Response.json({ results: { channels: [{ alternatives: [{ transcript: 'Synthetic answer' }] }] } });
    },
  });
  const result = await handler(request());
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await result.json(), { transcript: 'Synthetic answer' });
});

