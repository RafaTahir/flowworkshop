import test from 'node:test';
import assert from 'node:assert/strict';
import { makeVoiceHandler, validWave } from '../supabase/functions/flow-voice/handler.ts';
import { numericTileSuggestion, numericTileValue, spokenDate, spokenDigitSuggestion, spokenNumber } from '../src/features/voice/spokenValues.ts';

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

test('reviewed USD amounts and counts preserve both units and precision on confirmation', () => {
  for (const [quantity, input, label, amount] of [
    ['usd', 'twelve dollars and five cents', '$12.05', 12.05],
    ['usd', '5 dollars 50 cents.', '$5.50', 5.5],
    ['usd', 'one cent', '$0.01', 0.01],
    ['usd', '75 cents', '$0.75', 0.75],
    ['usd', '125 cents', '$1.25', 1.25],
    ['usd', '$4 and five cents', '$4.05', 4.05],
    ['usd', 'six U.S. dollars', '$6.00', 6],
    ['usd', 'three US dollars and two cents', '$3.02', 3.02],
    ['usd', 'one hundred and twenty-five point zero five dollars', '$125.05', 125.05],
    ['usd', '$1,234,567.80', '$1,234,567.80', 1234567.8],
    ['usd', 'USD 12.5', '$12.50', 12.50],
    ['usd', 'US$ 0', '$0.00', 0],
    ['usd', '.29', '$0.29', 0.29],
    ['count', 'three', '3', 3],
    ['count', 'one thousand and two', '1,002', 1002],
    ['count', '1,000,000,000', '1,000,000,000', 1000000000],
    ['count', 'zero', '0', 0],
  ]) {
    const limits = { quantity, min: '0', max: '1000000000' };
    assert.equal(numericTileValue(input, limits), amount, input);
    const review = numericTileSuggestion(input, limits);
    assert.equal(review, label, input);
    assert.equal(numericTileValue(review, limits), amount, input);
  }
  assert.equal(numericTileSuggestion('for', { quantity: 'count' }), '4');
  assert.equal(numericTileSuggestion('for', { quantity: 'usd' }), '$4.00');
  assert.equal(numericTileSuggestion('5.', { quantity: 'usd' }), '$5.00');
});

test('typed numeric tiles reject ambiguous units, grouping, and fractional quantities before applying', () => {
  const invalid = [
    '12,50', '1,23,456', '1.200,00', '1,2,3', '12,', '0,005', '€5', '£10', '10 pesos', '5 CAD',
    '5%', 'six percent', 'five months', 'five or six', '1e2', 'negative ten', '1,000,000,001', '',
  ];
  for (const quantity of ['usd', 'count']) {
    const limits = { quantity, min: '0', max: '1000000000' };
    const specific = quantity === 'usd'
      ? ['$12,50', '$2.001', '1,000.0001', 'five point zero zero five dollars', '0.5 cents',
        'five dollars and 100 cents', '1.5 dollars and 20 cents', '1.1999999999999999999999999']
      : ['three dollars', '$5', 'five cents', 'USD 2', '2.5', 'one point five', '5.0000000000000000001'];
    for (const input of [...invalid, ...specific]) {
      assert.equal(numericTileValue(input, limits), null, input);
      assert.equal(numericTileSuggestion(input, limits), null, input);
    }
  }
  assert.equal(numericTileValue('65.', { quantity: 'usd' }), null);
  assert.equal(numericTileSuggestion('zero', { quantity: 'usd', min: '0.01' }), null);
  assert.equal(numericTileSuggestion('for', { quantity: 'count', max: '3' }), null);
});

test('untyped numeric tiles retain the existing handling of currencies, units and suggestions', () => {
  assert.equal(numericTileValue('€1,200.50', {}), 1200.5);
  assert.equal(numericTileValue('five percent', {}), 5);
  assert.equal(numericTileValue('18 months', { step: '1' }), 18);
  assert.equal(numericTileSuggestion('for', {}), '4');
  assert.equal(numericTileSuggestion('four', {}), null);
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

