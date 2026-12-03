import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countAnswer, freshTally, parseScreeningTally, screeningLimit, screeningOptions,
  screeningSource, screeningTallyText, spokenScreeningChoice, tallyTotal, undoAnswer,
} from '../src/features/pilot/screeningTally.ts';

test('independent tallies count at most ten and can undo only the last accepted answer', () => {
  const start = freshTally();
  assert.notEqual(start.counts, freshTally().counts);
  assert.equal(undoAnswer(start), start);
  let tally = start;
  for (const choice of ['free', 'monthly', 'neither', 'monthly', 'free', 'monthly', 'neither', 'neither', 'free', 'neither']) {
    const previous = tally;
    tally = countAnswer(previous, choice);
    assert.equal(tallyTotal(tally), tallyTotal(previous) + 1);
    assert.equal(tally.last, choice);
  }
  assert.deepEqual(start, { counts: { free: 0, monthly: 0, neither: 0 }, last: null });
  assert.deepEqual(tally.counts, { free: 3, monthly: 3, neither: 4 });
  assert.equal(tallyTotal(tally), screeningLimit);
  assert.equal(countAnswer(tally, 'free'), tally);
  const restored = parseScreeningTally(JSON.stringify(tally));
  assert.deepEqual(restored, tally);
  const undone = undoAnswer(restored);
  assert.deepEqual(undone, { counts: { free: 3, monthly: 3, neither: 3 }, last: null });
  assert.equal(undoAnswer(undone), undone);
  assert.deepEqual(parseScreeningTally(JSON.stringify(undone)), undone);
  assert.deepEqual(countAnswer(undone, 'free').counts, { free: 4, monthly: 3, neither: 3 });
});

test('missing state starts fresh and corrupt or foreign state cannot be counted', () => {
  assert.deepEqual(parseScreeningTally(null), freshTally());
  const ok = { free: 1, monthly: 0, neither: 0 };
  for (const value of ['', 'undefined', 'null', 'false', '[]', '{}', '{"counts":null,"last":null}', '{"counts":{},"last":null}']) {
    assert.throws(() => parseScreeningTally(value));
  }
  for (const state of [
    { counts: ok }, { counts: ok, last: 'monthly' }, { counts: ok, last: 'other' }, { counts: ok, last: [] },
    { counts: ok, last: 'free', history: [] }, { counts: { ...ok, text: 'sample' }, last: 'free' },
    { counts: { monthly: 0, neither: 0 }, last: null },
    ...[-1, 0.5, '1', null, 11, 2 ** 53].map(free => ({ counts: { ...ok, free }, last: null })),
    { counts: { free: 5, monthly: 3, neither: 3 }, last: 'free' },
  ]) assert.throws(() => parseScreeningTally(JSON.stringify(state)));
});

test('voice accepts the displayed labels and short affirmative choices, and leaves ambiguous replies for confirmation', () => {
  const cases = {
    free: ['Free stock status', 'free', 'I’d like the free one, please.', 'I would go with the free status', 'Status only'],
    monthly: ['$5 monthly plan', '$5', 'five dollars', 'I would pay five dollars a month.', '$5/month', 'The paid monthly option', 'Please pick the five-dollar plan'],
    neither: ['Neither option', 'Neither', 'I prefer neither one', 'None of the above, thanks.', 'neither of them'],
  };
  for (const [expected, phrases] of Object.entries(cases)) {
    for (const phrase of phrases) assert.equal(spokenScreeningChoice(phrase), expected, phrase);
  }
  for (const phrase of [
    '', 'no', 'not free', 'do not choose the paid option', 'maybe free', 'free or five dollars',
    'Neither? Maybe monthly.', 'five dollars or neither', 'I would not pay five dollars', 'both',
    '$50', '$5.50', 'five hundred dollars', 'I used to pay five dollars', 'free trial of the monthly plan',
  ]) assert.equal(spokenScreeningChoice(phrase), null, phrase);
});

test('the copyable summary gives only aggregate results, the tested offer and the scope of the evidence', () => {
  const tally = { counts: { free: 3, monthly: 2, neither: 1 }, last: 'neither' };
  assert.deepEqual(screeningOptions.map(item => item.label), ['Free stock status', '$5 monthly plan', 'Neither option']);
  const output = screeningTallyText(tally);
  for (const option of screeningOptions) {
    assert.ok(output.includes(option.label + ' · ' + tally.counts[option.id]));
    assert.ok(output.includes(option.detail));
  }
  assert.match(output, /6 of 10 NYC volunteers/);
  assert.match(output, /No payment was collected/);
  assert.match(output, /stated preferences in a small convenience sample/);
  assert.match(output, /Paid conversion and citywide demand require separate evidence/);
  assert.ok(output.includes(screeningSource.url) && screeningSource.url.startsWith('https://help.zoya.finance/'));
  assert.equal(output, screeningTallyText({ ...tally, last: 'monthly' }));
  assert.ok(screeningTallyText(freshTally()).includes('0 of 10 NYC volunteers'));
});
